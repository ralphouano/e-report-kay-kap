<?php

use Illuminate\Support\Facades\Route;
use App\Http\Controllers\ReportController;
use App\Http\Controllers\HotlineController;
use App\Http\Middleware\VerifySupabaseToken;
use App\Http\Middleware\EnforceUploadLimits;

// Stateless API routes requiring Supabase JWT verification
Route::middleware([VerifySupabaseToken::class])->group(function () {
    Route::middleware([EnforceUploadLimits::class])->post('/reports', [ReportController::class, 'store']);
    Route::get('/reports/my', [ReportController::class, 'userReports']);
});

// Public endpoints
Route::get('/reports/feed', [ReportController::class, 'feed']);
Route::get('/hotlines', [HotlineController::class, 'index']);
