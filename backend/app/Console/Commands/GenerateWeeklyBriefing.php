<?php

namespace App\Console\Commands;

use Illuminate\Console\Command;
use App\Models\Report;
use App\Jobs\GenerateWeeklyBriefingJob;
use Carbon\Carbon;

class GenerateWeeklyBriefing extends Command
{
    protected $signature = 'ai:weekly-briefing';
    protected $description = 'Fetch reports from last 7 days, generate weekly briefing, and save to database';

    public function handle(): int
    {
        $end = Carbon::now()->endOfDay();
        $start = Carbon::now()->subDays(6)->startOfDay();

        $reports = Report::whereBetween('created_at', [$start, $end])
            ->get(['id', 'category', 'severity', 'status', 'created_at']);

        $count = $reports->count();
        $toonBlock = "reports[{$count}]{id,category,severity,status,date}:\n";
        
        foreach ($reports as $report) {
            $date = $report->created_at->format('Y-m-d');
            $toonBlock .= "  {$report->id},{$report->category},{$report->severity},{$report->status},{$date}\n";
        }
        $toonBlock = rtrim($toonBlock);

        // Dispatch the analysis job to the notifications queue
        GenerateWeeklyBriefingJob::dispatch($toonBlock, $start->format('Y-m-d'), $end->format('Y-m-d'))
            ->onQueue('notifications');

        $this->info('Weekly briefing job dispatched successfully.');
        return 0;
    }
}
