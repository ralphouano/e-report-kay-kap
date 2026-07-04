<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;
use Firebase\JWT\JWT;
use Firebase\JWT\JWK;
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
        JWT::$leeway = 120; // 2 minutes leeway for clock skew

        try {
            // Fetch and cache the JWKS public keys from Supabase (1 hour TTL)
            $supabaseUrl = rtrim(env('SUPABASE_URL'), '/');
            $jwksUrl = $supabaseUrl . '/auth/v1/.well-known/jwks.json';

            $jwks = cache()->remember('supabase_jwks', 3600, function () use ($jwksUrl) {
                $response = @file_get_contents($jwksUrl);
                if ($response === false) {
                    throw new \RuntimeException('Failed to fetch Supabase JWKS from: ' . $jwksUrl);
                }
                return json_decode($response, true);
            });

            // Parse the JWKS into firebase/php-jwt Key objects (supports RS256, ES256, etc.)
            $keySet = JWK::parseKeySet($jwks);

            $decoded = JWT::decode($jwtToken, $keySet);
            $request->attributes->set('supabase_user_id', $decoded->sub);
            $request->attributes->set('supabase_user_role', $decoded->app_metadata->role ?? 'anonymous');
            return $next($request);
        } catch (Exception $e) {
            return response()->json(['error' => 'Unauthorized. ' . $e->getMessage()], Response::HTTP_UNAUTHORIZED);
        }
    }
}
