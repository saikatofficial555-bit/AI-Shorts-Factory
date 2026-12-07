import fs from "node:fs";
import { http, retry, HttpError, isTransient, log, sleep, requireEnv } from "./util.mjs";

/**
 * Instagram API with Instagram Login (graph.instagram.com) - Reels via resumable upload,
 * so the video does not need a public URL.
 */
export async function uploadToInstagram({ file, meta, cfg }) {
  requireEnv(["IG_USER_ID", "IG_ACCESS_TOKEN"]);
  const v = cfg.publish.instagram.apiVersion;
  const token = process.env.IG_ACCESS_TOKEN;
  const uid = process.env.IG_USER_ID;
  const graph = `https://graph.instagram.com/${v}`;
  const size = fs.statSync(file).size;

  return retry(async () => {
    // 1) create container
    const c = await http(`${graph}/${uid}/media`, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        media_type: "REELS",
        upload_type: "resumable",
        caption: meta.instagramCaption,
        share_to_feed: String(!!cfg.publish.instagram.shareToFeed),
        access_token: token,
      }),
    }, { timeoutMs: 60000 });
    const container = (await c.json()).id;
    if (!container) throw new Error("Instagram returned no container id");

    // 2) upload bytes
    const up = await http(`https://rupload.facebook.com/ig-api-upload/${v}/${container}`, {
      method: "POST",
      headers: { Authorization: `OAuth ${token}`, offset: "0", file_size: String(size) },
      body: fs.readFileSync(file),
    }, { timeoutMs: 600000 });
    const upj = await up.json().catch(() => ({}));
    if (upj.success === false) throw new Error(`Instagram upload failed: ${JSON.stringify(upj)}`);

    // 3) wait for processing
    let status = "IN_PROGRESS";
    for (let i = 0; i < 40 && status === "IN_PROGRESS"; i++) {
      await sleep(process.env.FACTORY_FAST ? 5 : 8000);
      const s = await http(`${graph}/${container}?fields=status_code,status&access_token=${encodeURIComponent(token)}`, {}, { timeoutMs: 30000 });
      const sj = await s.json();
      status = sj.status_code;
      log.info(`Instagram container status: ${status}${sj.status ? " - " + sj.status : ""}`);
      if (status === "ERROR" || status === "EXPIRED") throw Object.assign(new Error(`Instagram processing ${status}: ${sj.status || ""}`), { permanent: true });
    }
    if (status !== "FINISHED") throw new Error(`Instagram container never finished (last status ${status})`);

    // 4) publish
    const p = await http(`${graph}/${uid}/media_publish`, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ creation_id: container, access_token: token }),
    }, { timeoutMs: 60000 });
    const mediaId = (await p.json()).id;
    let permalink = "";
    try {
      const m = await http(`${graph}/${mediaId}?fields=permalink&access_token=${encodeURIComponent(token)}`, {}, { timeoutMs: 30000 });
      permalink = (await m.json()).permalink || "";
    } catch {}
    log.info(`Instagram Reel published: ${mediaId} ${permalink}`);
    return { id: mediaId, url: permalink };
  }, { tries: 3, baseMs: 10000, label: "instagram-upload", shouldRetry: (e) => !e.permanent && isTransient(e) && !(e instanceof HttpError && [400, 401, 403].includes(e.status)) });
}

export async function refreshIgToken() {
  requireEnv(["IG_ACCESS_TOKEN"]);
  const r = await http(`https://graph.instagram.com/refresh_access_token?grant_type=ig_refresh_token&access_token=${encodeURIComponent(process.env.IG_ACCESS_TOKEN)}`, {}, { timeoutMs: 30000 });
  return r.json();
}
