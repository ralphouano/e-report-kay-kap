<?php

namespace App\Console;

use Illuminate\Console\Scheduling\Schedule;
use Illuminate\Foundation\Console\Kernel as ConsoleKernel;

class Kernel extends ConsoleKernel
{
    protected function schedule(Schedule $schedule): void
    {
        // Weekly Briefing every Monday at 7:00 AM
        $schedule->command('ai:weekly-briefing')->weeklyOn(1, '07:00');

        // Geohotspots detection daily at 6:00 AM
        $schedule->command('ai:detect-hotspots')->dailyAt('06:00');
    }

    protected function commands(): void
    {
        $this->load(__DIR__.'/Commands');

        if (file_exists(base_path('routes/console.php'))) {
            require base_path('routes/console.php');
        }
    }
}
