<?php

namespace App\Http\Controllers;

use App\Models\Report;
use App\Jobs\CheckDuplicateReport;
use App\Jobs\ProcessReportSeverity;
use Illuminate\Http\Request;
use Illuminate\Http\Response;

class ReportController extends Controller
{
    public function store(Request $request)
    {
        $userId = $request->attributes->get('supabase_user_id');

        $request->validate([
            'id' => 'required|uuid',
            'title' => 'required|string|max:255',
            'description' => 'required|string|max:2000',
            'purok' => 'nullable|string|max:100',
            'media_urls' => 'nullable|array'
        ]);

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

    public function feed()
    {
        $addressedReports = Report::where('status', 'addressed')
            ->orderBy('created_at', 'desc')
            ->get();
        return response()->json($addressedReports);
    }

    public function userReports(Request $request)
    {
        $userId = $request->attributes->get('supabase_user_id');
        $userReports = Report::where('user_id', $userId)
            ->orderBy('created_at', 'desc')
            ->get();
        return response()->json($userReports);
    }

    public function allReports(Request $request)
    {
        $role = $request->attributes->get('supabase_user_role');
        if ($role !== 'official') {
            return response()->json(['error' => 'Forbidden'], 403);
        }

        $all = Report::orderBy('created_at', 'desc')->get();
        return response()->json($all);
    }
}
