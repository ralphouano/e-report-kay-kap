# Refined Video AI Analysis Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Enable native video analysis using Gemini 2.5 Flash's File API, allowing residents to auto-generate details from captured video recordings.

**Architecture:**
1. **Gemini Service Integration:** 
   * Add `uploadToGeminiFiles(string $videoPath, string $mimeType): string` to `GeminiService.php` to upload videos to the Gemini File API using the 2-step resumable protocol.
   * Add `waitForFileActive(string $fileUri): void` to poll the video status until it transitions to `'ACTIVE'`.
   * Add `describeVideo(string $fileUri, string $prompt): array` to `GeminiService.php` to query Gemini using video file references.
2. **Controller Updates:**
   * Modify `MediaAnalysisController` to check if the uploaded file is a video.
   * If video: Upload, poll until ACTIVE, analyze, and return hints.
3. **Frontend Component Changes:**
   * Update the auto-generate button in `ReportForm.jsx` to render if photos OR video exist.
   * Update `handleAnalyzeMedia` to prioritize video, converting the files and displaying appropriate loader text ("Uploading video for analysis...").

**Tech Stack:** PHP, Laravel 11, React (Vite)

---

### Task 1: Update GeminiService to Support Video Uploads & Queries

**Files:**
- Modify: `backend/app/Services/GeminiService.php`

- [ ] **Step 1: Write upload, polling, and video query logic**

