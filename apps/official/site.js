'use strict';

const $ = selector => document.querySelector(selector);
const all = selector => [...document.querySelectorAll(selector)];
const icon = id => '<svg aria-hidden="true"><use href="#' + id + '"/></svg>';
const links = $('#links');
const toggle = $('#toggle');
const modal = $('#modal');
const scene = $('#scene');
const theme = $('#theme');
const closeButton = $('#closeModal');

function setMenu(open) {
  links.toggleAttribute('data-open', open);
  toggle.setAttribute('aria-expanded', String(open));
  toggle.setAttribute('aria-label', open ? '收起导航' : '展开导航');
  toggle.innerHTML = icon(open ? 'close' : 'menu');
}
toggle.onclick = () => setMenu(!links.hasAttribute('data-open'));
document.addEventListener('click', event => {
  if (!event.composedPath().includes(toggle) && links.hasAttribute('data-open')) setMenu(false);
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && links.hasAttribute('data-open')) {
    setMenu(false);
    toggle.focus();
  }
});
document.addEventListener('focusin', event => {
  if (!event.target.closest('.header')) setMenu(false);
});
const navItems = all('#links a');
function highlightNav() {
  const bottom = window.scrollY + innerHeight >= document.documentElement.scrollHeight - 2;
  const active = bottom ? navItems.at(-1) :
    navItems.filter(link => $(link.hash).getBoundingClientRect().top <= 110).at(-1) || navItems[0];
  navItems.forEach(link => link === active
    ? link.setAttribute('aria-current', 'location') : link.removeAttribute('aria-current'));
}
window.addEventListener('scroll', highlightNav, {passive:true});
window.addEventListener('resize', highlightNav);
highlightNav();
function setNight(night) {
  document.documentElement.toggleAttribute('data-night', night);
  theme.innerHTML = icon(night ? 'sun' : 'moon');
  theme.title = night ? '切换至浅色外观' : '切换至深色外观';
  theme.setAttribute('aria-label', theme.title);
}
try { setNight(localStorage.getItem('magua.site.theme') === 'night'); } catch { setNight(false); }
theme.onclick = () => {
  const night = !document.documentElement.hasAttribute('data-night');
  setNight(night);
  try { localStorage.setItem('magua.site.theme', night ? 'night' : 'day'); } catch {}
};
all('summary').forEach(el => el.insertAdjacentHTML('beforeend', icon('more')));

const clipboardText = all('.recipe li').map((item, index) => (index + 1) + '. ' + item.textContent).join('\n');
let copyTimer;
$('#copy').onclick = async function () {
  const fallback = $('#fallback');
  clearTimeout(copyTimer);
  try {
    await navigator.clipboard.writeText(clipboardText);
    fallback.hidden = true;
    this.textContent = '已复制';
    copyTimer = setTimeout(() => { this.textContent = '复制指令'; }, 2400);
  } catch {
    fallback.value = clipboardText;
    fallback.hidden = false;
    fallback.select();
    this.textContent = '请手动复制';
  }
};

closeButton.onclick = () => modal.close();
modal.addEventListener('click', event => {
  const rect = modal.getBoundingClientRect();
  if (event.target === modal && (event.clientX < rect.left || event.clientX > rect.right ||
      event.clientY < rect.top || event.clientY > rect.bottom)) modal.close();
});

// Only authored templates go through innerHTML. User edits use value and textContent.
function show(title, body) {
  $('#modalTitle').textContent = title;
  scene.innerHTML = body;
  if (!modal.open) modal.showModal();
  modal.scrollTop = 0;
  closeButton.focus({preventScroll:true});
}
function action(label, handler, className = 'btn') {
  const button = document.createElement('button');
  button.className = className;
  button.textContent = label;
  button.onclick = handler;
  return button;
}
function controls(...buttons) {
  const row = document.createElement('div');
  row.className = 'controls';
  row.append(...buttons);
  scene.append(row);
}
function statusPanel() {
  show('桌面版进度', `
    <div class="preview-label"><img src="assets/app.webp" alt="">Magua 麻瓜 · 桌面端</div>
    <h3>正在开发，暂未开放下载</h3>
    <p>目前可以在这里体验麻瓜如何与你商量剧情。桌面安装包和系统要求会在开放下载时一同公布。</p>
    <div class="status">
      <div><strong>网页可体验</strong><span>尝试不同的剧情走向，调整候选稿，采纳或撤销。所有回答均为预写示例。</span></div>
      <div><strong>桌面开发中</strong><span>本机书库、对话创作、改稿对照和版本恢复。</span></div>
      <div><strong>后续计划</strong><span>根据你的修改学习写法、读者试读、插件与 Skill 分享。</span></div>
    </div>`);
  controls(action('体验创作演示', start));
}
all('[data-release]').forEach(el => el.onclick = statusPanel);

