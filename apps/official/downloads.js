const key = 'magua.site.downloads.v3';
const platforms = {exe:'windows', dmg:'mac', apk:'android'};
const validCount = n => Number.isSafeInteger(n) && n >= 0;

// An asset can vanish from the public API and return later with the same ID.
// A replacement installer has its own ID, even if the filename is reused.
function record(history, platform, id, count) {
  if (!Number.isSafeInteger(id) || id <= 0 || !validCount(count)) throw Error('Invalid installer record');
  const items = history[platform];
  items[id] = Math.max(items[id] ?? 0, count);
}

export function includeReleases(history, releases) {
  let found = 0;
  for (const release of releases) {
    for (const asset of release.assets) {
      const ext = /^magua.*\.(exe|apk|dmg)$/i.exec(asset.name)?.[1].toLowerCase();
      if (!ext || asset.state !== 'uploaded') continue;
      const platform = platforms[ext];
      // A maintainer snapshot may see drafts. Only refresh previously public assets.
      if (release.draft && !Object.hasOwn(history[platform], asset.id)) continue;
      record(history, platform, asset.id, asset.download_count);
      found++;
    }
  }
  return found;
}

export function totals(history) {
  const counts = {total:0};
  for (const platform of Object.values(platforms)) {
    counts[platform] = Object.values(history[platform]).reduce((a, b) => a + b, 0);
    counts.total += counts[platform];
  }
  return counts;
}

const format = new Intl.NumberFormat('zh-CN');
const timestamp = new Intl.DateTimeFormat('zh-CN', {dateStyle:'medium', timeStyle:'short'});
const maxAge = 15 * 60 * 1000;

function render(history, time, stale) {
  const counts = totals(history);
  for (const el of document.querySelectorAll('[data-count]')) {
    el.textContent = format.format(counts[el.dataset.count]);
  }
  document.querySelector('[data-asof]').textContent = stale ? '（上次统计）' : '';
  document.querySelector('[data-update]').textContent =
    (stale ? '暂时无法更新，统计截至 ' : '统计截至 ') + timestamp.format(time);
}

async function load() {
  const history = JSON.parse(document.getElementById('download-history').textContent);
  let savedTime;
  try {
    const saved = JSON.parse(localStorage.getItem(key));
    if (validCount(saved?.time) && saved.time <= Date.now()) {
      const merged = structuredClone(history);
      for (const platform of Object.values(platforms)) {
        for (const [id, count] of Object.entries(saved.history[platform])) {
          record(merged, platform, Number(id), count);
        }
      }
      Object.assign(history, merged);
      savedTime = saved.time;
    }
  } catch { /* Storage may be disabled or the cache malformed. */ }
  if (savedTime && Date.now() - savedTime < maxAge) return render(history, savedTime, false);
  if (savedTime) render(history, savedTime, true);

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 8000);
  try {
    let found = 0;
    for (let page = 1; ; page++) {
      const response = await fetch('https://api.github.com/repos/DrizzleGig/magua-desktop/releases?per_page=100&page=' + page,
        {signal:controller.signal, credentials:'omit', referrerPolicy:'no-referrer'});
      if (!response.ok) throw Error('Release statistics unavailable');
      const releases = await response.json();
      if (!Array.isArray(releases)) throw Error('Invalid release list');
      found += includeReleases(history, releases);
      if (releases.length < 100) break;
    }
    if (!found) throw Error('No published installers');
    const time = Date.now();
    render(history, time, false);
    try { localStorage.setItem(key, JSON.stringify({history, time})); } catch { /* Optional cache. */ }
  } catch {
    // Keep the dated HTML snapshot if the API and local cache are unavailable.
    if (!savedTime) document.querySelector('[data-update]').prepend('暂时无法更新，');
  } finally {
    clearTimeout(timeout);
  }
}

if (typeof document !== "undefined") load();
