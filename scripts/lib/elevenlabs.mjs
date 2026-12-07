import fs from "node:fs";
import { http, retry, HttpError, log, requireEnv } from "./util.mjs";

const API = "https://api.elevenlabs.io/v1";

/** Convert ElevenLabs character alignment to word timings, ignoring [audio tags]. */
export function alignmentToWords(al) {
  const words = [];
  let cur = null, inTag = false;
  for (let i = 0; i < al.characters.length; i++) {
    const ch = al.characters[i];
    if (ch === "[") { inTag = true; if (cur) { words.push(cur); cur = null; } continue; }
    if (ch === "]") { inTag = false; continue; }
    if (inTag) continue;
    if (/\s/.test(ch)) { if (cur) { words.push(cur); cur = null; } continue; }
    if (!cur) cur = { text: "", start: al.character_start_times_seconds[i], end: al.character_end_times_seconds[i] };
    cur.text += ch;
    cur.end = al.character_end_times_seconds[i];
  }
  if (cur) words.push(cur);
  return words;
}

const bitrateKbps = (fmt) => Number(fmt.split("_").pop()) || 128;

function voiceSettings(model, el) {
  if (model === "eleven_v3") {
    // v3 only accepts stability 0.0 (Creative), 0.5 (Natural) or 1.0 (Robust)
    const snap = [0, 0.5, 1].reduce((a, b) => (Math.abs(b - el.stability) < Math.abs(a - el.stability) ? b : a));
    return { stability: snap, similarity_boost: el.similarityBoost };
  }
  return { stability: el.stability, similarity_boost: el.similarityBoost, style: el.style, speed: el.speed, use_speaker_boost: true };
}

/**
 * Returns { audioSeconds, words|null, model }. Saves MP3 to outFile.
 * Tries timestamps endpoint first; falls back to plain TTS (timings are then estimated).
 */
export async function synthesize({ text, cfg, outFile }) {
  requireEnv(["ELEVENLABS_API_KEY", "ELEVENLABS_VOICE_ID"]);
  const el = cfg.elevenlabs;
  const voice = process.env.ELEVENLABS_VOICE_ID;
  const models = [el.modelId, ...(el.fallbackModelIds || [])];
  let lastErr;
  for (const model of models) {
    const body = JSON.stringify({ text, model_id: model, voice_settings: voiceSettings(model, el) });
    const headers = { "xi-api-key": process.env.ELEVENLABS_API_KEY, "Content-Type": "application/json" };
    const q = `output_format=${el.outputFormat}`;
    const transient = (e) => !(e instanceof HttpError) || e.status === 429 || e.status >= 500;
    try {
      try {
        const res = await retry(() => http(`${API}/text-to-speech/${voice}/with-timestamps?${q}`, { method: "POST", headers, body }, { timeoutMs: 240000 }), { tries: 3, baseMs: 4000, label: `elevenlabs:${model}`, shouldRetry: transient });
        const j = await res.json();
        const audio = Buffer.from(j.audio_base64, "base64");
        fs.writeFileSync(outFile, audio);
        const al = j.alignment || j.normalized_alignment;
        const words = al ? alignmentToWords(al) : null;
        const est = (audio.length * 8) / (bitrateKbps(el.outputFormat) * 1000);
        const end = al ? Math.max(...al.character_end_times_seconds) : 0;
        log.info(`ElevenLabs ok (${model}): ${audio.length} bytes, ~${est.toFixed(1)}s, aligned words: ${words?.length ?? "none"}`);
        return { audioSeconds: Math.max(est, end), words, model };
      } catch (e) {
        if (e instanceof HttpError && [400, 404, 422].includes(e.status) && !/quota|voice_not_found|payment|paid_plan/i.test(e.body)) {
          log.warn(`timestamps endpoint refused (${e.status}); using plain TTS with estimated word timing`);
          const res = await retry(() => http(`${API}/text-to-speech/${voice}?${q}`, { method: "POST", headers, body }, { timeoutMs: 240000 }), { tries: 3, baseMs: 4000, label: `elevenlabs-plain:${model}`, shouldRetry: transient });
          const audio = Buffer.from(await res.arrayBuffer());
          fs.writeFileSync(outFile, audio);
          return { audioSeconds: (audio.length * 8) / (bitrateKbps(el.outputFormat) * 1000), words: null, model };
        }
        throw e;
      }
    } catch (e) {
      lastErr = e;
      log.warn(`ElevenLabs model ${model} failed: ${e.message.slice(0, 250)}`);
      if (e instanceof HttpError && /quota_exceeded|paid_plan_required|voice_not_found/i.test(e.body)) break; // other models will not help
    }
  }
  throw lastErr;
}
