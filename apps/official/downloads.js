const key = 'magua.site.downloads.v3';
const platforms = {exe:'windows', dmg:'mac', apk:'android', tgz:'tools'};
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
      const type = /^magua-desktop-\d+\.[\w.-]+\.tgz$/i.test(asset.name) ? 'tgz' : ext;
      if (!type || asset.state !== 'uploaded') continue;
      const platform = platforms[type];
      // A maintainer snapshot may see drafts. Only refresh previously public assets.
      if (release.draft && !Object.hasOwn(history[platform], asset.id)) continue;
      record(history, platform, asset.id, asset.download_count);
      found++;
    }
  }
  return found;
}

export function totals(history, npm = null) {
  const counts = {github:0};
  for (const platform of Object.values(platforms)) {
    counts[platform] = Object.values(history[platform]).reduce((a, b) => a + b, 0);
    counts.github += counts[platform];
  }
  counts.total = counts.github + (npm?.downloads ?? 0);
  return counts;
}

const format = new Intl.NumberFormat('zh-CN');
const timestamp = new Intl.DateTimeFormat('zh-CN', {dateStyle:'medium', timeStyle:'short'});
const refreshInterval = 75_000;
const npmInterval = 5 * 60_000;

function renderCounts(history, npm) {
  const counts = totals(history, npm);
  for (const el of document.querySelectorAll('[data-count]')) {
    el.textContent = format.format(counts[el.dataset.count]);
  }
  if (npm) document.querySelector('[data-npm-count]').textContent = format.format(npm.downloads) + ' 次';
}

function renderDate(time, stale) {
  document.querySelector('[data-asof]').textContent = stale ? '（上次统计）' : '';
  document.querySelector('[data-update]').textContent =
    (stale ? 'GitHub 暂时无法更新，上次查询 ' : 'GitHub 上次查询 ') + timestamp.format(time);
}

// Public GitHub requests share a per-IP quota. Space out polls when the budget shrinks.
export function githubDelay(response, now = Date.now()) {
  const reset = Number(response.headers.get('x-ratelimit-reset')) * 1000;
  const remaining = Number(response.headers.get('x-ratelimit-remaining'));
  const retry = Number(response.headers.get('retry-after')) * 1000;
  const budget = reset > now ? Math.ceil((reset - now) / Math.max(remaining, 1)) : 0;
  return Math.max(refreshInterval, budget, retry || 0);
}

async function loadGitHub(history, show, force) {
  let savedTime;
  try {
    const saved = JSON.parse(localStorage.getItem(key));
    if (validCount(saved?.time) && saved.time <= Date.now()) {
      const merged = structuredClone(history);
      for (const platform of Object.values(platforms)) {
        for (const [id, count] of Object.entries(saved.history[platform] ?? {})) {
          record(merged, platform, Number(id), count);
        }
      }
      Object.assign(history, merged);
      savedTime = saved.time;
    }
  } catch { /* Storage may be disabled or the cache malformed. */ }
  if (savedTime) {
    show(history, savedTime, false);
    // Reuse a fresh result from another tab instead of polling twice.
    if (!force && Date.now() - savedTime < 60_000) return refreshInterval;
  }
  let delay = refreshInterval;

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 8000);
  try {
    let found = 0;
    for (let page = 1; ; page++) {
      const response = await fetch('https://api.github.com/repos/DrizzleGig/magua-desktop/releases?per_page=100&page=' + page,
        {signal:controller.signal, credentials:'omit', referrerPolicy:'no-referrer'});
      delay = Math.max(delay, githubDelay(response));
      if (!response.ok) throw Error('Release statistics unavailable');
      const releases = await response.json();
      if (!Array.isArray(releases)) throw Error('Invalid release list');
      found += includeReleases(history, releases);
      if (releases.length < 100) break;
    }
    if (!found) throw Error('No published installers');
    const time = Date.now();
    show(history, time, false);
    try { localStorage.setItem(key, JSON.stringify({history, time})); } catch { /* Optional cache. */ }
  } catch {
    // Keep the dated HTML snapshot if the API and local cache are unavailable.
    if (savedTime) renderDate(savedTime, true);
    else {
      const status = document.querySelector('[data-update]');
      if (!status.textContent.startsWith('暂时无法更新')) status.prepend('暂时无法更新，');
    }
  } finally {
    clearTimeout(timeout);
  }
  return delay;
}

