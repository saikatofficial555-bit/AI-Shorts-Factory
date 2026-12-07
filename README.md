# 🎬 AI Shorts Factory — Hindi stories for YouTube Shorts & Instagram Reels

Fully automated pipeline that runs on **GitHub Actions** twice a day (12:00 PM and 7:00 PM IST):

```
public trends ─► Gemini (story JSON) ─► ElevenLabs v3 (Hindi voice + word timings)
      ─► Remotion (2D SVG cartoon, lip-sync, Hinglish subtitles, music + SFX) ─► 1080×1920 MP4 @30fps
      ─► YouTube Data API (OAuth 2.0)  +  Instagram Reels (Meta official API)
```

**Safety first:** out of the box the factory only makes **previews** (a video you can download and watch).
Nothing is posted publicly until *you* flip the switches in step 7.

---

## 0. What is (and isn't) included

| Included | Notes |
|---|---|
| Trend research | Google Trends “trending now” RSS (India), Hindi-Wikipedia most-viewed, Hacker News front page. Falls back to evergreen ideas if all fail. Used as *inspiration only*. |
| Story writer | Gemini **free tier** (model list in `config/config.json`, auto-fallback between models). 8–12 scenes, hook → suspense → funny dialogue → twist → CTA. Devanagari narration + Roman Hinglish subtitles (word-for-word). |
| Voice | ElevenLabs **`eleven_v3`** with expressive audio tags (`[excited]`, `[whispers]`, `[laughs]`…) and character-level timestamps for subtitle sync. |
| Animation | Remotion + pure SVG: 2–3 characters with 10 emotions, blinking, idle motion, **lip-sync driven by word timings**, 12 animated backgrounds, 14 popping objects, 7 camera moves, 5 transitions. |
| Audio | **Original, royalty-free** music (5 moods) and 10 sound effects, synthesized in code — no downloads, no licences. |
| Subtitles | Word-by-word pop-in, active word highlighted, 3 words at a time. |
| Publishing | YouTube resumable upload (title, description, tags, “synthetic media” disclosure) and Instagram Reels resumable upload. |
| Reliability | Duplicate-topic detection, `data/history.json` memory, retries with backoff, model fallback, one automatic story regeneration if narration length is off, per-platform failure isolation, `data/upload-log.jsonl`, daily logs, **preview mode**, offline self-tests. |

**Be aware (honest limits):**

* **ElevenLabs credits.** One video ≈ 700–900 characters of Hindi. Two videos/day ≈ 50k credits/month. The free plan (~10k credits) covers roughly 12 videos/month; a paid plan is needed for 2/day. Check current pricing. To lower cost set `elevenlabs.modelId` to `eleven_flash_v2_5` in `config/config.json`.
* **YouTube “audit” rule.** Videos uploaded through the API by a *new, unaudited* Google Cloud project are forced to **private**. Until you pass Google's *YouTube API Services Audit* (search “YouTube API audit and quota extension form”), keep `privacyStatus: "private"` and publish manually from YouTube Studio, or use the audit. Auto-public posting only works after the audit.
* **Instagram** needs a **Professional (Business/Creator)** account. In *Development mode* the Meta app can post to your own account.
* **Platform policy.** YouTube and Instagram may demonetise or limit “mass-produced / repetitive” content. Review videos in preview mode, vary your characters/topics, and keep the AI disclosure that this project adds.
* I could not run a full Remotion render in the sandbox where this was built (no internet there). Offline tests, the pipeline logic, uploader flows (mocked) and the SVG artwork were verified; the first real render happens on your machine/GitHub — step 5 below walks you through it.

---

## 1. Get the code onto GitHub

1. Create a free GitHub account → **New repository** (name e.g. `ai-shorts-factory`). A **private** repo is safest (video artifacts stay private).
2. Unzip this package. Upload everything **including the hidden `.github` folder**:
   * easiest: install **GitHub Desktop**, “Add local repository”, commit, publish; or
   * web: *Add file → Upload files* (drag the unzipped folder contents; make sure `.github/workflows/content-factory.yml` is there).
3. In the repo: **Settings → Actions → General → Workflow permissions → “Read and write permissions” → Save.**

## 2. Get the API keys

