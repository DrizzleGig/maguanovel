'use strict';

(() => {
  const filters = document.querySelector('.log-filters');
  const buttons = [...filters.querySelectorAll('button')];
  const more = document.getElementById('more-releases');
  const releases = [...document.querySelectorAll('#release-list details')];
  const limit = 3;

  function showReleases(platform, expanded = false) {
    const matches = releases.filter(row => platform === 'all' || row.dataset.devices.split(' ').includes(platform));
    const visible = expanded ? matches : matches.slice(0, limit);
    for (const row of releases) {
      row.hidden = !visible.includes(row);
      if (row.hidden) row.open = false;
    }
    for (const button of buttons) button.setAttribute('aria-pressed', String(button.value === platform));
    more.hidden = matches.length <= limit;
    more.setAttribute('aria-expanded', String(expanded));
    more.textContent = expanded ? '收起历史版本' : '查看全部 ' + matches.length + ' 条更新';
  }
  filters.hidden = false;
  for (const button of buttons) button.onclick = () => showReleases(button.value);
  more.onclick = () => {
    const expanded = more.getAttribute('aria-expanded') === 'true';
    showReleases(filters.querySelector('[aria-pressed="true"]').value, !expanded);
    if (expanded) document.getElementById('changelog').scrollIntoView();
  };

  // Shared bookmarks from the former four pages can include a platform or a specific guide.
  function followBookmark() {
    const platform = buttons.find(button => location.hash === '#changelog-' + button.value);
    if (platform) {
      showReleases(platform.value);
      document.getElementById('changelog').scrollIntoView();
    }
    const detail = document.getElementById(location.hash.slice(1));
    if (detail?.matches('.edition details')) detail.open = true;
  }
  showReleases('all');
  followBookmark();
  window.addEventListener('hashchange', followBookmark);

  const copy = document.getElementById('copy-opening');
  copy.hidden = false;
  copy.onclick = async () => {
    const passage = document.getElementById('opening');
    const status = document.getElementById('copy-status');
    try {
      await navigator.clipboard.writeText(passage.textContent);
      status.textContent = '已复制，可以粘贴到正文。';
    } catch {
      window.getSelection().selectAllChildren(passage);
      status.textContent = '已选中，请手动复制。';
    }
  };
})();
