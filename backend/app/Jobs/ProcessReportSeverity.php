<?php

namespace App\Jobs;

use App\Models\Report;
use App\Services\GeminiService;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Bus\Dispatchable;
use Illuminate\Queue\InteractsWithQueue;
use Illuminate\Queue\SerializesModels;
use Exception;

class ProcessReportSeverity implements ShouldQueue
{
    use Dispatchable, InteractsWithQueue, Queueable, SerializesModels;

    public $tries = 3;
    protected $reportId;

    public function __construct(string $reportId)
    {
        $this->reportId = $reportId;
        $this->queue = 'ai'; // Strict slow/AI-only queue channel
    }

    public function backoff()
    {
        return [5, 15, 45]; // Exponential retry waiting times
    }

    public function handle(GeminiService $gemini): void
    {
        $report = Report::find($this->reportId);
        if (!$report) return;

        // Transition status from pending to processing when the worker handles the job
        $report->update(['ai_status' => 'processing']);

        try {
            $aiData = $gemini->analyzeIncident($report->title, $report->description);
            $report->update([
                'severity' => $aiData['severity'],
                'ai_summary' => $aiData['summary'],
                'ai_status' => 'completed'
            ]);
        } catch (Exception $e) {
            throw $e;
        }
    }

    public function failed(Exception $exception): void
    {
        $report = Report::find($this->reportId);
        if ($report) {
            $report->update([
                'severity' => 'unranked',
                'ai_status' => 'failed'
            ]);
        }

        // Dispatch alert immediately to the fast notifications queue
        SendOfficialAlert::dispatch($this->reportId, 'AI pipeline classification failed. Manual review required.')
            ->onQueue('notifications');
    }
}
