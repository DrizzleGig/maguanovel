'use strict';

const page = document.documentElement;
try {
  const theme = localStorage.getItem('magua.site.theme');
  page.toggleAttribute('data-night', theme === 'night' || (!theme && matchMedia('(prefers-color-scheme: dark)').matches));
} catch { /* Text and download links remain usable with storage disabled. */ }

function manualCopy(value) {
  const box = document.createElement('dialog');
  box.setAttribute('aria-label', '手动复制');
  const label = document.createElement('label');
  label.textContent = '浏览器未能自动复制，请手动复制以下文字。';
  const field = document.createElement('textarea');
  field.readOnly = true;
  field.value = value;
  label.append(field);
  const close = document.createElement('button');
  close.className = 'copy-reply';
  close.textContent = '关闭';
  close.onclick = () => box.close();
  box.onclose = () => box.remove();
  box.append(label, close);
  document.body.append(box);
  box.showModal();
  field.focus();
  field.select();
}

const notice = document.querySelector('.notice');
let timer;
for (const button of document.querySelectorAll('[data-copy]')) {
  button.hidden = false;
  button.addEventListener('click', async () => {
    const invite = button.dataset.copy === 'invite';
    const value = document.getElementById(button.dataset.copy + '-template').content.textContent.trim();
    clearTimeout(timer);
    notice.textContent = '';
    try {
      await navigator.clipboard.writeText(value);
      notice.textContent = invite ? '已复制邀请，可粘贴到聊天里' : '已复制反馈格式';
      timer = setTimeout(() => { notice.textContent = ''; }, 2800);
    } catch {
      manualCopy(value);
    }
  });
}
