import fs from "node:fs";
import { http, retry, HttpError, isTransient, log, sleep, requireEnv } from "./util.mjs";

export async function getAccessToken() {
  requireEnv(["YT_CLIENT_ID", "YT_CLIENT_SECRET", "YT_REFRESH_TOKEN"]);
  const res = await http("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      client_id: process.env.YT_CLIENT_ID,
      client_secret: process.env.YT_CLIENT_SECRET,
      refresh_token: process.env.YT_REFRESH_TOKEN,
      grant_type: "refresh_token",
    }),
  }, { timeoutMs: 30000 });
  return (await res.json()).access_token;
}

export async function uploadToYouTube({ file, meta, cfg }) {
  const yt = cfg.publish.youtube;
  const token = await retry(() => getAccessToken(), { tries: 3, label: "youtube-token", shouldRetry: isTransient });
  const size = fs.statSync(file).size;
  const body = {
    snippet: {
      title: meta.youtubeTitle,
      description: meta.youtubeDescription,
      tags: meta.youtubeTags,
      categoryId: yt.categoryId,
      defaultLanguage: "hi",
      defaultAudioLanguage: "hi",
    },
    status: {
      privacyStatus: yt.privacyStatus,
      selfDeclaredMadeForKids: !!yt.madeForKids,
      containsSyntheticMedia: !!yt.disclosedSyntheticMedia,
    },
  };

  return retry(async () => {
    const init = await http("https://www.googleapis.com/upload/youtube/v3/videos?uploadType=resumable&part=snippet,status", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json; charset=UTF-8",
        "X-Upload-Content-Length": String(size),
        "X-Upload-Content-Type": "video/mp4",
      },
      body: JSON.stringify(body),
    }, { timeoutMs: 60000 });
    const sessionUrl = init.headers.get("location");
    if (!sessionUrl) throw new Error("YouTube did not return a resumable upload URL");

    const put = await http(sessionUrl, {
      method: "PUT",
      headers: { "Content-Type": "video/mp4" },
      body: fs.readFileSync(file),
    }, { timeoutMs: 600000 });
    const j = await put.json();
    log.info(`YouTube upload complete: id=${j.id} privacy=${j.status?.privacyStatus}`);
    const result = { id: j.id, url: `https://youtube.com/shorts/${j.id}`, privacy: j.status?.privacyStatus, processing: "unknown" };
    result.processing = await pollProcessing(token, j.id);
    return result;
  }, { tries: 3, baseMs: 8000, label: "youtube-upload", shouldRetry: (e) => isTransient(e) && !(e instanceof HttpError && e.status === 403) });
}

async function pollProcessing(token, id) {
  // needs youtube.readonly scope (granted by scripts/auth-youtube.mjs); failure is non-fatal
  for (let i = 0; i < 12; i++) {
    try {
      const r = await http(`https://www.googleapis.com/youtube/v3/videos?part=status,processingDetails&id=${id}`, { headers: { Authorization: `Bearer ${token}` } }, { timeoutMs: 30000 });
      const it = (await r.json()).items?.[0];
      const st = it?.status?.uploadStatus;
      if (st === "processed") return "processed";
      if (st === "rejected" || st === "failed") return `${st}: ${it.status.rejectionReason || it.status.failureReason || ""}`;
    } catch (e) {
      log.warn(`could not check YouTube processing status: ${e.message.slice(0, 160)}`);
      return "unchecked";
    }
    await sleep(process.env.FACTORY_FAST ? 5 : 15000);
  }
  return "still-processing";
}
