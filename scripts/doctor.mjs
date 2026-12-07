#!/usr/bin/env node
// Checks your setup. Safe: it never uploads anything.
import { loadConfig } from "./lib/config.mjs";
import { http } from "./lib/util.mjs";
import { getAccessToken } from "./lib/youtube.mjs";

const cfg = loadConfig();
const ok = (m) => console.log("  ✅ " + m), bad = (m) => console.log("  ❌ " + m), warn = (m) => console.log("  ⚠️  " + m);
const has = (k) => !!process.env[k];
console.log(`Node ${process.version} ${Number(process.versions.node.split(".")[0]) >= 20 ? "✅" : "❌ (need >= 20)"}`);
console.log(`\nPublishing: config.publish.enabled=${cfg.publish.enabled}, PUBLISH_ENABLED=${process.env.PUBLISH_ENABLED || "(unset)"}  -> ${cfg.publish.enabled || process.env.PUBLISH_ENABLED === "true" ? "LIVE POSSIBLE in --mode=publish" : "preview only (safe)"}`);

console.log("\nGemini");
if (!has("GEMINI_API_KEY")) bad("GEMINI_API_KEY missing");
else try {
  const r = await http("https://generativelanguage.googleapis.com/v1beta/models?pageSize=200", { headers: { "x-goog-api-key": process.env.GEMINI_API_KEY } }, { timeoutMs: 20000 });
  const names = (await r.json()).models.map((m) => m.name.replace("models/", ""));
  ok(`key works (${names.length} models visible)`);
  for (const m of cfg.gemini.models) (names.includes(m) ? ok : warn)(`model "${m}" ${names.includes(m) ? "available" : "not listed (alias or retired?) - the factory will skip it"}`);
} catch (e) { bad("Gemini check failed: " + e.message); }

console.log("\nElevenLabs");
if (!has("ELEVENLABS_API_KEY")) bad("ELEVENLABS_API_KEY missing");
else {
  has("ELEVENLABS_VOICE_ID") ? ok("voice id set") : bad("ELEVENLABS_VOICE_ID missing");
  try {
    const r = await http(`https://api.elevenlabs.io/v1/voices/${process.env.ELEVENLABS_VOICE_ID || "x"}`, { headers: { "xi-api-key": process.env.ELEVENLABS_API_KEY } }, { timeoutMs: 20000 });
    ok(`voice found: ${(await r.json()).name}`);
  } catch (e) { warn("could not read voice (restricted key or wrong id): " + e.message.slice(0, 140)); }
}

console.log("\nYouTube");
if (!["YT_CLIENT_ID", "YT_CLIENT_SECRET", "YT_REFRESH_TOKEN"].every(has)) warn("YT_* secrets incomplete (only needed for publishing)");
else try { await getAccessToken(); ok("refresh token works"); } catch (e) { bad("token refresh failed: " + e.message.slice(0, 200)); }

console.log("\nInstagram");
if (!["IG_USER_ID", "IG_ACCESS_TOKEN"].every(has)) warn("IG_* secrets incomplete (only needed for publishing)");
else try {
  const r = await http(`https://graph.instagram.com/${cfg.publish.instagram.apiVersion}/me?fields=username,account_type&access_token=${encodeURIComponent(process.env.IG_ACCESS_TOKEN)}`, {}, { timeoutMs: 20000 });
  const j = await r.json();
  ok(`token works for @${j.username} (${j.account_type})`);
} catch (e) { bad("Instagram check failed: " + e.message.slice(0, 200)); }
