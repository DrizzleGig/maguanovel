// Run before retiring or replacing an installer. Commit index.html with the site update.
// Re-run after retirement to include late downloads while the release still exists as a draft.
import {execFileSync} from 'node:child_process';
import {readFileSync, writeFileSync} from 'node:fs';
import {includeReleases, npmDownloads, totals} from '../apps/official/downloads.js';

const file = new URL('../apps/official/index.html', import.meta.url);
const html = readFileSync(file, 'utf8');
const block = /(<script type="application\/json" id="download-history">)([^<]+)(<\/script>)/;
const history = JSON.parse(html.match(block)[2]);
const rows = execFileSync('gh', [
  'api', '--paginate', 'repos/DrizzleGig/magua-desktop/releases?per_page=100',
  '--jq', '.[] | {draft,assets:[.assets[]|{name,id,state,download_count}]}'
], {encoding:'utf8'});
const releases = rows.trim().split(/\r?\n/).map(line => JSON.parse(line));
if (!includeReleases(history, releases)) throw Error('No installers to snapshot');
try {
  const npm = await npmDownloads();
  if (npm && (!history.npm || history.npm.end <= npm.end)) history.npm = npm;
} catch { console.warn('npm statistics unavailable. Retaining the last published snapshot.'); }
const counts = totals(history, history.npm);
const [month, day, year] = new Intl.DateTimeFormat('en-US', {
  timeZone:'Asia/Shanghai', year:'numeric', month:'2-digit', day:'2-digit'
}).format(new Date()).split('/');
const updated = html
  .replace(block, (_, start, previous, end) => start + JSON.stringify(history) + end)
  .replace(/(data-count="(\w+)">)[\d,]+/g, (_, prefix, key) => prefix + counts[key].toLocaleString('zh-CN'))
  .replace(/(<small data-asof>)[^<]*/, (_, prefix) => prefix + '（' + month + '/' + day + '）')
  .replace(/(<small data-update role="status">)[^<]*/, (_, prefix) =>
    prefix + 'GitHub 截至 ' + year + ' 年 ' + Number(month) + ' 月 ' + Number(day) + ' 日');
const result = history.npm ? updated
  .replace(/(<b data-npm-count>)[^<]*/, (_, prefix) => prefix + history.npm.downloads.toLocaleString('zh-CN') + ' 次')
  .replace(/(<small data-npm-update role="status">)[^<]*/, (_, prefix) => prefix + 'npm 截至 ' + history.npm.end + '（UTC）')
  : updated;
if (result !== html) writeFileSync(file, result);
console.log(counts);
