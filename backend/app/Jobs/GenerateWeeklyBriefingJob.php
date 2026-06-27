<?php

namespace App\Jobs;

use App\Models\WeeklyBriefing;
use App\Services\GeminiService;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Bus\Dispatchable;
use Illuminate\Queue\InteractsWithQueue;
use Illuminate\Queue\SerializesModels;
use Illuminate\Support\Facades\Log;
use Exception;

class GenerateWeeklyBriefingJob implements ShouldQueue
{
    use Dispatchable, InteractsWithQueue, Queueable, SerializesModels;

    public $tries = 3;
    protected $toonBlock;
    protected $start;
    protected $end;

    public function __construct(string $toonBlock, string $start, string $end)
    {
        $this->toonBlock = $toonBlock;
        $this->start = $start;
        $this->end = $end;
        $this->queue = 'notifications'; // Fast isolated notifications queue
    }

    public function backoff()
    {
        return [5, 15, 45];
    }

    public function handle(GeminiService $gemini): void
    {
        $prompt = <<<PROMPT
You are a weekly incident analyst for Barangay Camaman-an, Cagayan de Oro.
You will be given a structured list of incident reports from the past 7 days.

Data format per row: id, category, severity, status, date

Reports:
{$this->toonBlock}

Generate a concise weekly briefing for barangay officials. 
Return ONLY this exact JSON, no markdown, no explanation:
{
  "period": "{$this->start} to {$this->end}",
  "total_reports": 0,
  "by_category": {
    "flood": 0, "fire": 0, "crime": 0, "infrastructure": 0,
    "health": 0, "noise": 0, "environment": 0, "disaster": 0, "other": 0
  },
  "by_severity": {"critical": 0, "high": 0, "medium": 0, "low": 0, "unranked": 0},
  "unresolved_count": 0,
  "top_concern": "One sentence identifying the most pressing pattern or unresolved issue.",
  "recommendation": "One actionable sentence the barangay council should consider this week."
}

Rules:
- Use only the data provided. Do not invent incidents.
- unresolved_count = reports where status is pending or responding.
- top_concern and recommendation must be specific to the actual data, not generic.
- Return ONLY raw JSON.
PROMPT;

        try {
            $aiResponse = $gemini->classify($prompt);

            WeeklyBriefing::create([
                'period_start' => $this->start,
                'period_end' => $this->end,
                'payload' => $aiResponse
            ]);
        } catch (Exception $e) {
            throw $e;
        }
    }

    public function failed(Exception $exception): void
    {
        Log::channel('single')->error("GenerateWeeklyBriefingJob failed permanently for period {$this->start} to {$this->end}. Error: " . $exception->getMessage());
    }
}
