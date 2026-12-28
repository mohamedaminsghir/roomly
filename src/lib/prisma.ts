import { PrismaClient } from "@prisma/client";

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    log: process.env.NODE_ENV === "development" ? ["warn", "error"] : ["error"],
  });

/**
 * SQLite performance pragmas (best-effort, applied once per process):
 *   - journal_mode = WAL   : readers never block the writer and vice-versa —
 *                           the single biggest win for a busy Next.js server.
 *   - synchronous = NORMAL: safe with WAL (fsync only on checkpoints),
 *                           much faster than FULL on every commit.
 *   - busy_timeout = 5000  : waits up to 5 s instead of failing instantly
 *                           when two writes briefly collide.
 */
async function applySQLitePragmas(): Promise<void> {
  try {
    // $queryRaw — `PRAGMA journal_mode` returns the new mode as a result row,
    // which $executeRaw would reject ("Execute returned results").
    await prisma.$queryRawUnsafe("PRAGMA journal_mode = WAL;");
    await prisma.$queryRawUnsafe("PRAGMA synchronous = NORMAL;");
    await prisma.$queryRawUnsafe("PRAGMA busy_timeout = 5000;");
  } catch {
    // Non-fatal: dev servers without a database yet (before `db push`) or
    // non-SQLite datasources simply skip the pragmas.
  }
}

void applySQLitePragmas();

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;

export default prisma;
