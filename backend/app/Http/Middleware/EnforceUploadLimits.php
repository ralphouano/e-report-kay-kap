<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class EnforceUploadLimits
{
    public function handle(Request $request, Closure $next): Response
    {
        // Check HTTP Content-Length header against 18MB maximum
        $contentLength = $request->header('Content-Length');
        if ($contentLength && $contentLength > 18 * 1024 * 1024) {
            return response()->json([
                'error' => 'Payload too large. Upload is restricted to 15MB maximum for video and 500KB per image.'
            ], Response::HTTP_REQUEST_ENTITY_TOO_LARGE);
        }

        return $next($request);
    }
}