const original = '十年没见。师父把剑换到了左手。';
const source = '第三章里，师父教他练剑。右手执剑是比试，换了左手，便会在第三招露出一道空门，等他自己看破。';
const paths = [
  {
    label:'让徒弟拆穿他',
    reason:'让徒弟在第三招之前收剑。他认出了师父的好意，也当面拒绝了。',
    variants:[
      '第三招没到，我就把剑收了。\n\n“您教下一位吧。”',
      '我恨他这只左手。十年前只要一看见它，我就以为，自己总有一天能赢。\n\n“您教下一位吧。”'
    ]
  },
  {
    label:'让麻瓜来选',
    reason:'我选让徒弟也换左手。师父想教他，他偏要反过来指点师父。',
    variants:[
      '我也换了左手。\n\n第三招，两把剑都停了。\n\n“师父，”我说，“您先请。”',
      '我也换了左手。我等了十年，就想看看他发现自己也得从头学起时，会是什么脸色。\n\n“师父，您先请。”'
    ]
  }
];
const edits = paths.map(path => path.variants.slice());
let accepted = null;
let style = 0;
const examples = [
  ['你留下了“又撕了一回”。下一场我也把没说出口的心思，写在手上。','师父把剑换到了左手。我把手往袖子里一缩，拇指和食指又捻了两下。'],
  ['你愿意让他承认自己舍不得。十年后重逢，我也让他把心里那句实话说给读者听。','师父把剑换到了左手。我竟然松了口气。幸好他还想教我，哪怕只教我最后一招。']
];
function prefer(index) {
  style = index;
  all('[data-taste]').forEach((button,i) => button.setAttribute('aria-pressed',String(index===i)));
  $('#reading').textContent = examples[index][0];
  $('#echo').textContent = examples[index][1];
}
all('[data-taste]').forEach((button,i) => button.onclick = () => prefer(i));
prefer(style);
$('#applyTaste').onclick = () => candidate(1);
function start() {
  if (accepted) return manuscript();
  show('长篇小说 · 剧情推演', `
    <p class="note">预写演示 · 不调用模型，你的修改只保留到页面刷新。</p>
    <h3>师徒重逢，别让他们和好。</h3>
    <blockquote>${original}</blockquote>
    <details id="earlier"><summary>查前文 · 第三章的左手 ${icon('more')}</summary><p>${source}</p></details>
    <p>师父还想指点他。徒弟接不接这一招？</p>
    <div class="options"></div>`);
  paths.forEach((path,i) => $('.options').append(action(path.label, () => candidate(i), 'subtle')));
}
function showSource() {
  show('前文 · 第三章', `
    <p class="byline">师父的左手</p>
    <blockquote>入了秋，师父才许我和他比剑。\n\n“记好了，右手是比试。”他把剑柄往左手一递，“换了这只手，是教你。”\n\n第三招，剑锋果然慢了半寸。我一头扎进去，正撞上他的膝盖。</blockquote>
    <p>重逢时再换左手，徒弟一眼就认出了这个动作。</p>
    <p class="note">官网演示片段 · 预写内容</p>`);
  controls(action('回到剧情推演', start));
}
function candidate(index) {
  const path = paths[index];
  show('长篇小说 · 试写', `
    <p class="note">预写演示 · 修改只保留到页面刷新。</p>
    <h3>${index ? '麻瓜的选择' : '你的选择'}</h3>
    <p>${path.reason}</p>
    <p class="byline">接在这句话后面</p>
    <blockquote>${original}</blockquote>
    <div class="options" aria-label="试写偏好"></div>
    <label for="draft">候选稿 · 可以直接改写</label>
    <textarea id="draft" rows="5" maxlength="1200" spellcheck="false"></textarea>`);
  const input = $('#draft');
  const accept = action('采纳这一稿', () => {
    accepted = {index, style, text:input.value, prior:accepted};
    manuscript();
  });
  input.value = edits[index][style];
  input.oninput = () => {
    edits[index][style] = input.value;
    accept.disabled = !input.value.trim();
  };
  input.oninput();
  ['用动作写','多写一点心声'].forEach((label,i) => {
    const change = action(label, () => {
      prefer(i);
      candidate(index);
      $('.options button[aria-pressed="true"]').focus();
    }, 'subtle');
    change.setAttribute('aria-pressed',String(i===style));
    $('.options').append(change);
  });
  controls(action('换个走向', () => candidate(1-index), 'text-link'), action('保留原稿', () => modal.close(), 'subtle'), accept);
}
function manuscript() {
  show('长篇小说 · 已采纳', `
    <p class="note">演示正文 · 新增段落已标出，刷新页面后清空。</p>
    <blockquote>${original}\n\n<strong id="added"></strong></blockquote>
    <p>这次你选了“${accepted.style ? '多写一点心声' : '用动作写'}”。同样的偏好放在下一场戏里，会有什么不同？</p>
    <div class="options" aria-label="下一场戏的写法"></div>
    <div class="outcome" aria-live="polite"></div>
    <p class="note">这里按你的选择切换预写片段。输入的文字仅留在本页，刷新后清空。</p>`);
  $('#added').textContent = accepted.text;
  const next = [
    '次日下山，我把门上的铜环擦了又擦。\n\n门里咳嗽了一声。\n\n我松开手，走了。',
    '次日下山，我又在他门前站了一会儿。我盼他叫住我，好让我有机会把昨晚想好的那些狠话，原原本本说给他听。'
  ];
  ['沿用我的偏好', '对比另一种写法'].forEach((label,i) => {
    const button = action(label, () => {
      all('.options button').forEach(el => el.setAttribute('aria-pressed',String(button === el)));
      $('.outcome').textContent = next[i ? 1-accepted.style : accepted.style];
    }, 'subtle');
    $('.options').append(button);
    if (!i) button.click();
    else button.setAttribute('aria-pressed','false');
  });
  controls(action('撤销采纳', () => {
    const {index, style:previousStyle, prior} = accepted;
    accepted = prior;
    prefer(previousStyle);
    candidate(index);
  }, 'subtle'), action('完成', () => modal.close()));
}
$('[data-start]').onclick = start;
$('[data-source]').onclick = showSource;
all('[data-choice]').forEach(button => button.onclick = () => candidate(Number(button.dataset.choice)));
function tryMode(i) {
  if (i === 0) return start();
  const demos = [
    null,
    {
      name:'同人小说 · 分支推演', title:'如果他当年没有拜师？',
      intro:'原作中，他跟师父学了七年剑，知道左手执剑的意思。改掉拜师这一件事，十年后的重逢也会变。',
      question:'他还认得这一招吗？',
      actions:[
        ['沿用原作','第三招还没到，他就收了剑。他太熟悉这只左手了，连师父会在哪儿停都记得。'],
        ['另开分支','他没有收剑。第三招，师父的袖子短了一截。\n\n这一支里，他从没见过那道故意露出的空门。']
      ]
    },
    {
      name:'角色对话 · 重逢', title:'你是徒弟，试着问他一句。',
      intro:'师父把剑往身后一藏。“门没锁。你站在外面做什么？”',
      question:'两种问法，听听师父会怎么答。',
      actions:[
        ['您一直在等我？','“等烧水。茶凉了三回了。”\n\n他移开身子，桌上摆着两只杯子。'],
        ['您的右手怎么了？','“还够拎你。”\n\n他把右手从袖子里抽出来，冲我招了招。食指和中指没动。']
      ]
    },
    {
      name:'创造模式 · 试跑称呼检查',title:'这两个称呼，有一个写错了吗？',
      intro:'试跑一条创作指令，找出同一人物前后不同的称呼。试着切换检查范围，看结果怎样变化。',
      question:'第一章　“师父，明天还练吗？”\n第八章　他把拜师帖撕成两半。\n第九章　“先生，请让路。”',
      actions:[
        ['只看第九章','只找到“先生”。单看这一章，无法判断他平时怎样称呼对方。'],
        ['对照三章', '第一章叫“师父”，第九章改叫“先生”。第八章撕了拜师帖，称呼变化可能是刻意疏远，建议保留。']
      ]
    }
  ];
  const demo = demos[i];
  show(demo.name, `
    <p class="note">预写演示 · 两种选择均可尝试</p>
    <h3>${demo.title}</h3><p>${demo.intro}</p>
    <blockquote>${demo.question}</blockquote>
    <div class="options"></div>
    <div class="outcome" aria-live="polite" hidden></div>`);
  demo.actions.forEach(([label, result]) => {
    const button = action(label, () => {
      all('.options button').forEach(el => el.setAttribute('aria-pressed', String(el === button)));
      $('.outcome').hidden = false;
      $('.outcome').textContent = result;
      $('.outcome').scrollIntoView({block:'nearest'});
    }, 'subtle');
    button.setAttribute('aria-pressed','false');
    $('.options').append(button);
  });
  controls(action('返回官网', () => modal.close(), 'text-link'), action('换一个模式', () => tryMode((i+1)%4)));
}
all('[data-mode]').forEach(el => el.onclick = () => tryMode(Number(el.dataset.mode)));
