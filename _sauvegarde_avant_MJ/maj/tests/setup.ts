// Vitest runs before any source module is loaded: provide the mandatory env.
process.env.AUTH_SECRET ??= "unit-test-secret-0123456789abcdef0123456789abcdef";
process.env.DATABASE_URL ??= "file:./tests/tmp/test.db";
