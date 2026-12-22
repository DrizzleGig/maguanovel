'use strict';

// Count public release installers, including prereleases. Never count link clicks.
(() => {
  const key = 'magua.site.downloads.v1';
  const platforms = {exe:'windows', dmg:'mac', apk:'android'};
  const validCount = n => Number.isSafeInteger(n) && n >= 0;
  const format = new Intl.NumberFormat('zh-CN');
  const timestamp = new Intl.DateTimeFormat('zh-CN', {dateStyle:'medium', timeStyle:'short'});
  const maxAge = 15 * 60 * 1000;

  function render({windows, mac, android, time}, stale) {
    const total = windows + mac + android;
    const counts = {windows, mac, android, total};
    for (const el of document.querySelectorAll('[data-count]')) {
      el.textContent = format.format(counts[el.dataset.count]);
    }
    document.querySelector('[data-asof]').textContent = stale ? '（上次统计）' : '';
    document.querySelector('[data-update]').textContent =
      (stale ? '暂时无法更新，统计截至 ' : '统计截至 ') + timestamp.format(time);
  }

  async function load() {
    let saved;
    try {
      const data = JSON.parse(localStorage.getItem(key));
      if (data && [data.windows, data.mac, data.android, data.time].every(validCount)
          && data.time <= Date.now()) saved = data;
    } catch { /* Storage may be disabled. */ }
    if (saved && Date.now() - saved.time < maxAge) return render(saved, false);
    if (saved) render(saved, true);

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 8000);
    try {
      const counts = {windows:0, mac:0, android:0};
      const seen = new Set();
      for (let page = 1; ; page++) {
        const response = await fetch('https://api.github.com/repos/DrizzleGig/magua-desktop/releases?per_page=100&page=' + page,
          {signal:controller.signal, credentials:'omit', referrerPolicy:'no-referrer'});
        if (!response.ok) throw Error('Release statistics unavailable');
        const releases = await response.json();
        if (!Array.isArray(releases)) throw Error('Invalid release list');
        for (const release of releases) {
          if (release.draft) continue;
          for (const asset of release.assets) {
            const ext = /^magua.*\.(exe|apk|dmg)$/i.exec(asset.name)?.[1].toLowerCase();
            if (!ext || asset.state !== 'uploaded' || seen.has(asset.id)) continue;
            if (!validCount(asset.download_count)) throw Error('Invalid download count');
            seen.add(asset.id);
            counts[platforms[ext]] += asset.download_count;
          }
        }
        if (releases.length < 100) break;
      }
      if (!seen.size) throw Error('No published installers');
      const snapshot = {...counts, time:Date.now()};
      render(snapshot, false);
      try { localStorage.setItem(key, JSON.stringify(snapshot)); } catch { /* Optional cache. */ }
    } catch {
      // Keep the dated HTML snapshot if the API and local cache are unavailable.
      if (!saved) document.querySelector('[data-update]').prepend('暂时无法更新，');
    } finally {
      clearTimeout(timeout);
    }
  }
  load();
})();
