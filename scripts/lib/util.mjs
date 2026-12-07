import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
export const DATA_DIR = path.join(ROOT, "data");
export const LOG_DIR = path.join(DATA_DIR, "logs");
export const WORK_DIR = path.join(ROOT, "work");
export const OUT_DIR = path.join(ROOT, "out");

export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
export const ensureDir = (d) => fs.mkdirSync(d, { recursive: true });

export function istNow() {
  // Asia/Kolkata wall-clock string, e.g. 2026-12-07 12:00:03
  return new Date().toLocaleString("sv-SE", { timeZone: "Asia/Kolkata" });
}

export function slugify(s) {
  return String(s).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 40) || "video";
}

/** Redact secrets from any string before logging. */
const SECRET_ENV = ["GEMINI_API_KEY", "ELEVENLABS_API_KEY", "YT_CLIENT_SECRET", "YT_REFRESH_TOKEN", "IG_ACCESS_TOKEN"];
export function redact(text) {
  let out = String(text);
  for (const k of SECRET_ENV) {
    const v = process.env[k];
    if (v && v.length > 6) out = out.split(v).join(`<${k}>`);
  }
  return out.replace(/([?&](?:key|access_token)=)[^&\s"]+/gi, "$1<redacted>");
}

export const log = {
  file: null,
  init(runId) {
    ensureDir(LOG_DIR);
    this.file = path.join(LOG_DIR, `${new Date().toISOString().slice(0, 10)}.log`);
    this.runId = runId;
  },
  _w(level, msg, extra) {
    const line = `[${istNow()} IST] [${level}]${this.runId ? ` [${this.runId}]` : ""} ${redact(msg)}${extra ? " " + redact(JSON.stringify(extra)) : ""}`;
    (level === "ERROR" ? console.error : console.log)(line);
    if (this.file) fs.appendFileSync(this.file, line + "\n");
  },
  info: (m, e) => log._w("INFO", m, e),
  warn: (m, e) => log._w("WARN", m, e),
  error: (m, e) => log._w("ERROR", m, e),
};

/** Append one JSON line to the upload status log (data/upload-log.jsonl). */
export function uploadLog(entry) {
  ensureDir(DATA_DIR);
  fs.appendFileSync(path.join(DATA_DIR, "upload-log.jsonl"), redact(JSON.stringify({ at: new Date().toISOString(), ...entry })) + "\n");
}

export async function retry(fn, { tries = 3, baseMs = 2000, label = "task", shouldRetry = () => true } = {}) {
  let lastErr;
  for (let i = 1; i <= tries; i++) {
    try {
      return await fn(i);
    } catch (e) {
      lastErr = e;
      const retryable = shouldRetry(e);
      log.warn(`${label} failed (attempt ${i}/${tries}): ${e.message}`);
      if (!retryable || i === tries) break;
      await sleep(baseMs * 2 ** (i - 1));
    }
  }
  throw lastErr;
}

export class HttpError extends Error {
  constructor(status, body, url) {
    super(`HTTP ${status} from ${redact(url)}: ${redact(String(body).slice(0, 400))}`);
    this.status = status;
    this.body = body;
  }
}
export const isTransient = (e) => !(e instanceof HttpError) || e.status === 429 || e.status >= 500 || e.status === 408;

export async function http(url, opts = {}, { timeoutMs = 120000 } = {}) {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch(url, { ...opts, signal: ctrl.signal });
    if (!res.ok) throw new HttpError(res.status, await res.text().catch(() => ""), url);
    return res;
  } finally {
    clearTimeout(t);
  }
}

export function requireEnv(names) {
  const missing = names.filter((n) => !process.env[n]);
  if (missing.length) throw new Error(`Missing required environment variable(s): ${missing.join(", ")}`);
}

export function loadDotEnv() {
  const p = path.join(ROOT, ".env");
  if (!fs.existsSync(p)) return;
  for (const line of fs.readFileSync(p, "utf8").split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (m && !line.trim().startsWith("#") && process.env[m[1]] === undefined) process.env[m[1]] = m[2].replace(/^["']|["']$/g, "");
  }
}
