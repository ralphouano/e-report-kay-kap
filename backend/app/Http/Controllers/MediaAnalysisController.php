<?php

namespace App\Http\Controllers;

use App\Services\GeminiService;
use Illuminate\Http\Request;
use Exception;

class MediaAnalysisController extends Controller
{
    public function analyze(Request $request, GeminiService $gemini)
    {
        $request->validate([
            'file' => 'required|file|max:20480',
            'rough_note' => 'nullable|string|max:2000',
            'captured_at' => 'nullable|string',
            'captured_location' => 'nullable|string',
            'purok' => 'nullable|string'
        ]);

        $file = $request->file('file');
        $mimeType = $file->getMimeType();
        $isVideo = str_starts_with($mimeType, 'video/');

        // Set higher timeout limit to prevent PHP execution halts on processing large videos
        if ($isVideo) {
            set_time_limit(180);
        }

        $userRoughNote = $request->input('rough_note', '');
        $capturedAt = $request->input('captured_at', 'unknown');
        $capturedLocation = $request->input('captured_location', 'unknown');
        $capturedPurok = $request->input('purok', 'unknown');

        $prompt = $this->buildAnalysisPrompt($userRoughNote, $capturedAt, $capturedLocation, $capturedPurok, $isVideo);

        $maxAttempts = 3;
        $backoff = [3, 8]; // Wait 3s then 8s between retries
        $lastException = null;
        $result = null;

        for ($attempt = 1; $attempt <= $maxAttempts; $attempt++) {
            try {
                if ($isVideo) {
                    // Upload to Gemini File API first and wait for ACTIVE state
                    $fileUri = $gemini->uploadToGeminiFiles($file->getRealPath(), $mimeType);
                    $gemini->waitForFileActive($fileUri);
                    $result = $gemini->describeVideo($fileUri, $prompt);
                } else {
                    // Image base64 query
                    $base64 = base64_encode(file_get_contents($file->getRealPath()));
                    $result = $gemini->describeMedia($mimeType, $base64, $prompt);
                }

                // Success — break out of retry loop
                break;

            } catch (Exception $e) {
                $lastException = $e;

                // Only retry on 503 / Unavailable / Service Unavailable / High Demand
                $errMessage = $e->getMessage();
                $isServiceUnavailable = str_contains($errMessage, '503') || 
                                        str_contains($errMessage, 'UNAVAILABLE') || 
                                        str_contains($errMessage, 'high demand') ||
                                        str_contains($errMessage, 'Unavailable') ||
                                        str_contains($errMessage, 'overloaded');

                if (!$isServiceUnavailable) {
                    throw $e;
                }

                if ($attempt < $maxAttempts) {
                    sleep($backoff[$attempt - 1] ?? 8);
                    continue;
                }
            }
        }

        if ($result === null) {
            // All retries exhausted — tell user to try again
            return response()->json([
                'error' => 'Gemini is temporarily unavailable due to high demand. Please try again in a moment.'
            ], 503);
        }

        try {
            if (!isset($result['is_valid']) || !$result['is_valid']) {
                return response()->json([
                    'valid' => false,
                    'message' => $result['rejection_reason']
                        ?? "This doesn't appear to be a genuine barangay incident. Please submit actual community concerns only."
                ], 422);
            }

            if (isset($result['ai_generated_suspicion']) && $result['ai_generated_suspicion'] === true) {
                return response()->json([
                    'valid' => true,
                    'flagged' => true,
                    'flag_reason' => $result['ai_generated_reason'] ?? 'This image may be AI-generated. An official will review before publishing.',
                    'title' => $result['title'] ?? '',
                    'description' => $result['description'] ?? '',
                    'hints' => [
                        'location' => $result['visual_conditions'] ?? null,
                        'time' => $capturedAt,
                        'conditions' => $result['infrastructure_affected'] ?? null,
                    ]
                ]);
            }

            return response()->json([
                'valid' => true,
                'flagged' => false,
                'title' => $result['title'] ?? '',
                'description' => $result['description'] ?? '',
                'hints' => [
                    'location' => $result['visual_conditions'] ?? null,
                    'time' => $capturedAt,
                    'conditions' => $result['infrastructure_affected'] ?? null,
                ]
            ]);

        } catch (Exception $e) {
            return response()->json(['error' => 'Media analysis failed: ' . $e->getMessage()], 500);
        }
    }

