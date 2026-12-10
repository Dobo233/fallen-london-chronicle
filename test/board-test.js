// 日志本：线索板 / 按进程 / 多选 —— 全部用自编的测试数据
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs'), os = require('os');
const T0 = Date.UTC(2026, 0, 5, 20, 0), M = 60 * 1000;
let n = 0;
const st = (id, name, desc, bids) => ({ id, name, description: desc, image: 'img' + id, branches: bids.map(b => ({ id: b, name: 'Option ' + b, description: 'Do ' + b + '.', challenges: [], requirements: [] })) });
const rec = (t, s, bid, oname) => ({ id: 'r' + (++n), t: T0 + t * M, v: 1, kind: 'choice', char: 'Tester', area: 'The Fifth City', storylet: s, branch: s.branches.find(b => b.id === bid), outcome: { id: 9000 + n, name: oname, description: oname + ' happened.', image: 'out' }, messages: [] });
// 枢纽故事 H：第一次进入时文字 1，之后变成文字 2（进度变化）；从 H 分别去 A、B，再回 H
const H1 = st(1, 'The Hub Office', 'A quiet office with three doors.', [11, 12]);
const H2 = st(1, 'The Hub Office', 'The office is in uproar now: papers everywhere, the clerk gone, a strange smell of tar in the air.', [12, 13]);
const A = st(2, 'Door of Ash', 'Ash drifts down.', [21]), B = st(3, 'Door of Brass', 'Brass gleams.', [31]), C = st(4, 'Unrelated Errand', 'Pigeons.', [41]);
const recs = [rec(0, H1, 11, 'To the ash'), rec(1, A, 21, 'Back out'), rec(3, H1, 12, 'To the brass'), rec(4, B, 31, 'Back again'),
  rec(6, C, 41, 'Pigeons counted'), rec(8, H2, 13, 'Final door'), rec(9, H2, 12, 'Brass once more'), rec(10, B, 31, 'Back again')];
const book = { id: 'book-test', kind: 'book', t: T0, updated: T0, name: 'Hub Story', desc: '', chapters: [{ key: 's:1', name: 'The Hub Office' }, { key: 's:2', name: 'Door of Ash' }, { key: 's:3', name: 'Door of Brass' }] };
const file = path.join(os.tmpdir(), 'flc-board-test.json');
fs.writeFileSync(file, JSON.stringify({ format: 'fl-chronicle', version: 2, records: recs.concat([book]) }));
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 1300, height: 860 } }); const p = await ctx.newPage();
  p.on('pageerror', e => console.log('PAGEERROR', e.message)); p.on('dialog', d => d.accept(d.type() === 'prompt' ? 'Bulk Book' : undefined));
  await p.route(/^https?:/, r => r.fulfill({ status: 404, body: '' }));
  await p.goto('file://' + path.join(__dirname, '..', 'dist', 'fallen-london-chronicle-viewer.html')); await p.waitForTimeout(400);
  const H = s => p.locator('#flc-host >> ' + s);
  await H('input.file').setInputFiles(file); await p.waitForTimeout(1200);
  await H('[data-h="books"]').click(); await p.waitForTimeout(600);
  console.log('board cards:', JSON.stringify(await H('.bd-card .bd-t').allInnerTexts()));
  console.log('card subs:', JSON.stringify(await H('.bd-card .bd-sub').allInnerTexts()));
  console.log('strings:', await H('path.bd-e').count(), '| dashed (other story in between):', await H('path.bd-e.later').count(), '| labels:', JSON.stringify(await H('.bd-lbl').allInnerTexts()));
  await p.screenshot({ path: path.join(__dirname, 'board.png') });
  await H('.bd-card').first().click(); await p.waitForTimeout(300);
  console.log('drawer:', await H('.bd-dt').innerText(), '| visits shown:', await H('.bd-visit').count());
  await H('[data-bd="close"]').click();
  await H('[data-b="bview"][data-v="flow"]').click(); await p.waitForTimeout(300);
  console.log('flow order:', JSON.stringify((await H('.chap.visit .chap-name').allInnerTexts())), '| tags:', JSON.stringify(await H('.vtag').allInnerTexts()));
  console.log('suggestion (played in between):', JSON.stringify(await H('.bsugg .brow-t b').allInnerTexts()));
  await H('[data-b="bview"][data-v="board"]').click();
  // 多选：记录列表里选两个故事，新建一本
  await H('[data-h="books"]').click(); await p.waitForTimeout(300);
  await H('[data-h="sel"]').click();
  const items = H('.list .fl-group[data-key], .list .fl-tab > article.rec[data-id]');
  await items.nth(0).click({ position: { x: 30, y: 20 } }); await items.nth(2).click({ position: { x: 30, y: 20 }, modifiers: ['Shift'] });
  console.log('selected:', await H('.selbar .seln').innerText());
  await H('[data-s2="new"]').click(); await p.waitForTimeout(600);
  await H('[data-h="sel"]').click(); await H('[data-h="books"]').click(); await p.waitForTimeout(400);
  console.log('new book in sidebar:', JSON.stringify(await H('.bitem .bname').allInnerTexts()));
  await b.close();
})();
