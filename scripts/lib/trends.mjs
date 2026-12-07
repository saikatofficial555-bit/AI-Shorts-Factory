import { http, retry, isTransient, log } from "./util.mjs";

const UA = "ai-shorts-factory/1.0 (personal content research; contact: repo owner)";

const decode = (s) =>
  s.replace(/<!\[CDATA\[|\]\]>/g, "").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;/g, "'").trim();

/** Google Trends "Trending now" public RSS feed. */
async function googleTrends(geo) {
  const res = await retry(() => http(`https://trends.google.com/trending/rss?geo=${geo}`, { headers: { "User-Agent": UA } }, { timeoutMs: 20000 }), { tries: 2, label: "google-trends", shouldRetry: isTransient });
  const xml = await res.text();
  const out = [];
  for (const m of xml.matchAll(/<item>([\s\S]*?)<\/item>/g)) {
    const title = (m[1].match(/<title>([\s\S]*?)<\/title>/) || [])[1];
    const traffic = (m[1].match(/<ht:approx_traffic>([\s\S]*?)<\/ht:approx_traffic>/) || [])[1];
    if (title) out.push({ source: "google_trends", title: decode(title), hint: traffic ? `~${decode(traffic)} searches` : "" });
  }
  return out;
}

/** Most viewed Hindi Wikipedia articles (Wikimedia public REST API). */
async function hindiWikipedia() {
  const d = new Date(Date.now() - 2 * 86400000); // 2 days back: data is always complete
  const p = (n) => String(n).padStart(2, "0");
  const url = `https://wikimedia.org/api/rest_v1/metrics/pageviews/top/hi.wikipedia/all-access/${d.getUTCFullYear()}/${p(d.getUTCMonth() + 1)}/${p(d.getUTCDate())}`;
  const res = await retry(() => http(url, { headers: { "User-Agent": UA } }, { timeoutMs: 20000 }), { tries: 2, label: "wikipedia", shouldRetry: isTransient });
  const j = await res.json();
  const arts = j?.items?.[0]?.articles || [];
  return arts
    .filter((a) => !/^(मुखपृष्ठ|विशेष:|Special:|Main_Page|श्रेणी:|सहायता:|विकिपीडिया:)/.test(a.article))
    .slice(0, 15)
    .map((a) => ({ source: "hindi_wikipedia", title: decodeURIComponent(a.article).replace(/_/g, " "), hint: `${a.views} views` }));
}

/** Hacker News front page via the official Firebase API (business / science / tech ideas). */
async function hackerNews() {
  const ids = await (await http("https://hacker-news.firebaseio.com/v0/topstories.json", {}, { timeoutMs: 15000 })).json();
  const items = await Promise.all(
    ids.slice(0, 15).map((id) => http(`https://hacker-news.firebaseio.com/v0/item/${id}.json`, {}, { timeoutMs: 15000 }).then((r) => r.json()).catch(() => null))
  );
  return items.filter((i) => i?.title).map((i) => ({ source: "hacker_news", title: i.title, hint: `${i.score} points` }));
}

const EVERGREEN = [
  "Why the brain remembers embarrassing moments", "Why shops put milk at the back", "The 5 second rule of decisions",
  "Why we get sleepy in meetings", "A street vendor's pricing trick", "Why mondays feel longer", "The mystery of déjà vu",
  "Why Wi-Fi is slow only when guests come", "The psychology of free samples", "How a tiny habit made someone rich",
  "Why we forget why we entered a room", "The secret behind Rs 10 packets", "Why exam-time cleaning feels so urgent",
];

export async function fetchTrends(cfg) {
  const t = cfg.trends;
  const jobs = { google_trends: () => googleTrends(t.geo), hindi_wikipedia: hindiWikipedia, hacker_news: hackerNews };
  const all = [];
  for (const s of t.sources) {
    try {
      const items = await jobs[s]();
      log.info(`trends: ${s} -> ${items.length} items`);
      all.push(...items);
    } catch (e) {
      log.warn(`trends: ${s} unavailable (${e.message})`);
    }
  }
  if (!all.length) {
    log.warn("trends: all live sources failed, using evergreen topics");
    all.push(...EVERGREEN.map((title) => ({ source: "evergreen", title, hint: "" })));
  }
  // shuffle lightly so repeated runs see different slices
  all.sort(() => Math.random() - 0.5);
  return all.slice(0, t.maxItems);
}
