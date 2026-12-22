import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {includeReleases, totals} from '../apps/official/downloads.js';

const file = (id, count, ext = 'exe') => ({
  id, download_count:count, name:'Magua.' + ext, state:'uploaded'
});
const history = () => ({windows:{}, mac:{}, android:{}});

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
  assert.deepEqual(totals(data), {total:17, windows:8, mac:4, android:5});
  assert.throws(() => includeReleases(data, [{assets:[file(1, -1)]}]));
});

test('both static counters include retired releases and agree with platform totals', () => {
  const html = readFileSync(new URL('../apps/official/index.html', import.meta.url), 'utf8');
  const data = JSON.parse(html.match(/id="download-history">([^<]+)/)[1]);
  assert.ok(data.windows[915441252] >= 7 && data.windows[916280615] >= 6);
  const counters = [...html.matchAll(/data-count="(\w+)">([\d,]+)/g)];
  assert.deepEqual(counters.map(m => m[1]).sort(), ['android','mac','total','total','windows']);
  for (const [, key, value] of counters) assert.equal(value, totals(data)[key].toLocaleString('zh-CN'));
});
