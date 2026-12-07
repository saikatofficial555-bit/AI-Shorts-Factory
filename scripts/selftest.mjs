#!/usr/bin/env node
// Offline checks (no API keys, no network). Add --render to also render a full mock video.
import { spawnSync } from "node:child_process";
import assert from "node:assert/strict";
import { loadConfig } from "./lib/config.mjs";
import { validateStory, splitWords } from "./lib/story.mjs";
import { SAMPLE_RAW_STORY } from "./lib/sample-story.mjs";
import { estimateWords, buildTimeline } from "./lib/timing.mjs";
import { alignmentToWords } from "./lib/elevenlabs.mjs";
import { renderSfx, renderMusic, SFX_BUILDERS } from "./lib/synth.mjs";
import { checkDuplicate } from "./lib/history.mjs";
import { publishAllowed } from "./lib/config.mjs";

const cfg = loadConfig();
const story = validateStory(SAMPLE_RAW_STORY, cfg);
assert.equal(story.scenes.length, 10);
for (const s of story.scenes) assert.equal(splitWords(s.narrationHi).length, s.narrationRoman.split(" ").length, "word counts must match");
console.log("✅ story validation");

const words = estimateWords(story.scenes.map((s) => s.narrationHi).join(" "), 52);
const tl = buildTimeline({ story, aligned: words, audioSeconds: 52, fps: 30, tailSeconds: 0.9 });
assert.ok(tl.totalFrames > 52 * 30 && tl.totalFrames < 56 * 30);
assert.equal(tl.words.length, story.scenes.reduce((a, s) => a + s.narrationRoman.split(" ").length, 0));
tl.scenes.forEach((s, i) => i && assert.equal(s.startFrame, tl.scenes[i - 1].startFrame + tl.scenes[i - 1].durationFrames));
console.log(`✅ timeline (${tl.scenes.length} scenes, ${(tl.totalFrames / 30).toFixed(1)}s)`);

const al = { characters: [..."[laughs] हा हा"], character_start_times_seconds: [...Array(13).keys()].map((i) => i * 0.1), character_end_times_seconds: [...Array(13).keys()].map((i) => i * 0.1 + 0.1) };
assert.deepEqual(alignmentToWords(al).map((w) => w.text), ["हा", "हा"]);
console.log("✅ ElevenLabs alignment parser (ignores [audio tags])");

for (const n of Object.keys(SFX_BUILDERS)) assert.ok(renderSfx(n).length > 1000);
assert.ok(renderMusic("mystery", 3).length > 3 * 44100 - 10);
console.log("✅ synthesized music + SFX");

const hist = { items: [{ topic: story.topic, title: story.title, title_roman: story.title_roman, fingerprint: `${story.topic} ${story.title_roman}` }] };
assert.ok(checkDuplicate(hist, story).duplicate);
console.log("✅ duplicate detection");

assert.equal(publishAllowed({ publish: { enabled: false } }, "publish").allowed, false);
assert.equal(publishAllowed({ publish: { enabled: true } }, "preview").allowed, false);
assert.equal(publishAllowed({ publish: { enabled: true } }, "publish").allowed, true);
console.log("✅ publish safety gate");

// ---- uploader flow tests with a mocked fetch (no network) ----
{
  process.env.FACTORY_FAST = "1";
  Object.assign(process.env, { YT_CLIENT_ID: "id", YT_CLIENT_SECRET: "secret", YT_REFRESH_TOKEN: "refresh", IG_USER_ID: "123", IG_ACCESS_TOKEN: "igtoken" });
  const fs = await import("node:fs");
  const os = await import("node:os");
  const tmp = `${os.tmpdir()}/selftest.mp4`;
  fs.writeFileSync(tmp, Buffer.alloc(2048, 1));
  const calls = [];
  const realFetch = globalThis.fetch;
  globalThis.fetch = async (url, opts = {}) => {
    const u = String(url);
    calls.push(`${opts.method || "GET"} ${u.split("?")[0]}`);
    const json = (o, h = {}) => new Response(JSON.stringify(o), { status: 200, headers: h });
    if (u.includes("oauth2.googleapis.com/token")) return json({ access_token: "at" });
    if (u.includes("upload/youtube/v3/videos")) {
      const b = JSON.parse(opts.body);
      assert.equal(b.status.containsSyntheticMedia, true);
      assert.equal(b.status.privacyStatus, "private");
      return json({}, { location: "https://upload.example/session" });
    }
    if (u === "https://upload.example/session") return json({ id: "YT123", status: { privacyStatus: "private" } });
    if (u.includes("youtube/v3/videos?part=status")) return json({ items: [{ status: { uploadStatus: "processed" } }] });
    if (u.endsWith("/123/media")) { assert.match(String(opts.body), /upload_type=resumable/); return json({ id: "CONT1" }); }
    if (u.includes("rupload.facebook.com")) { assert.equal(opts.headers.Authorization, "OAuth igtoken"); return json({ success: true }); }
    if (u.includes("/CONT1?fields=status_code")) return json({ status_code: "FINISHED" });
    if (u.endsWith("/123/media_publish")) return json({ id: "MEDIA1" });
    if (u.includes("/MEDIA1?fields=permalink")) return json({ permalink: "https://instagram.com/reel/abc" });
    throw new Error("unexpected fetch " + u);
  };
  const { buildMeta } = await import("./lib/meta.mjs");
  const { uploadToYouTube } = await import("./lib/youtube.mjs");
  const { uploadToInstagram } = await import("./lib/instagram.mjs");
  const meta = buildMeta(story);
  assert.ok(meta.youtubeTitle.length <= 100 && meta.instagramCaption.length <= 2200);
  const yt = await uploadToYouTube({ file: tmp, meta, cfg });
  assert.equal(yt.id, "YT123"); assert.equal(yt.processing, "processed");
  const ig = await uploadToInstagram({ file: tmp, meta, cfg });
  assert.equal(ig.id, "MEDIA1");
  globalThis.fetch = realFetch;
  console.log(`✅ YouTube + Instagram upload flows (mocked, ${calls.length} requests)`);
}

if (process.argv.includes("--render")) {
  const r = spawnSync("node", ["scripts/run.mjs", "--mock", "--mode=preview"], { stdio: "inherit" });
  process.exit(r.status ?? 1);
}
console.log("\nAll offline checks passed. Run `npm run selftest -- --render` for a full mock render.");
