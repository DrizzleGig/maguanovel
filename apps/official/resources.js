'use strict';

const theme = document.getElementById('theme');
function setTheme(night) {
  document.documentElement.toggleAttribute('data-night', night);
  theme.title = night ? '切换至浅色外观' : '切换至深色外观';
  theme.setAttribute('aria-label', theme.title);
}
try { setTheme(localStorage.getItem('magua.site.theme') === 'night'); } catch { setTheme(false); }
theme.hidden = false;
theme.onclick = () => {
  const night = !document.documentElement.hasAttribute('data-night');
  setTheme(night);
  try { localStorage.setItem('magua.site.theme', night ? 'night' : 'day'); } catch {}
};

// All device sections remain visible without JavaScript. Links work with Back and Forward.
const devices = [...document.querySelectorAll('[data-platform]')];
if (devices.length) {
  const agent = navigator.userAgent;
  const apple = /Macintosh/.test(agent);
  const initial = /Android/.test(agent) ? 'android'
    : /iPhone|iPod|iPad/.test(agent) || (apple && navigator.maxTouchPoints > 1) ? 'iphone'
    : apple ? 'mac' : 'windows';
  function selectDevice() {
    const verify = location.hash === '#verify';
    if (verify) document.getElementById('verify').open = true;
    const active = devices.find(item => item.hash === location.hash)
      || devices.find(item => item.hash === '#' + (verify ? 'windows' : initial));
    for (const link of devices) {
      document.getElementById(link.hash.slice(1)).hidden = link !== active;
      if (link === active) link.setAttribute('aria-current', 'true');
      else link.removeAttribute('aria-current');
    }
  }
  for (const link of devices) {
    link.addEventListener('click', event => {
      if (event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
      event.preventDefault();
      if (location.hash !== link.hash) history.pushState(null, '', link.hash);
      selectDevice();
    });
  }
  window.addEventListener('hashchange', selectDevice);
  selectDevice();
}

const filters = document.querySelector('[data-filters]');
if (filters) {
  const releases = [...document.querySelectorAll('[data-devices]')];
  filters.hidden = false;
  function filterHistory() {
    const buttons = [...filters.querySelectorAll('button')];
    const selected = buttons.find(button => button.value === location.hash.slice(1)) || buttons[0];
    for (const button of buttons) button.setAttribute('aria-pressed', String(button === selected));
    for (const row of releases) {
      row.hidden = selected !== buttons[0] && !row.dataset.devices.split(' ').includes(selected.value);
    }
  }
  filters.addEventListener('click', event => {
    const target = event.target.closest('button');
    if (target) location.hash = target.value;
  });
  window.addEventListener('hashchange', filterHistory);
  filterHistory();
}

const copy = document.getElementById('copy-opening');
if (copy) {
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
}
