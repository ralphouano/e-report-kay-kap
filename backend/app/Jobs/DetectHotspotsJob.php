<?php

namespace App\Jobs;

use App\Models\HotspotAlert;
use App\Services\GeminiService;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Bus\Dispatchable;
use Illuminate\Queue\InteractsWithQueue;
use Illuminate\Queue\SerializesModels;
use Illuminate\Support\Facades\Log;
use Exception;

class DetectHotspotsJob implements ShouldQueue
{
    use Dispatchable, InteractsWithQueue, Queueable, SerializesModels;

    public $tries = 3;
    protected $toonBlock;
    protected $detectedAt;

    public function __construct(string $toonBlock, string $detectedAt)
    {
        $this->toonBlock = $toonBlock;
        $this->detectedAt = $detectedAt;
        $this->queue = 'notifications'; // Fast isolated notifications queue
    }

    public function backoff()
    {
        return [5, 15, 45];
    }

    public function handle(GeminiService $gemini): void
    {
        $prompt = <<<PROMPT
You are a geographic hotspot analyst for Barangay Camaman-an, Cagayan de Oro.
Analyze the following incident reports from the past 72 hours and identify
any geographic or categorical hotspots that require official attention.

Data format per row: purok, category, severity, date

Reports:
{$this->toonBlock}

A hotspot is defined as:
- 3 or more incidents in the same purok within 72 hours, OR
- 2 or more incidents of severity "high" or "critical" in the same purok 
  within 72 hours, OR
- A single "critical" incident with no recorded follow-up (still pending)

Return ONLY this exact JSON, no markdown, no explanation:
{
  "hotspots": [
    {
      "purok": "Purok 4",
      "incident_count": 5,
      "dominant_category": "flood",
      "highest_severity": "high",
      "alert_message": "One sentence describing the hotspot for the official dashboard."
    }
  ]
}

Rules:
- hotspots array is empty [] if no thresholds are met. Never fabricate hotspots.
- alert_message must include purok name, count, and category.
- Return ONLY raw JSON.
PROMPT;

        try {
            $aiResponse = $gemini->classify($prompt);

            // Only insert a row if hotspots exist and are not empty
            if (isset($aiResponse['hotspots']) && !empty($aiResponse['hotspots'])) {
                HotspotAlert::create([
                    'detected_at' => $this->detectedAt,
                    'payload' => $aiResponse
                ]);
            }
        } catch (Exception $e) {
            throw $e;
        }
    }

    public function failed(Exception $exception): void
    {
        Log::channel('single')->error("DetectHotspotsJob failed permanently for detected_at {$this->detectedAt}. Error: " . $exception->getMessage());
    }
}
