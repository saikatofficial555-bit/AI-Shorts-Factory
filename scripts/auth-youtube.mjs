#!/usr/bin/env node
// One-time local helper: obtains a YouTube OAuth refresh token (Desktop-app OAuth client).
import http from "node:http";
import { loadDotEnv } from "./lib/util.mjs";
loadDotEnv();

const id = process.env.YT_CLIENT_ID, secret = process.env.YT_CLIENT_SECRET;
if (!id || !secret) { console.error("Set YT_CLIENT_ID and YT_CLIENT_SECRET in .env first (see README step 5)."); process.exit(1); }
const PORT = 8976, redirect = `http://127.0.0.1:${PORT}`;
const scope = ["https://www.googleapis.com/auth/youtube.upload", "https://www.googleapis.com/auth/youtube.readonly"].join(" ");
const url = "https://accounts.google.com/o/oauth2/v2/auth?" + new URLSearchParams({ client_id: id, redirect_uri: redirect, response_type: "code", scope, access_type: "offline", prompt: "consent" });

console.log("\n1) Open this URL in your browser and approve access (choose the YouTube channel you want to post to):\n\n" + url + "\n");
const server = http.createServer(async (req, res) => {
  const code = new URL(req.url, redirect).searchParams.get("code");
  if (!code) { res.end("Waiting for authorisation…"); return; }
  try {
    const r = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ code, client_id: id, client_secret: secret, redirect_uri: redirect, grant_type: "authorization_code" }),
    });
    const j = await r.json();
    if (!j.refresh_token) throw new Error("No refresh_token returned: " + JSON.stringify(j));
    res.end("Done! You can close this tab and return to the terminal.");
    console.log("\n2) SUCCESS. Save this value as the GitHub secret YT_REFRESH_TOKEN:\n\n" + j.refresh_token + "\n");
  } catch (e) {
    res.end("Error: " + e.message);
    console.error(e.message);
  }
  server.close();
});
server.listen(PORT, "127.0.0.1", () => console.log(`Listening on ${redirect} for the Google redirect…`));
