<?php

namespace App\Http\Controllers;

use App\Models\Hotline;
use Illuminate\Http\Request;
use Illuminate\Http\Response;

class HotlineController extends Controller
{
    public function index()
    {
        return response()->json(Hotline::all());
    }

    public function store(Request $request)
    {
        $role = $request->attributes->get('supabase_user_role');
        if ($role !== 'official') {
            return response()->json(['error' => 'Forbidden'], Response::HTTP_FORBIDDEN);
        }

        $request->validate([
            'name' => 'required|string|max:100',
            'number' => 'required|string|max:50',
            'description' => 'nullable|string|max:255'
        ]);

        $hotline = Hotline::create($request->all());
        return response()->json($hotline, Response::HTTP_CREATED);
    }

    public function destroy(Request $request, int $id)
    {
        $role = $request->attributes->get('supabase_user_role');
        if ($role !== 'official') {
            return response()->json(['error' => 'Forbidden'], Response::HTTP_FORBIDDEN);
        }

        $hotline = Hotline::findOrFail($id);
        $hotline->delete();
        return response()->json(['success' => true]);
    }
}
