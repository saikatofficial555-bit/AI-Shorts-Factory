// Story schema, enums, validation and normalisation shared by the pipeline.
export const BACKGROUNDS = ["office", "home", "street", "school", "night_city", "lab", "forest", "mystery_room", "market", "space", "cafe", "bedroom"];
export const ACTIONS = ["talk","walk","run","sit","point","hold","type","pay","read","react","jump","think"];
export const SHOTS = ["wide","medium","close","insert","two_shot"];
export const EMOTIONS = ["neutral", "happy", "laugh", "shock", "sad", "angry", "thinking", "smug", "scared", "excited"];
export const CAMERAS = ["zoom_in", "zoom_out", "pan_left", "pan_right", "shake", "tilt", "none"];
export const TRANSITIONS = ["slide", "wipe", "zoom", "fade", "spin"];
export const POPUPS = ["bulb", "money", "brain", "question", "exclamation", "heart", "clock", "phone", "rocket", "key", "atom", "magnifier", "laugh", "chart", "none"];
export const SFX = ["pop", "whoosh", "ding", "boing", "sting", "buzz", "cash", "tada", "thud", "drumroll", "none"];
export const MOODS = ["funny", "upbeat", "mystery", "dramatic", "calm"];
export const HAIR = ["short", "long", "bun", "curly", "cap", "bald", "side"];
export const ACCESSORIES = ["none", "glasses", "moustache", "beard", "tie", "headband"];
export const CATEGORIES = ["comedy", "business secrets", "psychology", "science", "mystery", "relatable daily life"];

const T = { STRING: "STRING", OBJECT: "OBJECT", ARRAY: "ARRAY", INTEGER: "INTEGER" };
const en = (values) => ({ type: T.STRING, enum: values });

export const storySchema = {
  type: T.OBJECT,
  properties: {
    topic: { type: T.STRING, description: "short English topic label (3-8 words) used for duplicate detection" },
    category: en(CATEGORIES),
    title: { type: T.STRING, description: "catchy Hindi/Hinglish title, max 70 chars, no hashtags" },
    title_roman: { type: T.STRING, description: "same title in Roman Hinglish" },
    hook_roman: { type: T.STRING, description: "first spoken line in Roman Hinglish" },
    description: { type: T.STRING, description: "2-3 line description in Hinglish with a call to action" },
    hashtags: { type: T.ARRAY, items: { type: T.STRING }, description: "6-10 hashtags WITHOUT the # sign" },
    music_mood: en(MOODS),
    characters: {
      type: T.ARRAY,
      items: {
        type: T.OBJECT,
        properties: {
          id: { type: T.STRING },
          name: { type: T.STRING },
          skin: { type: T.STRING, description: "hex colour like #E0AC69" },
          hair_color: { type: T.STRING, description: "hex colour" },
          shirt_color: { type: T.STRING, description: "hex colour" },
          hair_style: en(HAIR),
          accessory: en(ACCESSORIES),
        },
        required: ["id", "name", "skin", "hair_color", "shirt_color", "hair_style", "accessory"],
      },
    },
    scenes: {
      type: T.ARRAY,
      items: {
        type: T.OBJECT,
        properties: {
          narration_hi: { type: T.STRING, description: "Devanagari narration for this scene. May contain ElevenLabs v3 audio tags in [square brackets] like [laughs], [whispers], [excited], [gasps], [sighs]" },
          narration_roman: { type: T.STRING, description: "Same narration in Roman Hinglish, SAME number of space-separated words as narration_hi (excluding audio tags), no audio tags" },
          speaker: { type: T.STRING, description: "character id who is speaking, or 'narrator'" },
          character: { type: T.STRING, description: "main on-screen character id" },
          second_character: { type: T.STRING, description: "optional second on-screen character id, else empty string" },
          emotion: en(EMOTIONS),
          second_emotion: en(EMOTIONS),
          background: en(BACKGROUNDS),
          action: en(ACTIONS),
          second_action: en(ACTIONS),
          shot: en(SHOTS),
          setting_detail: {type: T.STRING, description: "short Roman Hindi location sign or specific object label, max 24 characters"},
          camera: en(CAMERAS),
          transition: en(TRANSITIONS),
          popup: en(POPUPS),
          popup_label: { type: T.STRING, description: "1-3 word Roman Hinglish label shown with the popup, or empty" },
          sfx: en(SFX),
        },
        required: ["narration_hi", "narration_roman", "speaker", "character", "emotion", "background", "camera", "transition", "popup", "sfx", "action", "shot", "setting_detail"],
      },
    },
  },
  required: ["topic", "category", "title", "title_roman", "hook_roman", "description", "hashtags", "music_mood", "characters", "scenes"],
};

