const snapshot = "assets/news/publisher-news.json";
const current = "https://raw.githubusercontent.com/OTAKU-ACE-coder/soccer-live/news-feed/" + snapshot;

const sources = {
  ESPN: ["espn.com", "espn.co.uk", "espn.in"],
  "Sky Sports": ["skysports.com"],
};
function publisherUrl(value, hosts) {
  try {
    const url = new URL(value);
    return url.protocol === "https:" && !url.username && !url.password &&
      hosts.some(host => url.hostname === host || url.hostname.endsWith("." + host)) ? url.href : "";
  } catch { return ""; }
}
export function originalStoryUrl(story) {
  const hosts = Object.hasOwn(sources, story.publisher) ? sources[story.publisher] : [];
  return publisherUrl(story.sourceUrl, hosts);
}
async function readFeed(url) {
  const response = await fetch(url, { cache: "no-store", signal: AbortSignal.timeout(12000) });
  if (!response.ok) throw new Error("Publisher feed unavailable");
  const data = await response.json();
  const updated = Date.parse(data.updatedAt);
  if (!Number.isFinite(updated) || !Array.isArray(data.articles)) throw new Error("Invalid publisher feed");
  const stories = data.articles.slice(0, 100).filter(item => item && typeof item.id === "string" &&
    item.id.startsWith("wire-") && typeof item.title === "string" && item.title.trim() &&
    Number.isFinite(Date.parse(item.published)) && originalStoryUrl(item)).map(item => ({
      id: item.id, title: item.title, published: item.published, category: item.publisher, publisher: item.publisher,
      sourceUrl: originalStoryUrl(item), summary: typeof item.summary === "string" ? item.summary : "",
      image: publisherUrl(item.image, ["espncdn.com", "365dm.com", "skysports.com"]), paragraphs: [], teams: [],
    }));
  if (!stories.length) throw new Error("Empty publisher feed");
  const sourceTimes = Object.fromEntries(Object.keys(sources).map(name => [name, Date.parse(data.sourceTimes?.[name])]));
  return { updated, stories, sourceTimes };
}

export function watchPublisherNews(onUpdate) {
  let lastSeen = 0;
  let checking = false;
  function apply(feed) {
    if (feed.updated <= lastSeen) return;
    lastSeen = feed.updated;
    onUpdate(feed);
  }
  async function refresh() {
    if (checking || document.hidden) return;
    checking = true;
    try { apply(await readFeed(current)); }
    catch { /* Continue displaying the most recent successful copy. */ }
    finally { checking = false; }
  }
  void readFeed(snapshot).then(apply).catch(() => {});
  void refresh();
  setInterval(refresh, 180000);
  document.addEventListener("visibilitychange", refresh);
  window.addEventListener("online", refresh);
}
