#!/usr/bin/env node
/**
 * Roomly — HTTP load test (pure Node, zero dependencies).
 * Run against a local server:  npm run start   →   node scripts/load-test.mjs
 *
 * Scenarios (all as a logged-in session, like real traffic):
 *   1. /login            — public page (SSR, no session work)
 *   2. /dashboard         — authenticated page (session verify + DB reads)
 *   3. /api/notifications — authenticated JSON API
 *   4. /api/availability  — authenticated API with a DB conflict query
 * Reports latency percentiles (p50 / p95 / p99), throughput and errors.
 */

const BASE = process.env.ROOMLY_URL ?? "http://localhost:3000";
const COOKIE = "roomly_session";

const b64u = (b) => Buffer.from(b).toString("base64url");
import { createHmac, randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";

function jwtHs256(payload, secret) {
  const h = b64u(JSON.stringify({ alg: "HS256", typ: "JWT" }));
  const p = b64u(JSON.stringify(payload));
  const sig = createHmac("sha256", secret).update(`${h}.${p}`).digest("base64url");
  return `${h}.${p}.${sig}`;
}

function realSecret() {
  try {
    return /AUTH_SECRET="?([^"\n]+)"?/.exec(readFileSync(".env", "utf8"))?.[1] ?? "";
  } catch {
    return "";
  }
}

const percentile = (arr, q) => {
  if (!arr.length) return 0;
  const sorted = arr.slice().sort((a, b) => a - b);
  return sorted[Math.min(sorted.length - 1, Math.floor((q / 100) * sorted.length))];
};

async function login(email, password) {
  const page = await fetch(`${BASE}/login`);
  const html = await page.text();
  const fields = {};
  const E = { "&amp;": "&", "&quot;": '"', "&#x27;": "'", "&#39;": "'" };
  for (const m of html.matchAll(/<input([^>]*type="hidden"[^>]*)>/g)) {
    const t = m[1];
    const n = /name="([^"]*)"/.exec(t)?.[1];
    const v = /value="([^"]*)"/.exec(t)?.[1] ?? "";
    if (n) fields[n.replace(/&(amp|quot|#x27|#39);/g, (x) => E[x])] = v.replace(/&(amp|quot|#x27|#39);/g, (x) => E[x]);
  }
  fields.email = email;
  fields.password = password;
  fields.next = "";
  const boundary = "----" + randomUUID().replaceAll("-", "");
  const body = Object.entries(fields)
    .map(([k, v]) => `--${boundary}\r\nContent-Disposition: form-data; name="${k}"\r\n\r\n${v}\r\n`)
    .join("") + `--${boundary}--\r\n`;
  const res = await fetch(`${BASE}/login`, {
    method: "POST",
    headers: { "Content-Type": `multipart/form-data; boundary=${boundary}`, Origin: BASE },
    body,
    redirect: "manual",
  });
  return (res.headers.getSetCookie().find((c) => c.startsWith(COOKIE)) ?? "").split(";")[0];
}

async function burst(path, cookie, concurrency, total) {
  const latencies = [];
  let errors = 0;
  let done = 0;
  const next = Math.random().toString(36).slice(2, 8);
  const worker = async () => {
    while (done < total) {
      done++;
      const t0 = performance.now();
      try {
        const res = await fetch(`${BASE}${path}${path.includes("?") ? "&" : "?"}c=${next}${done}`, {
          headers: cookie ? { Cookie: cookie } : {},
          redirect: "manual",
        });
        await res.arrayBuffer();
        if (res.status >= 500) errors++;
      } catch {
        errors++;
      }
      latencies.push(performance.now() - t0);
    }
  };
  const t0 = performance.now();
  await Promise.all(Array.from({ length: concurrency }, worker));
  const wall = (performance.now() - t0) / 1000;
  return {
    path,
    concurrency,
    total,
    rps: (total / wall).toFixed(1),
    p50: percentile(latencies, 50).toFixed(0),
    p95: percentile(latencies, 95).toFixed(0),
    p99: percentile(latencies, 99).toFixed(0),
    errors,
  };
}

async function main() {
  console.log("=".repeat(72));
  console.log("  ROOMLY — LOAD TEST");
  console.log(`  target: ${BASE}`);
  console.log("=".repeat(72));

  const cookie = await login("admin@roomly.local", "Admin@2026");
  if (!cookie) {
    console.error("Could not obtain a session — is the server running with seeded data?");
    process.exit(2);
  }
  console.log("  session: OK (admin)\n");

  const scenarios = [
    { path: "/login", auth: false, desc: "public page" },
    { path: "/dashboard", auth: true, desc: "authenticated page (DB reads)" },
    { path: "/api/notifications", auth: true, desc: "authenticated JSON API" },
    { path: "/api/availability?roomId=probe&date=2026-06-15&start=10:00&end=11:00", auth: true, desc: "availability conflict query" },
  ];

  for (const s of scenarios) {
    for (const conc of [1, 20]) {
      const total = conc === 1 ? 25 : 200;
      const r = await burst(s.path, s.auth ? cookie : null, conc, total);
      console.log(
        `  ${s.desc.padEnd(38)} c=${String(r.concurrency).padStart(2)} | ${String(r.total).padStart(3)} req | ` +
        `${String(r.rps).padStart(6)} req/s | p50 ${String(r.p50).padStart(4)} ms | ` +
        `p95 ${String(r.p95).padStart(4)} ms | p99 ${String(r.p99).padStart(4)} ms | err ${r.errors}`
      );
    }
    console.log("");
  }

  console.log("=".repeat(72));
  console.log("  Notes: single Node process, SQLite in WAL mode. Latency includes");
  console.log("  full HTML SSR. No 5xx should appear; if it does, investigate.");
  console.log("=".repeat(72));
}

main().catch((e) => {
  console.error("Load test crashed:", e);
  process.exit(2);
});
