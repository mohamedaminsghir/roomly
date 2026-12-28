import { redirect } from "next/navigation";
import { getFreshSession, getSession, type SessionPayload } from "@/lib/auth/session";
import type { Role } from "@/lib/constants";

/** For pages: guarantees a session or redirects to /login. */
export async function requireSession(): Promise<SessionPayload> {
  const session = await getFreshSession();
  if (!session) redirect("/login");
  return session;
}

/** For pages: guarantees one of the given roles, otherwise sends back to the dashboard. */
export async function requireRole(roles: Role[]): Promise<SessionPayload> {
  const session = await requireSession();
  if (!roles.includes(session.role)) redirect("/dashboard");
  return session;
}

/** For server actions: returns the session or null (the action maps it to a 401 error). */
export async function getActionSession(): Promise<SessionPayload | null> {
  return getSession();
}

/** Throws a typed error used by actions to produce a 403 result. */
export class ForbiddenError extends Error {
  constructor() {
    super("forbidden");
  }
}

/** Throws a typed error used by actions to produce a 401 result. */
export class UnauthorizedError extends Error {
  constructor() {
    super("unauthorized");
  }
}

export function assertRole(session: SessionPayload | null, roles: Role[]): asserts session {
  if (!session) throw new UnauthorizedError();
  if (!roles.includes(session.role)) throw new ForbiddenError();
}
