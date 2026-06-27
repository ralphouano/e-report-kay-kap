# Supabase JWT Signature Validation Fix

Use base64-decoded binary key for JWT verification matching Supabase signature encoding.

## User Review Required

No user actions are required. The fix is entirely automated inside the backend middleware.

## Proposed Changes

### [MODIFY] [VerifySupabaseToken.php](file:///d:/E-Sumbong%20Brgy.%20Camaman-an/backend/app/Http/Middleware/VerifySupabaseToken.php)

* Safe base64 decoding of the `SUPABASE_JWT_SECRET` key string before validating the token signature.
* Fallback to the raw string if the key is not in base64 format.

## Verification Plan

### Automated Tests
- Run backend tests:
  ```bash
  php artisan test
  ```

### Manual Verification
- Clear Laravel config cache.
- Restart EnvKit stack services.
- Test endpoint in browser to verify that 401 unauthorized errors are resolved.
