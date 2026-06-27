<?php

use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\Schedule;

// Schedule the Weekly AI Briefing every Monday at 7:00 AM
Schedule::command('ai:weekly-briefing')->weeklyOn(1, '07:00');

// Schedule the Geohotspots detection daily at 6:00 AM
Schedule::command('ai:detect-hotspots')->dailyAt('06:00');