Replace the contents of [GeminiService.php](file:///d:/E-Sumbong%20Brgy.%20Camaman-an/backend/app/Services/GeminiService.php) with:

```php
<?php

namespace App\Services;

use App\Exceptions\GeminiClassificationException;
use Illuminate\Support\Facades\Http;
use Exception;

class GeminiService
{
    public function classify(string $prompt): array
    {
        $apiKey = config('services.gemini.key');
        if (empty($apiKey)) {
            throw new GeminiClassificationException("Gemini API key is not configured.");
        }

        $url = "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=" . $apiKey;

        try {
            $response = Http::timeout(10)->post($url, [
                'contents' => [
                    ['parts' => [['text' => $prompt]]]
                ],
                'safetySettings' => [
                    ['category' => 'HARM_CATEGORY_HARASSMENT', 'threshold' => 'BLOCK_MEDIUM_AND_ABOVE'],
                    ['category' => 'HARM_CATEGORY_HATE_SPEECH', 'threshold' => 'BLOCK_MEDIUM_AND_ABOVE']
                ]
            ]);
        } catch (Exception $e) {
            throw new GeminiClassificationException("Gemini API connection error/timeout: " . $e->getMessage(), 0, $e);
        }

        if ($response->failed()) {
            throw new GeminiClassificationException("Gemini API request failed: " . $response->status() . " " . $response->body());
        }

        $data = $response->json();
        $resultText = $data['candidates'][0]['content']['parts'][0]['text'] ?? '';
        
        return $this->cleanAndDecodeJson($resultText);
    }

    public function describeMedia(string $mimeType, string $base64Data, string $prompt): array
    {
        $apiKey = config('services.gemini.key');
        if (empty($apiKey)) {
            throw new GeminiClassificationException("Gemini API key is not configured.");
        }

        $url = "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=" . $apiKey;

        try {
            $response = Http::timeout(15)->post($url, [
                'contents' => [
                    [
                        'parts' => [
                            ['text' => $prompt],
                            [
                                'inlineData' => [
                                    'mimeType' => $mimeType,
                                    'data' => $base64Data
                                ]
                            ]
                        ]
                    ]
                ]
            ]);
        } catch (Exception $e) {
            throw new GeminiClassificationException("Gemini multimodal API connection error: " . $e->getMessage(), 0, $e);
        }

        if ($response->failed()) {
            throw new GeminiClassificationException("Gemini multimodal request failed: " . $response->status() . " " . $response->body());
        }

        $data = $response->json();
        $resultText = $data['candidates'][0]['content']['parts'][0]['text'] ?? '';
        
        return $this->cleanAndDecodeJson($resultText);
    }

    /**
     * Upload video to Gemini File API using the 2-step resumable upload format.
     * Note: Gemini deletes uploaded files automatically after 48 hours.
     */
    public function uploadToGeminiFiles(string $videoPath, string $mimeType): string
    {
        $apiKey = config('services.gemini.key');
        if (empty($apiKey)) {
            throw new GeminiClassificationException("Gemini API key is not configured.");
        }

        $videoData = file_get_contents($videoPath);
        $numBytes = strlen($videoData);

        // Step 1: Initiate upload and get upload URL
        try {
            $initResponse = Http::timeout(30)
                ->withHeaders([
                    'X-Goog-Upload-Protocol' => 'resumable',
                    'X-Goog-Upload-Command' => 'start',
                    'X-Goog-Upload-Header-Content-Length' => $numBytes,
                    'X-Goog-Upload-Header-Content-Type' => $mimeType,
                    'Content-Type' => 'application/json',
                ])
                ->post("https://generativelanguage.googleapis.com/upload/v1beta/files?key={$apiKey}", [
                    'file' => ['display_name' => 'incident-video']
                ]);
        } catch (Exception $e) {
            throw new GeminiClassificationException("Gemini File API initialization error: " . $e->getMessage(), 0, $e);
        }

        if ($initResponse->failed()) {
            throw new GeminiClassificationException('Gemini File API init failed: ' . $initResponse->body());
        }

        $uploadUrl = $initResponse->header('X-Goog-Upload-URL');

        // Step 2: Upload the actual bytes (120 seconds timeout for slower mobile connections)
        try {
            $uploadResponse = Http::timeout(120)
                ->withHeaders([
                    'Content-Length' => $numBytes,
                    'X-Goog-Upload-Offset' => 0,
                    'X-Goog-Upload-Command' => 'upload, finalize',
                ])
                ->withBody($videoData, $mimeType)
                ->post($uploadUrl);
        } catch (Exception $e) {
            throw new GeminiClassificationException("Gemini File upload connection error: " . $e->getMessage(), 0, $e);
        }

        if ($uploadResponse->failed()) {
            throw new GeminiClassificationException('Gemini File upload failed: ' . $uploadResponse->body());
        }

        $uri = $uploadResponse->json('file.uri');
        if (empty($uri)) {
            throw new GeminiClassificationException('Gemini File URI missing from response.');
        }

        return $uri;
    }

    /**
     * Poll the Gemini File API until the file is fully processed (ACTIVE).
     */
    public function waitForFileActive(string $fileUri): void
    {
        $apiKey = config('services.gemini.key');
        $fileName = str_replace('https://generativelanguage.googleapis.com/v1beta/', '', $fileUri);

        $attempts = 0;
        while ($attempts < 10) {
            try {
                $response = Http::timeout(10)
                    ->get("https://generativelanguage.googleapis.com/v1beta/{$fileName}?key={$apiKey}");
            } catch (Exception $e) {
                // Fail silently on timeout and continue retry
            }

            if (isset($response)) {
                $state = $response->json('state');
                if ($state === 'ACTIVE') return;
                if ($state === 'FAILED') {
                    throw new GeminiClassificationException('Gemini file processing failed.');
                }
            }

            sleep(2);
            $attempts++;
        }

        throw new GeminiClassificationException('Gemini file processing timed out.');
    }

    public function describeVideo(string $fileUri, string $prompt): array
    {
        $apiKey = config('services.gemini.key');
        if (empty($apiKey)) {
            throw new GeminiClassificationException("Gemini API key is not configured.");
        }

        $url = "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=" . $apiKey;

        try {
            $response = Http::timeout(30)->post($url, [
                'contents' => [
                    [
                        'parts' => [
                            [
                                'fileData' => [
                                    'mimeType' => 'video/mp4',
                                    'fileUri' => $fileUri
                                ]
                            ],
                            ['text' => $prompt]
                        ]
                    ]
                ],
                'generationConfig' => [
                    'responseMimeType' => 'application/json'
                ]
            ]);
        } catch (Exception $e) {
            throw new GeminiClassificationException("Gemini Video API connection error: " . $e->getMessage(), 0, $e);
        }

        if ($response->failed()) {
            throw new GeminiClassificationException("Gemini Video request failed: " . $response->status() . " " . $response->body());
        }

        $data = $response->json();
        $resultText = $data['candidates'][0]['content']['parts'][0]['text'] ?? '';
        
        return $this->cleanAndDecodeJson($resultText);
    }

    private function cleanAndDecodeJson(string $resultText): array
    {
        $cleanedJson = trim($resultText);
        if (str_starts_with($cleanedJson, '```json')) {
            $cleanedJson = substr($cleanedJson, 7);
        } elseif (str_starts_with($cleanedJson, '```')) {
            $cleanedJson = substr($cleanedJson, 3);
        }
        if (str_ends_with($cleanedJson, '```')) {
            $cleanedJson = substr($cleanedJson, 0, -3);
        }
        $cleanedJson = trim($cleanedJson);

        $parsed = json_decode($cleanedJson, true);
        if (json_last_error() !== JSON_ERROR_NONE) {
            throw new GeminiClassificationException("Failed to decode Gemini response as JSON: " . $resultText);
        }

        return $parsed;
    }
}
```

---

### Task 2: Update MediaAnalysisController to Support Video Requests

**Files:**
- Modify: `backend/app/Http/Controllers/MediaAnalysisController.php`

- [ ] **Step 1: Write video handler in MediaAnalysisController**

Replace the contents of [MediaAnalysisController.php](file:///d:/E-Sumbong%20Brgy.%20Camaman-an/backend/app/Http/Controllers/MediaAnalysisController.php) with:

```php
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

        $userRoughNote = $request->input('rough_note', '');
        $capturedAt = $request->input('captured_at', 'unknown');
        $capturedLocation = $request->input('captured_location', 'unknown');
        $capturedPurok = $request->input('purok', 'unknown');

        $prompt = $this->buildAnalysisPrompt($userRoughNote, $capturedAt, $capturedLocation, $capturedPurok, $isVideo);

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

            if (!isset($result['is_valid']) || !$result['is_valid']) {
                return response()->json([
                    'valid' => false,
                    'message' => $result['rejection_reason']
                        ?? "This doesn't appear to be a genuine barangay incident. Please submit actual community concerns only."
                ], 422);
            }

            return response()->json([
                'valid' => true,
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
```

---

### Task 3: Update Frontend Component to Support Video Analysis Preview

**Files:**
- Modify: `frontend/src/components/ReportForm.jsx`

- [ ] **Step 1: Write frontend handleAnalyzeMedia video analysis triggers**

In [ReportForm.jsx](file:///d:/E-Sumbong%20Brgy.%20Camaman-an/frontend/src/components/ReportForm.jsx):
1. Update the preview button render condition so it shows if `captures.length > 0` OR `videoFile` exists:
   ```javascript
   {(captures.length > 0 || videoFile) && (
     <div style={{ marginTop: '1rem', borderTop: '1px solid var(--border-light)', paddingTop: '1rem' }}>
       <button
         type="button"
         onClick={handleAnalyzeMedia}
         disabled={analyzing}
         style={{ width: '100%', padding: '0.5rem', backgroundColor: '#edf4fc', color: 'var(--accent)', border: '1px solid #c8e1ff', borderRadius: '6px', fontSize: '0.85rem', cursor: 'pointer' }}
       >
         {analyzing ? 'Analyzing media content...' : 'Auto-Generate Details from Media'}
       </button>
     </div>
   )}
   ```
2. Modify `handleAnalyzeMedia` to select the file to analyze (prioritizing `videoFile`), build the payload, and send to the `/analyze-media` endpoint. Update loader text to state `"Uploading video for analysis..."` when uploading video files.
   ```javascript
   const handleAnalyzeMedia = async () => {
     const hasVideo = !!videoFile;
     const hasPhotos = captures.length > 0;
     if (!hasVideo && !hasPhotos) return;

     setAnalyzing(true);
     setErrorMsg('');
     setSuccessMsg('');
     setHints(null);

     try {
       const session = await supabase.auth.getSession();
       const token = session.data.session?.access_token;

       let fileToAnalyze = null;
       let capturedAt = new Date().toISOString();
       let locationString = 'unknown';

       if (hasVideo) {
         fileToAnalyze = videoFile;
       } else {
         const base64 = captures[0].data.split(',')[1];
         const binary = atob(base64);
         const array = [];
         for (let i = 0; i < binary.length; i++) {
           array.push(binary.charCodeAt(i));
         }
         const fileBlob = new Blob([new Uint8Array(array)], { type: 'image/jpeg' });
         fileToAnalyze = new File([fileBlob], 'capture.jpg', { type: 'image/jpeg' });
         capturedAt = captures[0].captured_at;
         locationString = captures[0].lat ? `${captures[0].lat.toFixed(6)}° N, ${captures[0].lng.toFixed(6)}° E` : 'unknown';
       }

       const formData = new FormData();
       formData.append('file', fileToAnalyze);
       formData.append('rough_note', description);
       formData.append('captured_at', capturedAt);
       formData.append('captured_location', locationString);
       formData.append('purok', purok || 'unknown');

       const response = await fetch(`${API_URL}/api/ai/analyze-media`, {
         method: 'POST',
         headers: { 'Authorization': `Bearer ${token}` },
         body: formData
       });

       const data = await response.json();
       if (!response.ok) {
         throw new Error(data.message || data.error || 'Failed to analyze media.');
       }

       if (data.title) setTitle(data.title);
       if (data.description) setDescription(data.description);
       if (data.hints) setHints(data.hints);
       
       setAiPreValidatedAt(new Date().toISOString());
       setSuccessMsg('Incident details generated successfully based on your capture.');
     } catch (err) {
       setErrorMsg(err.message || 'Media analysis failed.');
     } finally {
       setAnalyzing(false);
     }
   };
   ```
3. Update the button text inside JSX:
   ```javascript
   {analyzing ? (videoFile ? 'Uploading video for analysis...' : 'Analyzing media content...') : 'Auto-Generate Details from Media'}
   ```
