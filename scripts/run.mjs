#!/usr/bin/env node
/**
 * AI content factory orchestrator.
 *   node scripts/run.mjs --mode=preview            (default: render only, nothing is uploaded)
 *   node scripts/run.mjs --mode=publish            (uploads ONLY if publishing is enabled, see config.json)
 *   node scripts/run.mjs --mock                    (no API keys needed: sample story + synthetic voice)
 *   options: --category="science"  --no-youtube  --no-instagram  --no-render (test logic without Remotion)
 */
import fs from "node:fs";
import path from "node:path";
import { loadConfig, publishAllowed } from "./lib/config.mjs";
import { ROOT, WORK_DIR, OUT_DIR, DATA_DIR, ensureDir, log, uploadLog, requireEnv, istNow, slugify } from "./lib/util.mjs";
import { loadHistory, saveHistory, checkDuplicate, recordItem } from "./lib/history.mjs";
import { fetchTrends } from "./lib/trends.mjs";
import { generateStory } from "./lib/gemini.mjs";
import { validateStory, stripTags } from "./lib/story.mjs";
import { SAMPLE_RAW_STORY } from "./lib/sample-story.mjs";
import { synthesize } from "./lib/elevenlabs.mjs";
import { estimateWords, buildTimeline } from "./lib/timing.mjs";
import { babble, writeWav } from "./lib/synth.mjs";
import { prepareProps, renderVideo } from "./lib/render.mjs";
import { buildMeta } from "./lib/meta.mjs";
import { uploadToYouTube } from "./lib/youtube.mjs";
import { uploadToInstagram } from "./lib/instagram.mjs";

const args = Object.fromEntries(process.argv.slice(2).map((a) => { const [k, v] = a.replace(/^--/, "").split("="); return [k, v ?? true]; }));
const mode = args.mode === "publish" ? "publish" : "preview";
const mock = !!args.mock;
const sleepMs = (ms) => new Promise((r) => setTimeout(r, ms));