// npm's inclusive point queries are limited to 18 months. Split by UTC year.
const firstDay = '2026-12-22';
const npmKey = 'magua.site.npm.v1';
const validDay = day => typeof day === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(day)
  && day >= firstDay && day <= new Date().toISOString().slice(0, 10);

export async function npmDownloads(request = fetch) {
  const signal = AbortSignal.timeout(10000);
  async function point(period) {
    const response = await request('https://api.npmjs.org/downloads/point/' + period + '/magua-desktop',
      {signal, credentials:'omit', referrerPolicy:'no-referrer'});
    if (response.status === 404 && period === 'last-day') return null;
    if (!response.ok) throw Error('npm statistics unavailable');
    const data = await response.json();
    if (data.package !== 'magua-desktop' || !validCount(data.downloads)) throw Error('Invalid npm count');
    return data;
  }
  const last = await point('last-day');
  if (!last || last.end < firstDay) return null;
  if (!validDay(last.end) || last.start !== last.end) throw Error('Invalid npm date');
  let downloads = 0;
  for (let year = Number(firstDay.slice(0, 4)); year <= Number(last.end.slice(0, 4)); year++) {
    const start = firstDay.startsWith(String(year)) ? firstDay : year + '-01-01';
    const end = last.end.startsWith(String(year)) ? last.end : year + '-12-31';
    const data = start === last.end ? last : await point(start + ':' + end);
    if (data.start !== start || data.end !== end) throw Error('Incomplete npm period');
    downloads += data.downloads;
  }
  return {downloads, end:last.end};
}

async function loadNpm(snapshot, show, force) {
  let cached = snapshot;
  try {
    const saved = JSON.parse(localStorage.getItem(npmKey));
    if (validDay(saved?.end) && validCount(saved.downloads) && validCount(saved.time)
        && saved.time <= Date.now() && (!cached || cached.end <= saved.end)) cached = saved;
  } catch { /* Optional cache. */ }
  if (cached) show(cached);
  if (!force && cached?.time && Date.now() - cached.time < npmInterval) return;
  try {
    const data = await npmDownloads();
    if (!data || (cached && data.end < cached.end)) return;
    show(data);
    try { localStorage.setItem(npmKey, JSON.stringify({...data, time:Date.now()})); } catch { /* Optional cache. */ }
  } catch {
    if (!cached) document.querySelector('[data-npm-update]').textContent =
      'npm 数据暂不可用，暂只计入 GitHub 下载。';
  }
}

// The two sources run independently. A hidden tab has no timers or polling work.
export function autoRefresh(refresh, interval) {
  let timer, busy = false, lastStart = 0, blockedUntil = 0;
  async function run(event) {
    clearTimeout(timer);
    if (document.hidden || busy) return;
    const now = Date.now();
    if (now < blockedUntil) {
      timer = setTimeout(run, blockedUntil - now);
      return;
    }
    if (event && event.type !== 'online' && now - lastStart < 10_000) {
      timer = setTimeout(run, interval - (now - lastStart));
      return;
    }
    busy = true;
    lastStart = now;
    try {
      const delay = await refresh(Boolean(event));
      if (delay > interval) blockedUntil = Date.now() + delay;
    } finally {
      busy = false;
      if (!document.hidden) timer = setTimeout(run, Math.max(interval, blockedUntil - Date.now()));
    }
  }
  document.addEventListener('visibilitychange', run);
  window.addEventListener('online', run);
  window.addEventListener('focus', run);
  window.addEventListener('pageshow', event => { if (event.persisted) run(event); });
  run({type:'initial'});
}

if (typeof document !== 'undefined') {
  const {npm:snapshot = null, ...history} = JSON.parse(document.getElementById('download-history').textContent);
  let github = history;
  let npm = snapshot;
  // Each source can fail or finish first. Never display a partially fetched page set.
  autoRefresh(force => loadGitHub(structuredClone(github), (next, time, stale) => {
    github = structuredClone(next);
    renderCounts(github, npm);
    renderDate(time, stale);
  }, force), refreshInterval);
  autoRefresh(force => loadNpm(npm, data => {
    npm = data;
    renderCounts(github, npm);
    document.querySelector('[data-npm-update]').textContent = 'npm 截至 ' + data.end + '（UTC）';
  }, force), npmInterval);
}
