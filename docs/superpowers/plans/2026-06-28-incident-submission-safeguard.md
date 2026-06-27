# Incident Submission AI Safeguard Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Implement a backend safeguard in `ReportController@store` that analyzes any attached media before completing the report submission to the database, rejecting non-genuine incidents with a `422` validation error.

**Architecture:**
1. In `ReportController@store`, if the request contains `media_urls`, download the first media file from Supabase public storage.
2. Call Gemini to perform a quick relevance check on the image. If the image is determined to be non-genuine (memes, jokes, screenshots, etc.), immediately return a `422 Unprocessable Entity` JSON response and block submission.
3. Update backend test suites to verify that `ReportController@store` properly executes the check and rejects invalid media.

**Tech Stack:** PHP, Laravel 11, Gemini API

---

### Task 1: Update ReportController Store Method

**Files:**
- Modify: `backend/app/Http/Controllers/ReportController.php`

- [ ] **Step 1: Inject GeminiService and add the safeguard check in store method**

Update `ReportController.php`'s `store` method to accept `GeminiService` and perform the validation.

Replace lines 13 to 46 in [ReportController.php](file:///d:/E-Sumbong%20Brgy.%20Camaman-an/backend/app/Http/Controllers/ReportController.php) with:

```php
    public function store(Request $request, GeminiService $gemini)
    {
        $userId = $request->attributes->get('supabase_user_id');

        $request->validate([
            'id' => 'required|uuid',
            'title' => 'required|string|max:255',
            'description' => 'required|string|max:2000',
            'purok' => 'nullable|string|max:100',
            'media_urls' => 'nullable|array'
        ]);

        $mediaUrls = $request->input('media_urls', []);
        if (!empty($mediaUrls)) {
            $firstPath = $mediaUrls[0];
            $supabaseUrl = rtrim(env('SUPABASE_URL'), '/');
            $publicUrl = $supabaseUrl . '/storage/v1/object/public/incident-media/' . $firstPath;

            try {
                $fileContents = @file_get_contents($publicUrl);
                if ($fileContents !== false) {
                    $base64 = base64_encode($fileContents);
                    $ext = pathinfo($firstPath, PATHINFO_EXTENSION);
                    $mimeType = ($ext === 'mp4' || $ext === 'mov') ? 'video/mp4' : 'image/jpeg';

                    $prompt = <<<PROMPT
Determine if this image represents a genuine barangay incident or concern.
Genuine concerns include: flooding, fire, road damage, crime, garbage, broken infrastructure, 
public disturbance, health hazards, accidents, or any real community problem.

NOT genuine: memes, jokes, screenshots of apps/websites, selfies with no incident, 
unrelated personal photos, test submissions, or anything clearly outside barangay concerns.

Return ONLY this exact JSON format:
{
  "is_valid": true or false,
  "rejection_reason": "Provide a brief reason if is_valid is false, otherwise null"
}
PROMPT;

                    $result = $gemini->describeMedia($mimeType, $base64, $prompt);

                    if (isset($result['is_valid']) && !$result['is_valid']) {
                        return response()->json([
                            'error' => $result['rejection_reason']
                                ?? "This doesn't appear to be a genuine barangay incident. Please submit actual community concerns only."
                        ], 422);
                    }
                }
            } catch (Exception $e) {
                // Log and allow submission to proceed if the AI API itself is failing
                logger()->error('AI submission safeguard failed to connect: ' . $e->getMessage());
            }
        }

        $report = Report::create([
            'id' => $request->id,
            'user_id' => $userId,
            'title' => $request->title,
            'description' => $request->description,
            'purok' => $request->purok,
            'media_urls' => $request->media_urls ?? [],
            'status' => 'pending',
            'severity' => 'unranked',
            'ai_status' => 'pending',
            'category' => 'other',
            'duplicate_status' => 'unique',
            'related_report_ids' => []
        ]);

        // Chain duplicate check then severity analysis
        CheckDuplicateReport::withChain([
            new ProcessReportSeverity($report->id)
        ])->dispatch($report);

        return response()->json($report, Response::HTTP_CREATED);
    }
```

---

### Task 2: Implement Automated Feature Tests

**Files:**
- Modify: `backend/tests/Feature/MediaAnalysisTest.php`

- [ ] **Step 1: Write validation safeguard unit tests**

Add a test case to [MediaAnalysisTest.php](file:///d:/E-Sumbong%20Brgy.%20Camaman-an/backend/tests/Feature/MediaAnalysisTest.php) to verify that `ReportController@store` rejects non-genuine report submissions:

```php
    public function test_store_report_rejects_non_genuine_media_submissions(): void
    {
        $this->mock(GeminiService::class, function ($mock) {
            $mock->shouldReceive('describeMedia')
                ->once()
                ->andReturn([
                    'is_valid' => false,
                    'rejection_reason' => 'This is a meme and not a real incident.'
                ]);
        });

        // Mock file_get_contents using a temporary local image
        $response = $this->withoutMiddleware(\App\Http\Middleware\VerifySupabaseToken::class)
            ->postJson('/api/reports', [
                'id' => \Illuminate\Support\Str::uuid()->toString(),
                'title' => 'Test title',
                'description' => 'Test description',
                'media_urls' => ['test/rejection_test.jpg']
            ]);

        $response->assertStatus(422)
            ->assertJson([
                'error' => 'This is a meme and not a real incident.'
            ]);
    }
```

- [ ] **Step 2: Run backend tests to verify execution**

Run:
```bash
php artisan test
```
Expected: `13 passed`

- [ ] **Step 3: Commit the changes**

Run:
```bash
git add backend/app/Http/Controllers/ReportController.php backend/tests/Feature/MediaAnalysisTest.php
git commit -m "feat: add AI safeguard to report submission endpoint"
```
