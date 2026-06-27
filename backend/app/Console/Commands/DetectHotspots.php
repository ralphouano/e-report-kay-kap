<?php

namespace App\Console\Commands;

use Illuminate\Console\Command;
use App\Models\Report;
use App\Jobs\DetectHotspotsJob;
use Carbon\Carbon;

class DetectHotspots extends Command
{
    protected $signature = 'ai:detect-hotspots';
    protected $description = 'Detect geographical hotspots in CDO incident reports from past 72h';

    public function handle(): int
    {
        $end = Carbon::now();
        $start = Carbon::now()->subHours(72);

        // Fetch reports from past 72h, skipping null purok
        $reports = Report::whereNotNull('purok')
            ->whereBetween('created_at', [$start, $end])
            ->get(['purok', 'category', 'severity', 'created_at']);

        $count = $reports->count();
        $toonBlock = "reports[{$count}]{purok,category,severity,date}:\n";

        foreach ($reports as $report) {
            $date = $report->created_at->format('Y-m-d');
            $toonBlock .= "  {$report->purok},{$report->category},{$report->severity},{$date}\n";
        }
        $toonBlock = rtrim($toonBlock);

        // Dispatch the hotspot analysis job to the notifications queue
        DetectHotspotsJob::dispatch($toonBlock, Carbon::now()->toDateTimeString())
            ->onQueue('notifications');

        $this->info('Hotspot detection job dispatched successfully.');
        return 0;
    }
}
