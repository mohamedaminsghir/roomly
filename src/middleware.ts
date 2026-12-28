import { NextResponse, type NextRequest } from "next/server";
import { jwtVerify } from "jose";
import { SESSION_COOKIE } from "@/lib/constants";

const PUBLIC_PATHS = new Set(["/login"]);

function secret(): Uint8Array {
  const value = process.env.AUTH_SECRET ?? "";
  return new TextEncoder().encode(value);
}

// ---------------------------------------------------------------------------
// Global per-origin request limiter (burst / scraping / naive DoS guard).
// Single-instance in-memory fixed window — adequate for this deployment
// shape; swap for Redis when scaling out (see README security section).
// Applies to pages AND API routes (each API endpoint also checks the
// session itself — the limiter is an outer belt for scripted floods).
// ---------------------------------------------------------------------------
const WINDOW_MS = 60_000; // 1 min window
const MAX_REQUESTS_PER_WINDOW = 300; // per origin — far above human browsing
const buckets = new Map<string, { count: number; resetAt: number }>();

function rateLimited(ip: string): boolean {
  const now = Date.now();
  let bucket = buckets.get(ip);
  if (!bucket || bucket.resetAt <= now) {
    bucket = { count: 0, resetAt: now + WINDOW_MS };
    buckets.set(ip, bucket);
  }
  bucket.count += 1;
  // Opportunistic cleanup so the map never grows unbounded.
  if (buckets.size > 5000) {
    for (const [key, b] of buckets) if (b.resetAt <= now) buckets.delete(key);
  }
  return bucket.count > MAX_REQUESTS_PER_WINDOW;
}

function originKey(req: NextRequest): string {
  const fwd = req.headers.get("x-forwarded-for");
  if (fwd) return fwd.split(",")[0].trim();
  return req.headers.get("x-real-ip") ?? "local";
}

/** Protect every page except /login; API routes check sessions themselves. */
export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;

  // Burst protection applies to every matched path (public pages included).
  const ip = originKey(req);
  if (rateLimited(ip)) {
    return new NextResponse("Too many requests — please slow down.", {
      status: 429,
      headers: { "Retry-After": "60" },
    });
  }

  if (PUBLIC_PATHS.has(pathname)) return NextResponse.next();

  const token = req.cookies.get(SESSION_COOKIE)?.value;
  let valid = false;
  if (token) {
    try {
      await jwtVerify(token, secret(), { algorithms: ["HS256"] });
      valid = true;
    } catch {
      valid = false;
    }
  }

  if (valid) return NextResponse.next();

  // API calls get a clean JSON 401 instead of an HTML redirect.
  if (pathname.startsWith("/api/")) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const login = new URL("/login", req.url);
  login.searchParams.set("next", pathname);
  return NextResponse.redirect(login);
}

export const config = {
  matcher: [
    /*
     * Match everything except:
     *  - /_next internals & static assets
     *  - favicon
     * (/api IS matched: the burst limiter covers it, and a missing/invalid
     *  session gets a JSON 401 — endpoint-level checks remain authoritative.)
     */
    "/((?!_next/static|_next/image|favicon.ico|robots.txt).*)",
  ],
};