/** Minutes since midnight in IST (fractional). */
export function istMinutes(d = new Date()) {
  const parts = Object.fromEntries(new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Kolkata", hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: false }).formatToParts(d).map((p) => [p.type, p.value]));
  return (Number(parts.hour) % 24) * 60 + Number(parts.minute) + Number(parts.second) / 60;
}
/** Milliseconds to wait for the next slot, if one is within maxWaitMinutes; otherwise 0. */
export function msUntilSlot(slots, maxWaitMinutes, now = istMinutes()) {
  let best = Infinity;
  for (const s of slots || []) {
    const [h, m] = s.split(":").map(Number);
    const diff = h * 60 + m - now;
    if (diff > 0 && diff < best) best = diff;
  }
  return best <= maxWaitMinutes ? Math.round(best * 60000) : 0;
}
const runId = new Date().toISOString().replace(/[-:T]/g, "").slice(0, 14);

function pickCategory(cfg, history) {
  if (args.category && args.category !== true) return args.category;
  const recent = history.items.slice(-12).map((i) => i.category);
  const counts = Object.fromEntries(cfg.channel.categories.map((c) => [c, recent.filter((r) => r === c).length]));
  const min = Math.min(...Object.values(counts));
  const pool = cfg.channel.categories.filter((c) => counts[c] === min);
  return pool[Math.floor(Math.random() * pool.length)];
}

async function main() {
  log.init(runId);
  const cfg = loadConfig();
  const gate = publishAllowed(cfg, mode);
  log.info(`=== run ${runId} | mode=${mode}${mock ? " (MOCK)" : ""} | publishing ${gate.allowed ? "ENABLED" : "OFF - " + gate.reason}`);

  const history = loadHistory();
  const jobDir = path.join(WORK_DIR, runId);
  ensureDir(path.join(jobDir, "public"));
  ensureDir(OUT_DIR);
  const fps = cfg.video.fps;

  // ---------- 1. story + voice (with one regeneration if the narration length is off) ----------
  let story, tts, aligned, feedbackSeed = "";
  const narrationFile = mock ? "narration.wav" : "narration.mp3";
  for (let attempt = 1; attempt <= 2; attempt++) {
    if (mock) {
      story = validateStory(SAMPLE_RAW_STORY, cfg);
    } else {
      requireEnv(["GEMINI_API_KEY"]);
      const trends = await fetchTrends(cfg);
      const category = pickCategory(cfg, history);
      story = await generateStory({ trends, history, category, cfg, checkDuplicate, feedbackSeed });
    }
    log.info(`Story: "${story.title_roman}" [${story.category}] ${story.scenes.length} scenes, ${story.totalWords} words, model=${story.model || "mock"}`);
    fs.writeFileSync(path.join(jobDir, "story.json"), JSON.stringify(story, null, 2));

    const narration = story.scenes.map((s) => s.narrationHi).join("\n");
    if (mock) {
      const words = estimateWords(stripTags(narration), 52);
      writeWav(path.join(jobDir, "public", narrationFile), babble(words, 53));
      tts = { audioSeconds: 52, words };
    } else {
      tts = await synthesize({ text: narration, cfg, outFile: path.join(jobDir, "public", narrationFile) });
    }
    aligned = tts.words?.length ? tts.words : estimateWords(stripTags(narration), tts.audioSeconds);
    const { targetSecondsMin: lo, targetSecondsMax: hi } = cfg.channel;
    const secs = tts.audioSeconds;
    log.info(`Narration length: ${secs.toFixed(1)}s (target ${lo}-${hi}s)`);
    if (!mock && attempt === 1 && (secs > hi + 6 || secs < lo - 8)) {
      const perWord = secs / story.totalWords;
      const delta = Math.round(Math.abs(secs - (lo + hi) / 2) / perWord);
      feedbackSeed = secs > hi ? `The narration came out ${secs.toFixed(0)}s long. Remove about ${delta} Hindi words in total so it fits ${lo}-${hi}s.` : `The narration came out only ${secs.toFixed(0)}s. Add about ${delta} Hindi words (more suspense and funny dialogue) so it reaches ${lo}-${hi}s.`;
      log.warn(`Length out of range; regenerating once. ${feedbackSeed}`);
      continue;
    }
    break;
  }

  // ---------- 2. timeline, assets, render ----------
  const timeline = buildTimeline({ story, aligned, audioSeconds: tts.audioSeconds, fps, tailSeconds: cfg.video.tailSeconds });
  const props = prepareProps({ jobDir, story, timeline, cfg, narrationFile, title: story.title_roman });
  fs.writeFileSync(path.join(jobDir, "props.json"), JSON.stringify(props));
  const outFile = path.join(OUT_DIR, `${runId}-${slugify(story.title_roman)}.mp4`);
  if (args["no-render"]) { log.warn("--no-render: skipping Remotion render (logic test only)"); fs.writeFileSync(outFile, Buffer.from("fake-mp4-for-tests")); } else await renderVideo({ jobDir, props, outFile, cfg });

  const meta = buildMeta(story);
  fs.writeFileSync(outFile.replace(/\.mp4$/, ".json"), JSON.stringify({ title: story.title, meta, story: { topic: story.topic, category: story.category } }, null, 2));
  log.info(`YouTube title: ${meta.youtubeTitle}`);

  const item = recordItem(history, story, { id: runId, status: mock ? "mock" : gate.allowed ? "rendered" : "preview", file: path.basename(outFile) });
  if (!mock) saveHistory(history, cfg.history.keepLast);

  // ---------- 3. publish (gated) ----------
  const summary = [`**${story.title_roman}** (${story.category}) - ${(timeline.totalFrames / fps).toFixed(1)}s`];
  let failures = 0;
  if (!gate.allowed) {
    log.info(`PREVIEW ONLY - not uploading (${gate.reason}). Download the MP4 from the workflow artifact or ./out.`);
    summary.push(`Preview only (${gate.reason}).`);
    uploadLog({ runId, platform: "all", status: "skipped-preview", reason: gate.reason, title: story.title_roman });
  } else {
    const wait = msUntilSlot(cfg.publish.slotsIst, cfg.publish.maxWaitMinutes);
    if (wait > 0 && !args["no-wait"]) { log.info(`Video is ready; waiting ${(wait / 60000).toFixed(1)} min for the scheduled slot before uploading…`); await sleepMs(wait); }
    const targets = [
      ["youtube", cfg.publish.youtube.enabled && !args["no-youtube"], uploadToYouTube],
      ["instagram", cfg.publish.instagram.enabled && !args["no-instagram"], uploadToInstagram],
    ];
    for (const [platform, on, fn] of targets) {
      if (!on) { uploadLog({ runId, platform, status: "disabled" }); continue; }
      uploadLog({ runId, platform, status: "started", title: story.title_roman });
      try {
        const r = await fn({ file: outFile, meta, cfg });
        item[platform] = { status: "published", ...r };
        item.status = "published";
        uploadLog({ runId, platform, status: "success", ...r });
        summary.push(`${platform}: published ${r.url || r.id}${r.privacy ? ` (${r.privacy})` : ""}`);
      } catch (e) {
        failures++;
        item[platform] = { status: "failed", error: String(e.message).slice(0, 300) };
        uploadLog({ runId, platform, status: "failed", error: e.message });
        log.error(`${platform} upload failed: ${e.message}`);
        summary.push(`${platform}: FAILED - ${String(e.message).slice(0, 160)}`);
      }
    }
    if (!mock) saveHistory(history, cfg.history.keepLast);
  }

  if (process.env.GITHUB_STEP_SUMMARY) fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, `### Run ${runId} (${istNow()} IST)\n${summary.map((s) => `- ${s}`).join("\n")}\n`);
  if (failures) process.exitCode = 1;
  log.info("=== done");
}

main().catch((e) => {
  log.error(`RUN FAILED: ${e.stack || e.message}`);
  try { uploadLog({ runId, platform: "pipeline", status: "failed", error: e.message }); } catch {}
  if (process.env.GITHUB_STEP_SUMMARY) fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, `### Run ${runId} FAILED\n\`\`\`\n${String(e.message).slice(0, 800)}\n\`\`\`\n`);
  process.exit(1);
});
