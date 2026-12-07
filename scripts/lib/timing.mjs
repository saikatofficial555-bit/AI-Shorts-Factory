import { splitWords, stripTags } from "./story.mjs";

/** Estimate word timings when the TTS service gives no timestamps. */
export function estimateWords(narrationHiAll, audioSeconds) {
  const words = splitWords(narrationHiAll);
  const w = words.map((x) => x.length + (/[।,.?!]$/.test(x) ? 4 : 0) + 1);
  const total = w.reduce((a, b) => a + b, 0);
  const lead = 0.12, usable = Math.max(1, audioSeconds - lead - 0.1);
  let t = lead;
  return words.map((text, i) => {
    const d = (w[i] / total) * usable;
    const o = { text, start: t, end: t + d * 0.92 };
    t += d;
    return o;
  });
}

/**
 * Build the scene timeline.
 * story.scenes[i].narrationHi / narrationRoman, `aligned` = [{text,start,end}] in seconds.
 * Returns scenes with frame ranges, Roman subtitle words (frames) and speech segments for lip-sync.
 */
export function buildTimeline({ story, aligned, audioSeconds, fps, tailSeconds }) {
  const counts = story.scenes.map((s) => splitWords(s.narrationHi).length);
  const sum = counts.reduce((a, b) => a + b, 0);
  const A = aligned.length;
  if (!A) throw new Error("No aligned words available for timeline");
  if (A !== sum) console.warn(`[timing] aligned ${A} words vs script ${sum}; scaling proportionally`);

  // first aligned-word index for each scene
  const firstIdx = [];
  let cum = 0;
  for (let i = 0; i < counts.length; i++) {
    firstIdx.push(Math.min(A - 1, Math.round((cum * A) / sum)));
    cum += counts[i];
  }
  firstIdx.push(A);

  const endSec = Math.max(audioSeconds, aligned[A - 1].end) + tailSeconds;
  const totalFrames = Math.ceil(endSec * fps);
  const startF = story.scenes.map((_, i) => (i === 0 ? 0 : Math.round(aligned[firstIdx[i]].start * fps) - 3)); // cut slightly early for punchier pacing
  for (let i = 1; i < startF.length; i++) startF[i] = Math.max(startF[i], startF[i - 1] + Math.round(fps * 0.8));
  startF.push(totalFrames);

  const interp = (ws, x) => {
    if (x >= ws.length) return ws[ws.length - 1].end;
    const i = Math.floor(x), f = x - i;
    return ws[i].start + f * (ws[i].end - ws[i].start);
  };

  const scenes = [];
  const allWords = [];
  story.scenes.forEach((sc, i) => {
    const ws = aligned.slice(firstIdx[i], Math.max(firstIdx[i] + 1, firstIdx[i + 1]));
    const roman = sc.narrationRoman.split(/\s+/).filter(Boolean);
    const R = roman.length, n = ws.length;
    const words = roman.map((text, j) => {
      const s = interp(ws, (j / R) * n), e = interp(ws, ((j + 1) / R) * n);
      return { text, startFrame: Math.round(s * fps), endFrame: Math.max(Math.round(s * fps) + 2, Math.round(e * fps)) };
    });
    // keep subtitles from overlapping/flickering: each word ends when the next starts
    for (let j = 0; j < words.length - 1; j++) words[j].endFrame = Math.min(words[j].endFrame, words[j + 1].startFrame);
    const speech = ws.map((w) => [Math.round(w.start * fps), Math.round(w.end * fps)]);
    scenes.push({
      ...sc,
      narrationHi: stripTags(sc.narrationHi).trim(),
      startFrame: startF[i],
      durationFrames: startF[i + 1] - startF[i],
      speech,
    });
    allWords.push(...words);
  });
  return { scenes, words: allWords, totalFrames };
}
