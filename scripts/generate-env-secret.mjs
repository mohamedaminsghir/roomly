#!/usr/bin/env node
/**
 * Ensures .env exists and that AUTH_SECRET is a strong per-installation random
 * value. Used by install.bat, start.bat and the security update script so that
 * no two installations ever share the same session-signing secret.
 *
 * Rules:
 *   - .env missing            -> created from .env.example
 *   - AUTH_SECRET missing     -> appended with a fresh random 96-hex secret
 *   - AUTH_SECRET placeholder / weak (< 32 chars, "change-me", "dev-only",
 *     "secret", "changeme" patterns) -> replaced with a fresh random secret
 *   - AUTH_SECRET already OK  -> left untouched (idempotent)
 */
import { readFileSync, writeFileSync, existsSync, copyFileSync } from "node:fs";
import { randomBytes } from "node:crypto";
import { fileURLToPath } from "node:url";
import path from "node:path";

const here = path.dirname(fileURLToPath(import.meta.url));
const ENV_FILE = path.join(here, "..", ".env");
const EXAMPLE = path.join(here, "..", ".env.example");

if (!existsSync(ENV_FILE)) {
  if (!existsSync(EXAMPLE)) {
    console.error("[ERREUR] .env.example introuvable.");
    process.exit(1);
  }
  copyFileSync(EXAMPLE, ENV_FILE);
}

const WEAK = [/change-?me/i, /dev-?only/i, /^secret$/i, /CHANGEME/, /REPLACE/, /PLACEHOLDER/i];

function isWeak(value) {
  if (value.length < 32) return true;
  return WEAK.some((re) => re.test(value));
}

function generate() {
  return randomBytes(48).toString("hex"); // 96 hex chars
}

let raw = readFileSync(ENV_FILE, "utf8");
const lines = raw.split(/\r?\n/);
const idx = lines.findIndex((l) => /^\s*AUTH_SECRET\s*=/.test(l));

if (idx === -1) {
  raw = raw.replace(/\s*$/, "\n") + `AUTH_SECRET="${generate()}"\n`;
  writeFileSync(ENV_FILE, raw);
  console.log("[OK] AUTH_SECRET genere et ajoute au fichier .env");
} else {
  const current = (lines[idx].match(/AUTH_SECRET\s*=\s*"?([^"\r\n#]*)"?/) || [])[1] ?? "";
  if (isWeak(current.trim())) {
    lines[idx] = `AUTH_SECRET="${generate()}"`;
    writeFileSync(ENV_FILE, lines.join("\n"));
    console.log("[OK] AUTH_SECRET faible remplace par une valeur aleatoire forte.");
  } else {
    console.log("[OK] AUTH_SECRET deja fort — inchang.");
  }
}
