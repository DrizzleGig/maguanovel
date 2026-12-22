'use strict';

(() => {
  // Keep the full download list available, including on tablets in desktop mode.
  const hero = document.querySelector('.hero');
  const primary = hero.querySelector('.cta a');
  const notes = hero.querySelector('.release-links a:nth-child(2)');
  const info = document.getElementById('file-info');
  const guide = hero.querySelector('.trial-links a:last-child');
  const android = /Android/i.test(navigator.userAgent);
  const mac = /Macintosh/i.test(navigator.userAgent) && navigator.maxTouchPoints < 2;
  const ios = /iPhone|iPad|iPod/i.test(navigator.userAgent) ||
    (/Macintosh/i.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
  if (android || mac) {
    const trial = hero.querySelector(android ? 'a[href$=".apk"]' : '.trial-links a[href="#mac"]');
    const original = primary.href;
    primary.href = trial.href;
    primary.lastChild.textContent = android ? '下载安卓测试版' : '选择 Mac 测试版';
    info.textContent = android ? '安卓 8.0+ · 9.8 MB · 测试签名' : 'M 系列与 Intel 桌面版 · 未公证';
    notes.href = android ? '#android-install' : '#mac-install';
    notes.textContent = '安装指南';
    trial.href = original;
    trial.lastChild.textContent = 'Windows 测试版';
    trial.removeAttribute('aria-label');
    guide.textContent = '全部版本';
    guide.href = '#download';
  } else if (ios) {
    const windows = primary.cloneNode(true);
    windows.removeAttribute('class');
    windows.removeAttribute('aria-describedby');
    windows.lastChild.textContent = 'Windows 测试版';
    guide.parentElement.prepend(windows);
    primary.href = 'try/';
    primary.textContent = '打开网页试写';
    info.textContent = '可添加到主屏幕 · AI 回复需自备密钥';
    notes.textContent = '其他设备';
    notes.href = '#download';
  }

  const help = document.getElementById('iphone-usage');
  const expandHelp = () => { if (location.hash === '#iphone-usage') help.open = true; };
  window.addEventListener('hashchange', expandHelp);
  expandHelp();
  const paths = document.querySelectorAll('[data-path]');
  for (const button of paths) {
    button.addEventListener('click', () => {
      for (const path of paths) {
        path.setAttribute('aria-pressed', String(button === path));
        for (const id of path.getAttribute('aria-controls').split(' ')) {
          document.getElementById(id).hidden = button !== path;
        }
      }
    });
  }

  const viewer = document.getElementById('viewer');
  if (typeof viewer.showModal === 'function') {
    for (const link of document.querySelectorAll('.screens a')) {
      link.addEventListener('click', event => {
        if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        const image = viewer.querySelector('img');
        image.src = link.href;
        image.alt = link.querySelector('img').alt;
        document.getElementById('viewer-title').textContent = link.nextElementSibling.textContent;
        viewer.showModal();
      });
    }
    viewer.querySelector('button').onclick = () => viewer.close();
    viewer.addEventListener('click', event => {
      if (event.target === viewer) viewer.close();
    });
  }

  const form = document.getElementById('feedback-form');
  const fields = form.querySelector('fieldset');
  const submit = form.querySelector('[type=submit]');
  const submitLabel = submit.querySelector('span');
  const save = document.getElementById('save-message');
  const message = form.elements.message;
  const device = form.elements.device;
  const status = document.getElementById('receipt');
  const again = document.getElementById('again');
  const selected = new URLSearchParams(location.search).get('device');
  const endpoint = 'https://formsubmit.co/ajax/83ce2ab8c53f59b015d96d7a3850a1eb';
  const example = message.placeholder;
  let receipt = '';
  if (Array.from(device.options).some(opt => opt.value === selected)) device.value = selected;
  submit.disabled = false;

  function report(text, error = false) {
    status.toggleAttribute('data-error', error);
    status.textContent = text;
    submitLabel.textContent = error ? '重新提交' : '提交反馈';
    save.hidden = !error;
    save.textContent = '复制留言';
  }

  save.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(message.value);
      save.textContent = '已复制，记得粘贴到备忘录';
    } catch {
      message.focus();
      message.select();
      save.textContent = '已选中文字，请手动复制';
    }
  });

  form.addEventListener('input', () => {
    receipt = '';
    message.setCustomValidity('');
    report('');
    message.placeholder = form.elements.kind.value === '遇到问题' ? example :
      '比如，希望换手机时，能把书架和聊天记录一起带走。';
  });

  again.addEventListener('click', () => {
    fields.hidden = false;
    again.hidden = true;
    report('');
    message.focus();
  });

  form.elements.email.addEventListener('invalid', () => {
    form.querySelector('.contact').open = true;
  });

  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (fields.disabled || fields.hidden || form.elements._honey.value) return;
    const text = message.value.trim();
    if (!text || /(?:sk-|ghp_|github_pat_)[a-z\d_-]{16,}/i.test(text)) {
      message.setCustomValidity(text ? '留言里好像有密钥，请删除后再提交。' : '写一句你遇到的问题，或想要的新功能吧。');
      message.reportValidity();
      return;
    }
    if (!receipt) {
      receipt = 'MG-' + Array.from(crypto.getRandomValues(new Uint8Array(5)),
        n => n.toString(16).padStart(2, '0')).join('').toUpperCase();
    }
    const kind = form.elements.kind.value;
    const payload = new FormData();
    payload.set('_captcha', 'false');
    payload.set('_subject', 'Magua 官网反馈 · ' + kind + ' · ' + receipt);
    payload.set('类型', kind);
    payload.set('设备', device.value ? device.selectedOptions[0].textContent : '未选择');
    payload.set('编号', receipt);
    payload.set('message', text);
    if (form.elements.email.value.trim()) payload.set('email', form.elements.email.value.trim());
    payload.set('_honey', '');
    fields.disabled = true;
    report('正在发送，请稍候…');
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 135000);
    const pending = setTimeout(() => report('正在投递，可能需要一两分钟。请保留本页，不用重复提交。'), 6500);
    try {
      const response = await fetch(endpoint, {
        method: 'POST', body: payload, headers: {Accept:'application/json'},
        signal: controller.signal, credentials: 'omit', referrerPolicy: 'strict-origin', keepalive: true
      });
      const result = await response.json();
      if (!response.ok || String(result.success) !== 'true') throw new Error('Unconfirmed');
      const savedDevice = device.value;
      form.reset();
      form.querySelector('.contact').open = false;
      device.value = savedDevice;
      message.placeholder = example;
      fields.hidden = true;
      again.hidden = false;
      report('谢谢你，留言已提交！\n编号 ' + receipt);
      receipt = '';
      if (form.getBoundingClientRect().bottom > 0 && form.getBoundingClientRect().top < innerHeight) {
        status.focus();
      }
    } catch {
      report('还没确认是否送达。可以先复制留言保存，稍后点「重新提交」。\n编号 ' + receipt, true);
    } finally {
      clearTimeout(timer);
      clearTimeout(pending);
      fields.disabled = false;
    }
  });
})();
