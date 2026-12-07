import fs from "node:fs";
import path from "node:path";
import { DATA_DIR, ensureDir } from "./util.mjs";

const FILE = path.join(DATA_DIR, "history.json");

export function loadHistory() {
  ensureDir(DATA_DIR);
  if (!fs.existsSync(FILE)) return { items: [] };
  try {
    return JSON.parse(fs.readFileSync(FILE, "utf8"));
  } catch {
    fs.copyFileSync(FILE, FILE + ".corrupt-" + Date.now());
    return { items: [] };
  }
}

export function saveHistory(h, keepLast = 400) {
  h.items = h.items.slice(-keepLast);
  const tmp = FILE + ".tmp";
  fs.writeFileSync(tmp, JSON.stringify(h, null, 2));
  fs.renameSync(tmp, FILE);
}

const STOP = new Set(["ek", "ki", "ka", "ke", "ko", "se", "me", "mein", "hai", "tha", "thi", "aur", "ne", "par", "to", "the", "a", "of", "and", "in", "is", "ye", "yeh", "wo", "woh", "bhi", "jo", "kya", "ya", "hi", "ho"]);
export const tokens = (s) =>
  new Set(
    String(s || "")
      .toLowerCase()
      .split(/[^\p{L}\p{M}\p{N}]+/u)
      .filter((w) => w.length > 2 && !STOP.has(w))
  );

export function jaccard(a, b) {
  if (!a.size || !b.size) return 0;
  let inter = 0;
  for (const x of a) if (b.has(x)) inter++;
  return inter / (a.size + b.size - inter);
}

export const fingerprint = (story) => `${story.topic} ${story.title_roman}`;

/** Returns {duplicate:boolean, with?:item, score?:number} */
export function checkDuplicate(history, story, threshold = 0.55) {
  const t = tokens(fingerprint(story));
  let best = { score: 0 };
  for (const it of history.items) {
    const score = jaccard(t, tokens(it.fingerprint || `${it.topic} ${it.title}`));
    if (score > best.score) best = { score, with: it };
  }
  return { duplicate: best.score >= threshold, ...best };
}

export const recentTitles = (history, n = 40) => history.items.slice(-n).map((i) => i.title_roman || i.title);

export function recordItem(history, story, extra = {}) {
  const item = {
    id: extra.id,
    date: new Date().toISOString(),
    topic: story.topic,
    title: story.title,
    title_roman: story.title_roman,
    category: story.category,
    fingerprint: fingerprint(story),
    youtube: null,
    instagram: null,
    ...extra,
  };
  history.items.push(item);
  return item;
}
