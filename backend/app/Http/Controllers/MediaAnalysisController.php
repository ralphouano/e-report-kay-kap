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
            'file' => 'required|file|max:20480', // Support up to 20MB files
            'rough_note' => 'nullable|string|max:2000'
        ]);

        $file = $request->file('file');
        $userRoughNote = $request->input('rough_note', '');
        
        // 1. Scrape EXIF metadata if it's a compatible image
        $exif = null;
        if (in_array($file->getMimeType(), ['image/jpeg', 'image/tiff'])) {
            if (function_exists('exif_read_data')) {
                try {
                    $exif = @exif_read_data($file->getRealPath());
                } catch (\Throwable $e) {
                    // Fail silently for corrupted headers
                }
            }
        }

        $lat = null;
        $lng = null;
        $capturedAt = null;

        if ($exif) {
            if (isset($exif['GPSLatitude'], $exif['GPSLatitudeRef'])) {
                $lat = $this->getGpsDecimal($exif['GPSLatitude'], $exif['GPSLatitudeRef']);
            }
            if (isset($exif['GPSLongitude'], $exif['GPSLongitudeRef'])) {
                $lng = $this->getGpsDecimal($exif['GPSLongitude'], $exif['GPSLongitudeRef']);
            }
            if (isset($exif['DateTimeOriginal'])) {
                $capturedAt = $exif['DateTimeOriginal'];
            } elseif (isset($exif['DateTime'])) {
                $capturedAt = $exif['DateTime'];
            }
        }

        // 2. Base64 encode file and request Gemini multimodal analysis
        try {
            $base64 = base64_encode(file_get_contents($file->getRealPath()));
            $mimeType = $file->getMimeType();

            $prompt = <<<PROMPT
You are an assistant helping a Barangay Camaman-an resident describe an incident they witnessed or experienced.

Analyze the provided image and the resident's rough note (if any).

Rough note from resident: "{$userRoughNote}"

Your tasks:

TASK 1 — RELEVANCE CHECK
Determine if this image and note represent a genuine barangay incident or concern.
Genuine concerns include: flooding, fire, road damage, crime, garbage, broken infrastructure, 
public disturbance, health hazards, accidents, or any real community problem.

NOT genuine: memes, jokes, screenshots of apps/websites, selfies with no incident, 
unrelated personal photos, test submissions, or anything clearly outside barangay concerns.

If NOT genuine, set "is_valid": false and fill "rejection_reason" only. Leave all other fields null.

TASK 2 — METADATA EXTRACTION (only if valid)
Extract any available metadata visible in or inferable from the image:
- Location clues: street signs, landmarks, barangay zone indicators, purok markers visible in image
- Time clues: timestamps, shadows suggesting time of day, date overlays on image
- Weather/conditions: visible rain, smoke, fire, flooding, darkness
- Device metadata if visible: any overlaid timestamp from camera app

TASK 3 — REPORTER POV DESCRIPTION (only if valid)
Write the title and description as if the RESIDENT is reporting it themselves.
- First person perspective ("I saw...", "There is...", "We noticed...")
- Conversational but clear English
- Factual, based only on what is visible or stated
- Do NOT mention screenshots, apps, or image analysis language
- Do NOT say "The image shows..." or "This media depicts..."
- Title: under 60 characters, present tense
- Description: 2-3 sentences, what they see, where, and why it matters

Return ONLY this exact JSON schema, no markdown formatting or wrappers:
{
  "is_valid": true,
  "rejection_reason": null,
  "extracted_location": "Purok 4 near covered court" or null,
  "extracted_time": "Around 3PM based on shadows" or null,
  "extracted_conditions": "Heavy rain, flooded street" or null,
  "title": "Flooded Road Blocking Purok 4 Entry",
  "description": "I noticed the road leading to our covered court is completely flooded after the heavy rain. The water is knee-deep and vehicles can no longer pass through. This has been ongoing for over an hour and residents cannot get in or out safely."
}
PROMPT;

            $result = $gemini->describeMedia($mimeType, $base64, $prompt);

            if (!isset($result['is_valid']) || !$result['is_valid']) {
                return response()->json([
                    'valid' => false,
                    'message' => $result['rejection_reason']
                        ?? "This doesn't appear to be a barangay incident. Please submit actual community concerns only."
                ], 422);
            }

            return response()->json([
                'valid' => true,
                'title' => $result['title'] ?? '',
                'description' => $result['description'] ?? '',
                'hints' => [
                    'location' => $result['extracted_location'] ?? null,
                    'time' => $result['extracted_time'] ?? null,
                    'conditions' => $result['extracted_conditions'] ?? null,
                ]
            ]);

        } catch (Exception $e) {
            return response()->json(['error' => 'Media analysis failed: ' . $e->getMessage()], 500);
        }
    }

    private function getGpsDecimal(array $coordinates, string $ref): ?float
    {
        if (count($coordinates) < 3) return null;

        $degrees = $this->rationalToFloat($coordinates[0]);
        $minutes = $this->rationalToFloat($coordinates[1]);
        $seconds = $this->rationalToFloat($coordinates[2]);

        $decimal = $degrees + ($minutes / 60.0) + ($seconds / 3600.0);
        
        if ($ref === 'S' || $ref === 'W') {
            $decimal = -$decimal;
        }

        return $decimal;
    }

    private function rationalToFloat(string $rational): float
    {
        $parts = explode('/', $rational);
        if (count($parts) === 2 && $parts[1] != 0) {
            return (float) $parts[0] / (float) $parts[1];
        }
        return (float) $rational;
    }
}
