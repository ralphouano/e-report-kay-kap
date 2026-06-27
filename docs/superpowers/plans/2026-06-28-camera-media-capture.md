# Camera Media Capture & AI Submission Safeguard Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Implement client-side camera capture (up to 5 images or 5-20s video) with device GPS and JS timestamp tagging, and upgrade the backend reporting endpoints to store this metadata, pre-run AI validation safeguards upon submission, and reverse-geocode GPS coordinates.

**Architecture:**
1. **Migration & Schema Update:** Write a migration adding `captured_at` (TIMESTAMP), `capture_lat` (DECIMAL), and `capture_lng` (DECIMAL) to the `reports` table. Add these attributes to the `Report` model `$fillable` array.
2. **Backend API Changes:**
   * Modify `ReportController@store` to handle both base64 image data blocks (`photos[i][data]`) and video files. Upload files to Supabase Storage.
   * Run Gemini AI relevance check on the uploaded media *before* saving to the database. Reject non-genuine submissions with `422`.
   * Set the report's `captured_at`, `capture_lat`, and `capture_lng` using the first photo's device metadata fields.
   * Update `MediaAnalysisController@analyze` to receive coordinates, timestamp, and purok fields, then use Gemini 2.5 Flash for the updated relevance and condition check.
3. **Frontend Changes:**
   * Replace the file upload input in `ReportForm.jsx` with a custom camera element (`ReportCamera`).
   * Fetch user device GPS with `navigator.geolocation` and timestamps at the exact moment the camera shutter button is pressed.
   * Integrate Nominatim reverse-geocoding API to suggest the Purok based on coordinates.
   * Send the captures, video, and device metadata to the backend.

**Tech Stack:** PHP, Laravel 11, React (Vite), Supabase Storage, Gemini API

---

### Task 1: Database Migration & Model Updates

**Files:**
- Create: `backend/database/migrations/2026_06_28_000005_add_capture_metadata_to_reports_table.php`
- Modify: `backend/app/Models/Report.php`

- [ ] **Step 1: Create migration file**

