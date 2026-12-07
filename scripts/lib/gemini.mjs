import { http, retry, HttpError, log, sleep } from "./util.mjs";
import { storySchema, validateStory, BACKGROUNDS, EMOTIONS, CAMERAS, POPUPS, SFX } from "./story.mjs";

const BASE = "https://generativelanguage.googleapis.com/v1beta";

async function generate(model, body) {
  const res = await http(`${BASE}/models/${model}:generateContent`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-goog-api-key": process.env.GEMINI_API_KEY },
    body: JSON.stringify(body),
  });
  const j = await res.json();
  const cand = j.candidates?.[0];
  const text = cand?.content?.parts?.map((p) => p.text || "").join("") || "";
  if (!text) throw new Error(`Gemini returned no text (finishReason=${cand?.finishReason || j.promptFeedback?.blockReason || "unknown"})`);
  return text;
}

/** Try each configured model in order; free-tier quotas are per model, so falling through helps. */
async function generateWithFallback(models, body) {
  let last;
  for (const m of models) {
    try {
      return await retry(() => generate(m, body), {
        tries: 3,
        baseMs: 5000,
        label: `gemini:${m}`,
        shouldRetry: (e) => !(e instanceof HttpError) || e.status >= 500 || e.status === 429,
      }).then((t) => ({ text: t, model: m }));
    } catch (e) {
      last = e;
      log.warn(`Gemini model ${m} failed: ${e.message.slice(0, 200)}`);
    }
  }
  throw last;
}

function buildPrompt({ trends, recentTitles, category, cfg, feedback }) {
  const trendList = trends.map((t, i) => `${i + 1}. [${t.source}] ${t.title}${t.hint ? ` (${t.hint})` : ""}`).join("\n");
  return `You are the head writer of a viral Hindi YouTube Shorts / Instagram Reels channel called "${cfg.channel.name}".

TASK: Write ONE completely original, entertaining short story that takes 40-60 seconds to narrate (about 115-150 Hindi words), split into 12-16 animated cartoon scenes.

TODAY'S PUBLIC TREND SIGNALS (inspiration only - pick a theme/angle loosely connected to ONE of them, or ignore them if none fit):
${trendList}

REQUIRED CATEGORY FOR THIS VIDEO: ${category}
(The channel mixes comedy, business secrets, psychology, science, mystery and relatable daily life.)

STORY RULES
- Fictional, invented characters only (e.g. Raju, Mehta ji, Pinky). NEVER use real people, real brands as villains, politics, religion, caste, violence, adult content or medical/financial advice. Real facts (science/psychology/business concepts) must be accurate and simple.
- Scene 1 = a POWERFUL HOOK (a shocking claim or question) in under 15 words. Build suspense, include at least two funny dialogue lines (spoken by characters, in simple everyday Hindi), and finish with an UNEXPECTED but satisfying ending/twist, then a one-line takeaway + follow call-to-action in the final scene.
- Language: natural spoken Hindi in Devanagari for narration_hi (mix common English words in Devanagari, like "मीटिंग", "कंपनी"). narration_roman is the SAME sentence in Roman Hinglish with EXACTLY the same number of space-separated words (word i of roman = word i of Devanagari). Do not merge or split words differently.
- narration_hi may contain ElevenLabs v3 audio tags in square brackets, e.g. [excited], [whispers], [laughs], [gasps], [sighs]. Use them sparingly (4-8 total) for cinematic expression. Never put tags in narration_roman.
- Each scene's narration: 5-13 words. Avoid very long sentences. Use punctuation (। , ? !) for natural pauses.
- Visuals: vary background across at least 5 different values; vary camera, transition, emotion. Use a popup (object that pops on screen) in about half of the scenes, and a sfx in most scenes. speaker = the character who is talking in that scene (their mouth will lip-sync), or "narrator".
- Every scene must specify action, second_action, shot and setting_detail. Actions: talk, walk, run, sit, point, hold, type, pay, read, react, jump, think. Shots: wide, medium, close, insert, two_shot. Use action that depicts the actual narrated event, not generic talking. Use insert for a relevant popup object, wide for movement, two_shot for dialogue. Use at least 5 action types. First shot should be a striking close or insert. Keep location continuity when appropriate.
- 1-3 characters with distinct looks (hex colours).
- title: catchy, curiosity-driven, max 70 characters. description: 2-3 short lines + CTA. hashtags: 6-10 relevant ones without '#', include Shorts-friendly ones.

AVOID repeating these recent videos (pick a clearly different idea):
${recentTitles.length ? recentTitles.map((t) => `- ${t}`).join("\n") : "- (none yet)"}

ALLOWED VALUES
background: ${BACKGROUNDS.join(", ")}
emotion: ${EMOTIONS.join(", ")}
camera: ${CAMERAS.join(", ")}
popup: ${POPUPS.join(", ")}
sfx: ${SFX.join(", ")}
${feedback ? `\nYOUR PREVIOUS ATTEMPT WAS REJECTED: ${feedback}\nFix exactly this and return the full corrected JSON.` : ""}
Return ONLY the JSON object that matches the schema.`;
}

export async function generateStory({ trends, history, category, cfg, checkDuplicate, feedbackSeed = "" }) {
  const recent = history.items.slice(-40).map((i) => i.title_roman || i.title);
  let feedback = feedbackSeed;
  for (let attempt = 1; attempt <= cfg.gemini.maxStoryAttempts; attempt++) {
    log.info(`Gemini story attempt ${attempt}/${cfg.gemini.maxStoryAttempts} (category: ${category})`);
    const body = {
      contents: [{ role: "user", parts: [{ text: buildPrompt({ trends, recentTitles: recent, category, cfg, feedback }) }] }],
      generationConfig: {
        temperature: cfg.gemini.temperature,
        responseMimeType: "application/json",
        responseSchema: storySchema,
        maxOutputTokens: 16384,
      },
    };
    let text, model;
    try {
      ({ text, model } = await generateWithFallback(cfg.gemini.models, body));
    } catch (e) {
      // schema rejected by this API version? retry without schema, JSON mode only
      if (e instanceof HttpError && e.status === 400) {
        log.warn("Gemini rejected the response schema; retrying in plain JSON mode");
        delete body.generationConfig.responseSchema;
        ({ text, model } = await generateWithFallback(cfg.gemini.models, body));
      } else throw e;
    }
    try {
      const parsed = JSON.parse(text.replace(/^```json\s*|```\s*$/g, "").trim());
      const story = validateStory(parsed, cfg);
      if (story.scenes.length < 12) throw new Error("Need 12-16 story shots");
      const dup = checkDuplicate(history, story, cfg.history.similarityThreshold);
      if (dup.duplicate) throw new Error(`too similar to an earlier video ("${dup.with.title_roman || dup.with.title}", similarity ${dup.score.toFixed(2)}). Choose a totally different idea`);
      story.model = model;
      return story;
    } catch (e) {
      feedback = e.message;
      log.warn(`Story rejected: ${e.message}`);
      await sleep(3000);
    }
  }
  throw new Error(`Could not obtain a valid, non-duplicate story after ${cfg.gemini.maxStoryAttempts} attempts. Last problem: ${feedback}`);
}
