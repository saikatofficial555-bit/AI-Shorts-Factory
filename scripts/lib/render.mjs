import fs from "node:fs";
import path from "node:path";
import { ROOT, ensureDir, log } from "./util.mjs";
import { renderMusic, renderSfx, writeWav, SR } from "./synth.mjs";

/** Writes music + SFX into <jobDir>/public and returns the props object for the Remotion composition. */
export function prepareProps({ jobDir, story, timeline, cfg, narrationFile, title }) {
  const pub = path.join(jobDir, "public");
  ensureDir(pub);
  const v = cfg.video;
  const fps = v.fps;

  const music = renderMusic(story.musicMood, timeline.totalFrames / fps + 1, Date.now() % 100000);
  writeWav(path.join(pub, "music.wav"), music);

  const sfxEvents = [];
  const used = new Set();
  const add = (name, frame, volume = 1) => {
    if (!name || name === "none") return;
    used.add(name);
    sfxEvents.push({ file: `sfx_${name}.wav`, frame: Math.max(0, Math.round(frame)), volume });
  };

  const scenes = timeline.scenes.map((s, i) => {
    const popupAt = Math.min(Math.round(fps * 0.55), Math.floor(s.durationFrames * 0.35));
    if (i > 0) add("whoosh", s.startFrame, 0.45);
    add(s.sfx, s.startFrame + (i === 0 ? 4 : 8));
    if (s.popup !== "none" && s.sfx !== "pop") add("pop", s.startFrame + popupAt, 0.7);
    return { index: i, ...s, popupAt };
  });

  for (const name of used) {
    const w = renderSfx(name);
    if (w) writeWav(path.join(pub, `sfx_${name}.wav`), w);
  }

  return {
    channelName: cfg.channel.name,
    title,
    fps,
    width: v.width,
    height: v.height,
    durationInFrames: timeline.totalFrames,
    transitionFrames: v.transitionFrames,
    narrationFile,
    musicFile: "music.wav",
    musicVolume: v.musicVolume,
    sfxVolume: v.sfxVolume,
    characters: story.characters,
    scenes,
    words: timeline.words,
    sfxEvents,
  };
}

export async function renderVideo({ jobDir, props, outFile, cfg }) {
  const { bundle } = await import("@remotion/bundler");
  const { renderMedia, selectComposition } = await import("@remotion/renderer");
  ensureDir(path.dirname(outFile));
  log.info("Bundling Remotion project…");
  const serveUrl = await bundle({
    entryPoint: path.join(ROOT, "src", "index.ts"),
    publicDir: path.join(jobDir, "public"),
  });
  const composition = await selectComposition({ serveUrl, id: "Short", inputProps: props });
  log.info(`Rendering ${composition.width}x${composition.height} @ ${composition.fps}fps, ${composition.durationInFrames} frames (${(composition.durationInFrames / composition.fps).toFixed(1)}s)`);
  let lastPct = -1;
  await renderMedia({
    composition,
    serveUrl,
    codec: "h264",
    outputLocation: outFile,
    inputProps: props,
    concurrency: cfg.video.concurrency,
    pixelFormat: "yuv420p",
    crf: 20,
    x264Preset: "fast",
    audioCodec: "aac",
    audioBitrate: "192k",
    enforceAudioTrack: true,
    timeoutInMilliseconds: 180000,
    onProgress: ({ progress }) => {
      const pct = Math.floor(progress * 10) * 10;
      if (pct !== lastPct) {
        lastPct = pct;
        log.info(`render ${pct}%`);
      }
    },
  });
  const mb = (fs.statSync(outFile).size / 1048576).toFixed(1);
  log.info(`Render finished: ${outFile} (${mb} MB)`);
  return outFile;
}

export const SAMPLE_RATE = SR;