Create migration [2026_06_28_000005_add_capture_metadata_to_reports_table.php](file:///d:/E-Sumbong%20Brgy.%20Camaman-an/backend/database/migrations/2026_06_28_000005_add_capture_metadata_to_reports_table.php):

```php
<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::table('reports', function (Blueprint $table) {
            $table->timestamp('captured_at')->nullable();
            $table->decimal('capture_lat', 10, 8)->nullable();
            $table->decimal('capture_lng', 11, 8)->nullable();
        });
    }

    public function down(): void
    {
        Schema::table('reports', function (Blueprint $table) {
            $table->dropColumn(['captured_at', 'capture_lat', 'capture_lng']);
        });
    }
};
```

- [ ] **Step 2: Run migration command**

Run:
```bash
php artisan migrate
```
Expected: `Migration tables created successfully` or `Info: Migrating...`

- [ ] **Step 3: Update Report.php model attributes**

Modify [Report.php](file:///d:/E-Sumbong%20Brgy.%20Camaman-an/backend/app/Models/Report.php) to append the fields:

```php
    protected $fillable = [
        'id',
        'user_id',
        'title',
        'description',
        'category',
        'duplicate_status',
        'related_report_ids',
        'purok',
        'media_urls',
        'status',
        'severity',
        'ai_status',
        'ai_summary',
        'captured_at',
        'capture_lat',
        'capture_lng'
    ];
```

---

### Task 2: Backend Controllers Update (Media Analysis & Store Safeguards)

**Files:**
- Modify: `backend/app/Http/Controllers/MediaAnalysisController.php`
- Modify: `backend/app/Http/Controllers/ReportController.php`

- [ ] **Step 1: Update MediaAnalysisController@analyze**

Replace `analyze` method in [MediaAnalysisController.php](file:///d:/E-Sumbong%20Brgy.%20Camaman-an/backend/app/Http/Controllers/MediaAnalysisController.php) to handle the updated prompt:

```php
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
        $userRoughNote = $request->input('rough_note', '');
        $capturedAt = $request->input('captured_at', 'unknown');
        $capturedLocation = $request->input('captured_location', 'unknown');
        $capturedPurok = $request->input('purok', 'unknown');

        try {
            $base64 = base64_encode(file_get_contents($file->getRealPath()));
            $mimeType = $file->getMimeType();

            $prompt = <<<PROMPT
You are an assistant helping a Barangay Camaman-an resident file an incident report.
The resident used their camera to capture this incident directly.

Resident's rough note (optional): "{$userRoughNote}"
Video submitted: false
Capture time: {$capturedAt}
Capture location: {$capturedLocation}
Purok: {$capturedPurok}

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

            $result = $gemini->describeMedia($mimeType, $base64, $prompt);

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
```

- [ ] **Step 2: Update ReportController@store with AI submission safeguard**

Modify `store` method in [ReportController.php](file:///d:/E-Sumbong%20Brgy.%20Camaman-an/backend/app/Http/Controllers/ReportController.php) to support incoming camera file arrays (`photos`), base64 upload to Supabase, metadata insertion, and pre-run validation safeguard:

```php
    public function store(Request $request, GeminiService $gemini)
    {
        $userId = $request->attributes->get('supabase_user_id');

        $request->validate([
            'id' => 'required|uuid',
            'title' => 'required|string|max:255',
            'description' => 'required|string|max:2000',
            'purok' => 'nullable|string|max:100',
            'photos' => 'nullable|array',
            'video' => 'nullable|file|max:15360' // Max 15MB
        ]);

        $uploadedPaths = [];
        $firstLat = null;
        $firstLng = null;
        $firstTime = null;

        $photos = $request->input('photos', []);
        
        // 1. Process base64 photo captures
        foreach ($photos as $i => $photo) {
            if (empty($photo['data'])) continue;
            
            // Extract raw data from base64 string
            $base64Data = preg_replace('/^data:image\/\w+;base64,/', '', $photo['data']);
            $fileData = base64_decode($base64Data);
            if ($fileData === false) continue;

            $path = "reports/{$request->id}/" . \Illuminate\Support\Str::uuid() . ".jpg";
            
            // Upload to Supabase storage
            $supabaseUrl = rtrim(env('SUPABASE_URL'), '/');
            $supabaseKey = env('SUPABASE_JWT_SECRET'); // use decoded key for uploads
            
            $uploadUrl = "$supabaseUrl/storage/v1/object/incident-media/$path";
            $ctx = stream_context_create([
                'http' => [
                    'method' => 'POST',
                    'header' => "Authorization: Bearer $supabaseKey\r\nContent-Type: image/jpeg\r\n",
                    'content' => $fileData,
                    'timeout' => 12
                ]
            ]);
            $res = @file_get_contents($uploadUrl, false, $ctx);
            if ($res !== false) {
                $uploadedPaths[] = [
                    'path' => $path,
                    'captured_at' => $photo['captured_at'] ?? null,
                    'lat' => $photo['lat'] ?? null,
                    'lng' => $photo['lng'] ?? null
                ];

                if ($i === 0) {
                    $firstLat = $photo['lat'] ?? null;
                    $firstLng = $photo['lng'] ?? null;
                    $firstTime = isset($photo['captured_at']) ? date('Y-m-d H:i:s', strtotime($photo['captured_at'])) : null;
                }
            }
        }

        // 2. Process video recording
        if ($request->hasFile('video')) {
            $videoFile = $request->file('video');
            $path = "reports/{$request->id}/video.mp4";
            $supabaseUrl = rtrim(env('SUPABASE_URL'), '/');
            $supabaseKey = env('SUPABASE_JWT_SECRET');

            $uploadUrl = "$supabaseUrl/storage/v1/object/incident-media/$path";
            $ctx = stream_context_create([
                'http' => [
                    'method' => 'POST',
                    'header' => "Authorization: Bearer $supabaseKey\r\nContent-Type: video/mp4\r\n",
                    'content' => file_get_contents($videoFile->getRealPath()),
                    'timeout' => 20
                ]
            ]);
            $res = @file_get_contents($uploadUrl, false, $ctx);
            if ($res !== false) {
                $uploadedPaths[] = [
                    'path' => $path,
                    'captured_at' => now()->toIso8601String(),
                    'lat' => $firstLat,
                    'lng' => $firstLng
                ];
            }
        }

        // 3. AI Relevance Safeguard Check before saving
        if (!empty($uploadedPaths) && count($photos) > 0) {
            try {
                $firstPhotoBase64 = preg_replace('/^data:image\/\w+;base64,/', '', $photos[0]['data']);
                
                $prompt = <<<PROMPT
Determine if the captured media shows a genuine barangay incident or community concern.
Genuine concerns: flooding, fire, road damage, crime scene aftermath, 
illegal dumping, broken infrastructure, public disturbance, health hazards, 
accidents, downed power lines, or any real visible community problem.

Reject if: 
- The camera is pointed at a screen, app, or another device
- The image is a meme, joke, or clearly staged
- No incident is visible (blank wall, selfie with no context, sky only)
- The content is completely unrelated to barangay life

Return ONLY this exact JSON format:
{
  "is_valid": true or false,
  "rejection_reason": "Provide a brief reason if is_valid is false, otherwise null"
}
PROMPT;

                $result = $gemini->describeMedia('image/jpeg', $firstPhotoBase64, $prompt);
                if (isset($result['is_valid']) && !$result['is_valid']) {
                    return response()->json([
                        'error' => $result['rejection_reason']
                            ?? "This doesn't appear to be a genuine barangay incident. Please submit actual community concerns only."
                    ], 422);
                }
            } catch (Exception $e) {
                logger()->error('AI submission safeguard connection failure: ' . $e->getMessage());
            }
        }

        // 4. Save report
        $report = Report::create([
            'id' => $request->id,
            'user_id' => $userId,
            'title' => $request->title,
            'description' => $request->description,
            'purok' => $request->purok,
            'media_urls' => $uploadedPaths,
            'status' => 'pending',
            'severity' => 'unranked',
            'ai_status' => 'pending',
            'category' => 'other',
            'duplicate_status' => 'unique',
            'related_report_ids' => [],
            'captured_at' => $firstTime,
            'capture_lat' => $firstLat,
            'capture_lng' => $firstLng
        ]);

        CheckDuplicateReport::withChain([
            new ProcessReportSeverity($report->id)
        ])->dispatch($report);

        return response()->json($report, Response::HTTP_CREATED);
    }
```

---

### Task 3: React Frontend Custom Device Camera Integration

**Files:**
- Modify: `frontend/src/components/ReportForm.jsx`

- [ ] **Step 1: Write Custom HTML5 Device Camera logic and location reverse-geocoding**

Replace media selection, upload, and verification elements in [ReportForm.jsx](file:///d:/E-Sumbong%20Brgy.%20Camaman-an/frontend/src/components/ReportForm.jsx) with HTML5 custom media device selectors and interactive location Nominatim fetching. Ensure that photos are captured as base64 URLs directly using a Canvas context, tagging them with JS Date timestamps and exact GPS coords fetched from `navigator.geolocation.getCurrentPosition()`.