    private function buildAnalysisPrompt($roughNote, $capturedAt, $location, $purok, $isVideo): string
    {
        $mediaType = $isVideo ? 'a video recording' : 'a photo';
        $durationNote = $isVideo ? 'Analyze the full video duration, not just the first frame.' : '';

        return <<<PROMPT
You are an assistant helping a Barangay Camaman-an resident file an incident report.
The resident submitted {$mediaType} of the incident using their device.

Resident's rough note (optional): "{$roughNote}"
Media type: {$mediaType}
Capture time: {$capturedAt}
Capture location: {$location}
Purok: {$purok}

{$durationNote}

Your tasks:

TASK 1 — RELEVANCE & AUTHENTICITY CHECK
Determine if the captured media shows a genuine barangay incident or community concern.

Genuine concerns: flooding, fire, road damage, crime scene aftermath, 
illegal dumping, broken infrastructure, public disturbance, health hazards, 
accidents, downed power lines, or any real visible community problem.

Reject if: 
- The camera is pointed at a screen, app, or another device
- The image is a meme, joke, or clearly staged
- No incident is visible (blank wall, selfie with no context, sky only)
- The content is completely unrelated to barangay life
- Multiple photos show entirely different unrelated scenes
- Video is a prank or contains no real incident

If NOT genuine, set "is_valid": false, fill "rejection_reason" with a 
short, polite Filipino/English explanation. Leave all other fields null.

TASK 1B — AI GENERATION DETECTION
Examine the image for signs it was artificially generated by an AI image model.

Signs of AI generation include:
- Unnaturally perfect lighting or textures inconsistent with a mobile phone photo
- Geometric impossibilities (merged fingers, warped architecture, floating objects)
- Overly smooth skin, ground, or water surfaces with no natural noise or grain
- Text in the image that is blurred, garbled, or nonsensical
- Backgrounds that appear dreamlike, painterly, or inconsistent with the foreground
- No compression artifacts or sensor noise typical of real smartphone cameras
- Scenes that look staged or aesthetically composed rather than hastily captured

Important: Real incident photos are often blurry, dark, or low quality.
Do NOT flag low quality, shaky, or poorly lit photos as AI-generated.
Only flag if multiple strong indicators are present simultaneously.

Set "ai_generated_suspicion": true only if you are highly confident.
When in doubt, set it to false — false positives harm real reporters.

TASK 2 — VISUAL CONDITION EXTRACTION (only if valid)
From what is VISIBLE in the captured media only:
- Severity indicators: visible damage level, how widespread, immediate danger signs
- Environmental conditions: rain, smoke, fire, darkness, flooding depth estimate
- People involved: approximate count if visible, any visible injuries (do not identify faces)
- Infrastructure affected: road, drainage, building, electrical, etc.

TASK 3 — REPORTER POV DESCRIPTION (only if valid)
Write as if the RESIDENT is describing what they personally witnessed right now.
- First person ("I saw...", "There is...", "We have...")
- Present or immediate past tense
- Mention the location naturally if purok is provided
- Based ONLY on what is visibly captured — do not invent details
- Do NOT use: "The image shows", "This media depicts", "screenshot", "photo of"
- Title: under 60 characters, punchy and factual
- Description: 2-4 sentences. What is happening, where, visible impact, 
  urgency if apparent.

Return ONLY this exact JSON schema, no markdown formatting or wrappers:
{
  "is_valid": true,
  "rejection_reason": null,
  "ai_generated_suspicion": false,
  "ai_generated_reason": null,
  "visual_conditions": "Heavy rain, ankle-deep flooding, one motorcycle stranded",
  "infrastructure_affected": "road",
  "people_visible": 0,
  "immediate_danger": false,
  "title": "Flooded Road Stranding Vehicles in Purok 4",
  "description": "There is serious flooding along the main road in Purok 4 right now. The water is already ankle-deep and rising, and a motorcycle is stranded near the drainage area. Vehicles cannot pass and residents are stuck on both sides."
}
PROMPT;
    }
}
