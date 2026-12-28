import { cookies } from "next/headers";
import { SignJWT, jwtVerify } from "jose";
import { prisma } from "@/lib/prisma";
import type { Role } from "@/lib/constants";
import { SESSION_COOKIE } from "@/lib/constants";

const ALG = "HS256";
const MAX_AGE_SECONDS = 60 * 60 * 24 * 7; // 7 days

/**
 * Cookie transport security is opt-in via COOKIE_SECURE in .env:
 *   - false (default): works over plain HTTP (localhost / LAN demo deployments);
 *   - true: only sent over HTTPS — set it when serving behind HTTPS.
 * Leaving this explicit (instead of guessing from NODE_ENV) keeps local
 * deployments functional while making the production switch obvious.
 */
const COOKIE_SECURE = process.env.COOKIE_SECURE === "true";

export type SessionPayload = {
  uid: string;
  role: Role;
  name: string;
};

function getSecret(): Uint8Array {
  const secret = process.env.AUTH_SECRET;
  if (!secret || secret.length < 16) {
    throw new Error("AUTH_SECRET is missing or too short — check your .env file.");
  }
  return new TextEncoder().encode(secret);
}

export async function signSession(payload: SessionPayload): Promise<string> {
  return new SignJWT({ ...payload })
    .setProtectedHeader({ alg: ALG })
    .setIssuedAt()
    .setExpirationTime(`${MAX_AGE_SECONDS}s`)
    .sign(getSecret());
}

export async function verifySessionToken(token: string): Promise<SessionPayload | null> {
  try {
    const { payload } = await jwtVerify(token, getSecret(), { algorithms: [ALG] });
    if (typeof payload.uid !== "string" || typeof payload.role !== "string") return null;
    return { uid: payload.uid, role: payload.role as Role, name: String(payload.name ?? "") };
  } catch {
    return null;
  }
}

/** Read the session from the request cookies (server components / actions / API routes). */
export async function getSession(): Promise<SessionPayload | null> {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (!token) return null;
  return verifySessionToken(token);
}

/**
 * Session + proof that the underlying user still exists and is active.
 *
 * A cookie can be cryptographically valid (7-day JWT) while its user was
 * deleted (database reset / re-seed) or deactivated in the meantime. Such
 * "ghost sessions" used to surface as a blank profile page or a mid-action
 * foreign-key error. This check closes that gap: the cookie is destroyed and
 * the caller sees "no session", which pages/actions already handle by
 * redirecting to /login — self-healing, no manual logout needed.
 *
 * Cost: one indexed primary-key lookup per call (sub-millisecond on SQLite).
 */
export async function getFreshSession(): Promise<SessionPayload | null> {
  const session = await getSession();
  if (!session) return null;
  const user = await prisma.user.findUnique({
    where: { id: session.uid },
    select: { isActive: true },
  });
  if (!user || !user.isActive) {
    // Cookie writes are only allowed in actions/route handlers — during a
    // page render this throws, which we swallow: the ghost cookie simply
    // never passes this check again, so it is harmless either way.
    try {
      await destroySession();
    } catch {
      /* read-only cookie context (server component render) */
    }
    return null;
  }
  return session;
}

export async function createSession(payload: SessionPayload): Promise<void> {
  const token = await signSession(payload);
  const jar = await cookies();
  jar.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: COOKIE_SECURE,
    path: "/",
    maxAge: MAX_AGE_SECONDS,
  });
}

export async function destroySession(): Promise<void> {
  const jar = await cookies();
  jar.delete(SESSION_COOKIE);
}
