import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {autoRefresh, githubDelay, includeReleases, npmDownloads, totals} from '../apps/official/downloads.js';

const file = (id, count, ext = 'exe') => ({
  id, download_count:count, name:'Magua.' + ext, state:'uploaded'
});
const history = () => ({windows:{}, mac:{}, android:{}, tools:{}});

test('retire, republish, and replace an installer without losing or double counting downloads', () => {
  const data = history();
  includeReleases(data, [{assets:[file(1, 7), file(2, 6)]}]);
  includeReleases(data, [{assets:[file(3, 4)]}]);
  assert.equal(totals(data).total, 17);
  includeReleases(data, [{assets:[file(2, 6), file(1, 8), file(1, 7)]}]);
  assert.equal(totals(data).total, 18);
  includeReleases(data, [{assets:[file(4, 5)]}]);
  assert.equal(totals(data).total, 23);
});

test('ignore private builds, partial uploads, archives, and checksums', () => {
  const data = history();
  includeReleases(data, [{assets:[file(1, 7)]}]);
  includeReleases(data, [
    {draft:true, assets:[file(1, 8), file(2, 10)]},
    {assets:[file(3, 20, 'zip'), file(4, 50, 'exe.sha256'), {...file(5, 60), state:'new'},
      file(6, 4, 'DMG'), file(7, 5, 'apk')]},
  ]);
  assert.deepEqual(totals(data), {total:17, github:17, tools:0, windows:8, mac:4, android:5});
  assert.throws(() => includeReleases(data, [{assets:[file(1, -1)]}]));
});

test('both static counters include retired releases and agree with platform totals', () => {
  const html = readFileSync(new URL('../apps/official/index.html', import.meta.url), 'utf8');
  const data = JSON.parse(html.match(/id="download-history">([^<]+)/)[1]);
  assert.ok(data.windows[915441252] >= 7 && data.windows[916280615] >= 6);
  const counters = [...html.matchAll(/data-count="(\w+)">([\d,]+)/g)];
  assert.deepEqual(counters.map(m => m[1]).sort(), ['android','github','mac','tools','total','total','windows']);
  for (const [, key, value] of counters) assert.equal(value, totals(data, data.npm)[key].toLocaleString('zh-CN'));
});

test('count a GitHub CLI archive once and add the independent npm package count', () => {
  const data = history();
  const cli = {...file(2, 3), name:'magua-desktop-2.0.0-alpha.6.tgz'};
  includeReleases(data, [{assets:[file(1, 5), cli, cli, file(3, 18, 'tgz')]}]);
  assert.equal(totals(data).github, 8);
  assert.equal(totals(data, {downloads:7}).total, 15);
  assert.equal(totals(data, {downloads:0}).total, 8);
});

const point = (start, end, downloads) => ({
  ok:true, status:200, json:async () => ({package:'magua-desktop', start, end, downloads})
});

test('a pending npm report cannot be mistaken for zero downloads', async () => {
  assert.equal(await npmDownloads(async () => ({status:404})), null);
  assert.equal(await npmDownloads(async () => point('2026-12-21','2026-12-21',2)), null);
  assert.deepEqual(await npmDownloads(async () => point('2026-12-22','2026-12-22',0)),
    {downloads:0, end:'2026-12-22'});
  await assert.rejects(npmDownloads(async () => ({status:503})));
});

test('npm year boundaries are inclusive, incomplete reports are rejected', async t => {
  t.mock.timers.enable({apis:['Date'], now:Date.parse('2028-03-12T00:00:00Z')});
  const replies = [
    point('2028-03-11','2028-03-11',1),
    point('2026-12-22','2026-12-31',10),
    point('2027-01-01','2027-12-31',365),
    point('2028-01-01','2028-03-11',70)
  ];
  assert.deepEqual(await npmDownloads(async () => replies.shift()), {downloads:445,end:'2028-03-11'});
  await assert.rejects(npmDownloads(async () => point('2027-01-01','2027-01-01',2)));
});

test('GitHub quota and retry responses slow down automatic checks', () => {
  const now = 1_800_000_000_000;
  const response = remaining => ({headers:new Headers({
    'x-ratelimit-remaining':String(remaining), 'x-ratelimit-reset':String(now/1000 + 3600)
  })});
  assert.equal(githubDelay(response(59), now), 75000);
  assert.equal(githubDelay(response(10), now), 360000);
  assert.equal(githubDelay(response(0), now), 3600000);
  assert.equal(githubDelay({headers:new Headers({'retry-after':'180'})}, now), 180000);
});

test('refresh on a visible page, pause when hidden, resume on return and reconnect', async t => {
  t.mock.timers.enable({apis:['Date','setTimeout'], now:Date.now()});
  globalThis.document = new EventTarget();
  globalThis.window = new EventTarget();
  t.after(() => { delete globalThis.document; delete globalThis.window; });
  const calls = [];
  autoRefresh(force => { calls.push(force); }, 75000);
  await Promise.resolve();
  t.mock.timers.tick(75000);
  await Promise.resolve();
  assert.deepEqual(calls, [true, false]);
  document.hidden = true;
  document.dispatchEvent(new Event('visibilitychange'));
  t.mock.timers.tick(240000);
  assert.equal(calls.length, 2);
  document.hidden = false;
  document.dispatchEvent(new Event('visibilitychange'));
  window.dispatchEvent(new Event('focus'));
  await Promise.resolve();
  assert.deepEqual(calls, [true, false, true]);
  window.dispatchEvent(new Event('online'));
  await Promise.resolve();
  assert.equal(calls.length, 4);
});
