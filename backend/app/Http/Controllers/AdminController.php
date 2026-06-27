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
            'status' => 'required|string|in:pending,responding,addressed',
            'severity' => 'sometimes|string|in:unranked,low,medium,high,critical'
        ]);

        $report = Report::findOrFail($id);
        $report->update($request->only('status', 'severity'));

        return response()->json($report);
    }
}
