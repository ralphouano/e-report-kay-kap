# Supabase JWT Signature Verification Fix Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Decode the base64-encoded `SUPABASE_JWT_SECRET` key to its binary representation before validating token signatures, resolving signature mismatch 401 unauthorized errors.

**Architecture:** Update the `VerifySupabaseToken` middleware to attempt a safe base64 decoding of the environment key before parsing the JWT. If the decoding returns a valid byte string, use it; otherwise, fall back to the raw key value.

**Tech Stack:** PHP, Laravel 11, firebase/php-jwt

---

### Task 1: Update Token Verification Middleware

**Files:**
- Modify: `backend/app/Http/Middleware/VerifySupabaseToken.php`

- [ ] **Step 1: Write the updated token validation logic**

Replace the contents of [VerifySupabaseToken.php](file:///d:/E-Sumbong%20Brgy.%20Camaman-an/backend/app/Http/Middleware/VerifySupabaseToken.php) with the following:

```php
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
```

- [ ] **Step 2: Clear Laravel config cache**

Run:
```bash
php artisan config:clear
```
Expected: `INFO  Configuration cache cleared successfully.`

- [ ] **Step 3: Run the test suite to verify tests pass**

Run:
```bash
php artisan test
```
Expected: `12 passed`

- [ ] **Step 4: Commit the changes**

Run:
```bash
git add backend/app/Http/Middleware/VerifySupabaseToken.php
git commit -m "fix: decode base64 Supabase JWT Secret in VerifySupabaseToken middleware"
```
