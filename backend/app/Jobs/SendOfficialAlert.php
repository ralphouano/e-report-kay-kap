<?php

namespace App\Jobs;

use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Bus\Dispatchable;
use Illuminate\Queue\InteractsWithQueue;
use Illuminate\Queue\SerializesModels;
use Illuminate\Support\Facades\Log;

class SendOfficialAlert implements ShouldQueue
{
    use Dispatchable, InteractsWithQueue, Queueable, SerializesModels;

    protected $reportId;
    protected $message;

    public function __construct(string $reportId, string $message)
    {
        $this->reportId = $reportId;
        $this->message = $message;
        $this->queue = 'notifications'; // Isolated fast/notifications queue channel
    }

    public function handle(): void
    {
        // Fail-safe error logging
        Log::channel('single')->error("ALERT FOR REPORT [{$this->reportId}]: {$this->message}");

        // In a live system, this dispatches real-time WebSocket signals or updates official status tables.
    }
}
