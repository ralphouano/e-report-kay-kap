<?php

namespace App\Http\Controllers;

use App\Models\Report;
use Illuminate\Http\Request;
use Illuminate\Http\Response;

class AdminController extends Controller
{
    public function updateStatus(Request $request, string $id)
    {
        $role = $request->attributes->get('supabase_user_role');
        if ($role !== 'official') {
            return response()->json(['error' => 'Forbidden'], Response::HTTP_FORBIDDEN);
        }

        $request->validate([
            'status' => 'sometimes|string|in:pending,responding,addressed,resolved',
            'severity' => 'sometimes|string|in:unranked,low,medium,high,critical',
            'category' => 'sometimes|string|in:flooding,fire,road,garbage,infra,other',
            'flagged_for_review' => 'sometimes|boolean',
            'flag_reason' => 'sometimes|string|nullable|max:255',
            'purok' => 'sometimes|string|nullable|max:100'
        ]);

        $report = Report::findOrFail($id);
        $oldFlagged = $report->flagged_for_review;

        $report->update($request->only('status', 'severity', 'category', 'flagged_for_review', 'flag_reason', 'purok'));

        // If the report was cleared from manual review, resume duplicate/severity processing
        if ($oldFlagged && !$report->flagged_for_review) {
            \App\Jobs\CheckDuplicateReport::withChain([
                new \App\Jobs\ProcessReportSeverity($report->id)
            ])->dispatch($report);
        }

        return response()->json($report);
    }
}
