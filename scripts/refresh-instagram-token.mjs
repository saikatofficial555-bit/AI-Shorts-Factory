#!/usr/bin/env node
// Refreshes a long-lived Instagram token (valid 60 days; must be >24h old). Prints the new token.
import { loadDotEnv } from "./lib/util.mjs";
import { refreshIgToken } from "./lib/instagram.mjs";
loadDotEnv();
try {
  const j = await refreshIgToken();
  if (process.argv.includes("--quiet")) process.stdout.write(j.access_token);
  else console.log(`New token (expires in ~${Math.round(j.expires_in / 86400)} days):\n\n${j.access_token}\n\nUpdate the GitHub secret IG_ACCESS_TOKEN with it.`);
} catch (e) { console.error("Refresh failed:", e.message); process.exit(1); }
