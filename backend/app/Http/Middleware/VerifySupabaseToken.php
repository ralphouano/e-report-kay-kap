<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;
use Firebase\JWT\JWT;
use Firebase\JWT\Key;
use Exception;

class VerifySupabaseToken
{
    public function handle(Request $request, Closure $next): Response
    {
        $authHeader = $request->header('Authorization');
        if (!$authHeader || !str_starts_with($authHeader, 'Bearer ')) {
            return response()->json(['error' => 'Authorization header missing or invalid.'], Response::HTTP_UNAUTHORIZED);
        }

        $jwtToken = substr($authHeader, 7);
        $supabaseJwtSecret = env('SUPABASE_JWT_SECRET');

        // Decode base64 secret to binary key for signature verification
        $decodedSecret = base64_decode($supabaseJwtSecret, true);
        $verificationKey = ($decodedSecret !== false) ? $decodedSecret : $supabaseJwtSecret;

        try {
            // Decode token using HS256 matching Supabase default config
            $decoded = JWT::decode($jwtToken, new Key($verificationKey, 'HS256'));
            $request->attributes->set('supabase_user_id', $decoded->sub);
            $request->attributes->set('supabase_user_role', $decoded->app_metadata->role ?? 'anonymous');
            return $next($request);
        } catch (Exception $e) {
            return response()->json(['error' => 'Unauthorized. Invalid token: ' . $e->getMessage()], Response::HTTP_UNAUTHORIZED);
        }
    }
}
