import fs from "node:fs";
import path from "node:path";
import { ROOT, loadDotEnv } from "./util.mjs";

loadDotEnv();

export function loadConfig() {
  const cfg = JSON.parse(fs.readFileSync(path.join(ROOT, "config", "config.json"), "utf8"));
  if (process.env.GEMINI_MODEL) cfg.gemini.models = [process.env.GEMINI_MODEL, ...cfg.gemini.models];
  return cfg;
}

/**
 * Safety gate. A video is only published when ALL are true:
 *  1. run mode is "publish"
 *  2. config.publish.enabled === true  OR  env PUBLISH_ENABLED === "true"
 * Anything else is a preview (render + artifact, no upload).
 */
export function publishAllowed(cfg, mode) {
  if (mode !== "publish") return { allowed: false, reason: `mode is "${mode}" (needs "publish")` };
  const on = cfg.publish.enabled === true || String(process.env.PUBLISH_ENABLED).toLowerCase() === "true";
  if (!on) return { allowed: false, reason: "publishing is disabled (config.publish.enabled=false and PUBLISH_ENABLED is not 'true')" };
  return { allowed: true };
}
