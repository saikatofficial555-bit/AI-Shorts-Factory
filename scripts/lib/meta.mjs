// Titles, descriptions and hashtags for each platform.
const uniq = (a) => [...new Set(a)];

export function buildMeta(story) {
  const base = uniq(["Shorts", ...story.hashtags]).slice(0, 12);
  const hashLine = base.map((h) => `#${h}`).join(" ");
  const t0 = story.title.trim().slice(0, 90);
  const youtubeTitle = t0.length + 8 <= 100 ? `${t0} #Shorts` : t0;
  const youtubeDescription = `${story.description.trim()}\n\n${hashLine}\n\nAI-assisted original animated story. Characters and events are fictional.`.slice(0, 4900);
  const igTags = uniq(["Reels", "Explore", ...story.hashtags]).filter((h) => h !== "Shorts").slice(0, 20);
  const instagramCaption = `${story.title.trim()}\n\n${story.description.trim()}\n\n${igTags.map((h) => `#${h}`).join(" ")}\n\nAI-assisted original animated story. Characters and events are fictional.`.slice(0, 2150);
  return { youtubeTitle, youtubeDescription, youtubeTags: base.slice(0, 15), instagramCaption };
}