### Gemini (free)
1. Open <https://aistudio.google.com/apikey> → *Create API key*. Copy it → `GEMINI_API_KEY`.
   (Free-tier prompts may be used by Google to improve products — don't put private data in prompts.)

### ElevenLabs
1. <https://elevenlabs.io> → sign up → *Profile → API Keys* → create key → `ELEVENLABS_API_KEY`.
2. *Voices*: pick a voice that sounds good in Hindi (try several with Eleven v3 selected). Copy its **Voice ID** → `ELEVENLABS_VOICE_ID`. (Voice-Library voices may need a paid plan for API use.)

### YouTube (OAuth 2.0)
1. <https://console.cloud.google.com> → create a project → **APIs & Services → Library → “YouTube Data API v3” → Enable**.
2. **OAuth consent screen**: User type *External*, fill app name/email, add scopes `youtube.upload` and `youtube.readonly`, add your Google account under *Test users*.
   **Then click “Publish app” (status “In production”).** Apps left in *Testing* get refresh tokens that **expire after 7 days**. (You will see an “unverified app” warning for yourself — that is fine for personal use.)
3. **Credentials → Create credentials → OAuth client ID → Application type: Desktop app.** Copy *Client ID* and *Client secret*.
4. On your computer (Node.js 20+ installed from <https://nodejs.org>):
   ```bash
   npm install
   cp .env.example .env        # Windows: copy .env.example .env
   # edit .env: fill YT_CLIENT_ID and YT_CLIENT_SECRET
   npm run auth:youtube
   ```
   Open the printed URL, choose the **channel** you want to post to, approve. The terminal prints the **refresh token** → `YT_REFRESH_TOKEN`.

### Instagram Reels (Meta official API)
1. Convert your Instagram account to **Professional (Creator/Business)**.
2. <https://developers.facebook.com> → *My Apps → Create app* (type **Business**) → add the **Instagram** product → **“API setup with Instagram login”**.
3. Add your Instagram account (Instagram Testers / roles) and accept the invite in Instagram (*Settings → Apps and websites*).
4. Generate a **long-lived access token** with permissions `instagram_business_basic` and `instagram_business_content_publish` → `IG_ACCESS_TOKEN`. The same screen shows your Instagram account **ID** → `IG_USER_ID`.
5. Tokens last **60 days**. Either refresh manually (`npm run refresh:instagram`, then update the secret) or enable the optional monthly workflow (add a `GH_PAT` secret, see comments in `.github/workflows/refresh-instagram-token.yml`).
   Meta changes menu labels often; if something differs, follow Meta's *Instagram Platform → Content Publishing* guide.

## 3. Store the keys in GitHub Secrets

Repo → **Settings → Secrets and variables → Actions → New repository secret.** Create (names must match exactly):

`GEMINI_API_KEY`, `ELEVENLABS_API_KEY`, `ELEVENLABS_VOICE_ID`, `YT_CLIENT_ID`, `YT_CLIENT_SECRET`, `YT_REFRESH_TOKEN`, `IG_USER_ID`, `IG_ACCESS_TOKEN`

(Only Gemini + ElevenLabs are needed for previews.) Never commit `.env`; it is git-ignored. Logs automatically redact secrets.

## 4. Test locally (optional but recommended, no keys needed)

```bash
npm install
npm run selftest              # offline logic tests (≈2 s)
npm run selftest -- --render  # full MOCK video with sample story + synthetic voice → ./out/*.mp4
npm run studio                # live Remotion editor to tweak the look
npm run doctor                # checks your real keys (never uploads)
```

## 5. First cloud run — PREVIEW

1. Repo → **Actions → Content Factory → Run workflow** → mode **preview**, tick **mock** for the very first run (tests rendering without spending API credits) → *Run*.
2. When it finishes (≈10–15 min), open the run → **Artifacts → video-and-logs-…** → download and watch the MP4.
3. Run again with **mock unticked**. This uses Gemini + ElevenLabs and produces a real story. Repeat 5–10 times, tune `config/config.json`, watch the quality.

## 6. What the schedule does

| Cron (UTC) | IST start | Uploads at |
|---|---|---|
| `0 6 * * *` | 11:30 | 12:00 PM |
| `0 13 * * *` | 18:30 | 7:00 PM |

The job renders first (8–15 min), then waits for the exact slot (`publish.slotsIst`). GitHub cron can start a few minutes late during busy times. While in preview mode the schedule still runs and just saves previews as artifacts.
Scheduled runs in repos with no activity for 60 days may be paused by GitHub — the bot's history commits count as activity, but check *Actions* occasionally.

## 7. Going live (only after previews look good)

Three independent safety switches must all agree:

1. **Repository variable** `PUBLISH_MODE` = `publish` (Settings → Secrets and variables → Actions → **Variables**).
2. **Repository variable** `PUBLISH_ENABLED` = `true` (or set `"publish.enabled": true` in `config/config.json`).
3. Per platform: `publish.youtube.enabled` / `publish.instagram.enabled` in `config/config.json` (both `true` by default).

Recommended ramp-up: first do one manual run (mode **publish**) with `"privacyStatus": "private"` and check it appears in YouTube Studio / Instagram; then switch to `"public"` (needs the YouTube audit, see §0). To stop everything instantly: delete the variable `PUBLISH_MODE` (or set it to `preview`).

## 8. Everyday operation

* **Where are my videos?** Each run's artifact (14 days) + links in the run *Summary*. Upload results: `data/upload-log.jsonl`. Memory of past stories: `data/history.json`.
* **Duplicate prevention:** every story is compared (word-overlap similarity) against past ones; Gemini also gets the last 40 titles to avoid. Tune `history.similarityThreshold`.
* **Change the mix / channel name / voice settings / length / FPS:** `config/config.json`.
* **Change the look:** characters (`src/components/Character.tsx`), backgrounds (`Backgrounds.tsx`), popups (`Popups.tsx`), subtitles (`Subtitles.tsx`). Preview with `npm run studio`.
* **Change music/SFX:** `scripts/lib/synth.mjs` (moods and sound recipes). Prefer your own royalty-free files? Drop them into the job's `public` folder and extend `prepareProps` in `scripts/lib/render.mjs`.
* **Speed:** after your first local `npm install`, commit the generated `package-lock.json`; the workflow then uses `npm ci` (faster, reproducible).

## 9. Troubleshooting

| Problem | Fix |
|---|---|
| `Missing required environment variable` | Secret name typo, or secret not created (step 3). |
| Gemini `429` | Free-tier rate/daily limit; the factory retries and falls back to the next model. Add models in `gemini.models`; `GEMINI_MODEL` env/secret can force one. |
| Gemini `404` for a model | Google retired/renamed it. Run `npm run doctor`, put a listed model first in `gemini.models`. |
| ElevenLabs `quota_exceeded` / `paid_plan_required` | Out of credits or voice not usable on your plan. Pick another voice or upgrade. |
| ElevenLabs timestamps refused | The factory falls back to plain TTS with *estimated* subtitle timing (less accurate). |
| Narration too long/short | Auto-regenerates once. Adjust `targetSeconds*` or `elevenlabs` settings. |
| YouTube `invalid_grant` | Refresh token expired (OAuth app left in *Testing*) or revoked → publish the OAuth app, rerun `npm run auth:youtube`. |
| YouTube video is private although config says public | Unaudited API project (see §0). |
| YouTube `quotaExceeded` | Default quota is 10,000 units/day; one upload = 1,600 units, so 2/day is safe. |
| Instagram `OAuthException` / expired token | Refresh token (§2) and update `IG_ACCESS_TOKEN`. |
| Instagram `ERROR` container status | Check the logged message; usually aspect ratio/duration (this project outputs 9:16, ≤ 90 s, H.264/AAC which Reels accept). |
| Render fails with Chrome library errors on your own Linux box | Install the apt packages listed in the workflow file. |
| Workflow can't push history | Step 1.3: enable *Read and write permissions*. |

## 10. Project map

```
.github/workflows/content-factory.yml     schedule + preview/publish run
.github/workflows/refresh-instagram-token.yml  optional monthly IG token refresh
config/config.json                         every setting (safe defaults)
scripts/run.mjs                            orchestrator (preview | publish | --mock | --no-render)
scripts/lib/{trends,gemini,story,elevenlabs,timing,synth,render,youtube,instagram,meta,history,config,util}.mjs
scripts/{auth-youtube,doctor,selftest,refresh-instagram-token}.mjs
src/                                       Remotion project (Root, Video, Scene, Character, Backgrounds, Popups, Subtitles)
data/history.json, data/upload-log.jsonl   memory + upload status (committed by the workflow)
```

Content note: stories are fictional, with invented characters; every upload includes an “AI-assisted original animated story” line and YouTube's synthetic-media flag.