const TAG_RE = /\[[^\]]*\]/g;
export const stripTags = (s) => String(s || "").replace(TAG_RE, " ");
export const splitWords = (s) => stripTags(s).split(/\s+/).filter(Boolean);
const pick = (v, list, d) => (list.includes(v) ? v : d);
const hex = (v, d) => (/^#[0-9a-fA-F]{6}$/.test(v || "") ? v : d);

/** Validate + normalise. Throws Error with a precise message (fed back to Gemini on retry). */
export function validateStory(raw, cfg) {
  const problems = [];
  const s = JSON.parse(JSON.stringify(raw));
  if (!Array.isArray(s.scenes) || s.scenes.length < 8 || s.scenes.length > 16) problems.push(`need 8-16 scenes, got ${s.scenes?.length ?? 0}`);
  if (!Array.isArray(s.characters) || s.characters.length < 1 || s.characters.length > 3) problems.push("need 1-3 characters");
  if (problems.length) throw new Error(problems.join("; "));

  const ids = new Set();
  s.characters = s.characters.map((c, i) => {
    let id = String(c.id || `c${i + 1}`).replace(/\W+/g, "_");
    while (ids.has(id)) id += "_";
    ids.add(id);
    return {
      id,
      name: c.name || id,
      skin: hex(c.skin, "#E0AC69"),
      hairColor: hex(c.hair_color, "#2b1b12"),
      shirtColor: hex(c.shirt_color, "#3b82f6"),
      hairStyle: pick(c.hair_style, HAIR, "short"),
      accessory: pick(c.accessory, ACCESSORIES, "none"),
    };
  });
  const first = s.characters[0].id;
  const idMap = Object.fromEntries(raw.characters.map((c, i) => [c.id, s.characters[i].id]));
  const cid = (v, d) => idMap[v] || (ids.has(v) ? v : d);

  let totalWords = 0;
  s.scenes = s.scenes.map((sc, i) => {
    const hi = splitWords(sc.narration_hi);
    const ro = splitWords(sc.narration_roman);
    if (!hi.length) problems.push(`scene ${i + 1}: empty narration_hi`);
    if (!ro.length) problems.push(`scene ${i + 1}: empty narration_roman`);
    if (hi.length && ro.length && Math.abs(hi.length - ro.length) > Math.max(1, Math.round(hi.length * 0.15)))
      problems.push(`scene ${i + 1}: narration_hi has ${hi.length} words but narration_roman has ${ro.length}; they must match word-for-word`);
    totalWords += hi.length;
    const main = cid(sc.character, first);
    const second = sc.second_character ? cid(sc.second_character, "") : "";
    return {
      narrationHi: String(sc.narration_hi).trim(),
      narrationRoman: ro.join(" "),
      speaker: sc.speaker === "narrator" ? "narrator" : cid(sc.speaker, main),
      character: main,
      secondCharacter: second && second !== main ? second : "",
      emotion: pick(sc.emotion, EMOTIONS, "neutral"),
      secondEmotion: pick(sc.second_emotion, EMOTIONS, "neutral"),
      background: pick(sc.background, BACKGROUNDS, "street"),
      action: pick(sc.action, ACTIONS, sc.speaker === "narrator" ? "react" : "talk"),
      secondAction: pick(sc.second_action, ACTIONS, "react"),
      shot: pick(sc.shot, SHOTS, ["wide","medium","close","insert"][i%4]),
      settingDetail: String(sc.setting_detail || "").slice(0,24),
      camera: pick(sc.camera, CAMERAS, "zoom_in"),
      transition: pick(sc.transition, TRANSITIONS, "slide"),
      popup: pick(sc.popup, POPUPS, "none"),
      popupLabel: String(sc.popup_label || "").slice(0, 24),
      sfx: pick(sc.sfx, SFX, "none"),
    };
  });
  const [lo, hi] = cfg ? [Math.round(cfg.channel.targetSecondsMin * 2.2), Math.round(cfg.channel.targetSecondsMax * 2.9)] : [90, 175];
  if (totalWords < lo || totalWords > hi) problems.push(`total narration is ${totalWords} Hindi words; target ${lo}-${hi} (about 40-60 seconds)`);
  if (new Set(s.scenes.map((x) => x.background)).size < 4) problems.push("use at least 4 different backgrounds");
  if (problems.length) throw new Error(problems.join("; "));

  const tags = (s.hashtags || []).map((h) => String(h).replace(/[#\s]+/g, "")).filter(Boolean).slice(0, 12);
  return {
    topic: String(s.topic).slice(0, 80),
    category: pick(s.category, CATEGORIES, "comedy"),
    title: String(s.title).slice(0, 90),
    title_roman: String(s.title_roman || s.title).slice(0, 90),
    hook_roman: String(s.hook_roman || s.scenes[0].narrationRoman).slice(0, 160),
    description: String(s.description || "").slice(0, 900),
    hashtags: tags,
    musicMood: pick(s.music_mood, MOODS, "upbeat"),
    characters: s.characters,
    scenes: s.scenes,
    totalWords,
  };
}
