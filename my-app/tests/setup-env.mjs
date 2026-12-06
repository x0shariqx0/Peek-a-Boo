// Test-only secret: lib/auth has no fallback secret (S6).
process.env.JWT_SECRET ||= "test-only-jwt-secret-0123456789abcdef0123456789";
