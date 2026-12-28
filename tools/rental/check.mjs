// 묶은 파일이 제대로 열리는지 크롬으로 열어 본다. 문제가 하나라도 있으면 그 까닭을 돌려준다.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { chromium } from 'playwright-core';

const EXE = process.env.CHROME || '/usr/bin/google-chrome', ARGS = ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox', '--autoplay-policy=no-user-gesture-required'];
// 블록 퍼즐은 유토피아까지 들어가 본다. 유토피아만 따로 여는 창이라, 첫 화면이 멀쩡해도 거기서 막힐 수 있다
async function utopia(page) {
  const wait = (f, ms) => page.waitForFunction(f, null, { timeout: ms });
  await wait(() => window.__bp && !document.querySelector('#startBtn').disabled, 60000);
  await page.evaluate(() => { document.querySelector('#titleReplayBtn').click(); document.querySelector('#levelGrid [data-level="30"]').click(); localStorage.setItem('bp.bin.visited', '1'); });
  await wait(() => __bp.paperDoor.ready() && !document.querySelector('#fold').hidden, 180000);
  await page.evaluate(() => { const ask = document.querySelector('#paperAsk'); (ask.hidden ? document.querySelector('#fold') : ask).click(); });
  await wait(() => document.querySelector('#otherWorld').classList.contains('ready'), 60000);
}
// 첫 화면만 뜨고 두 번째 문서에서 멈추거나, 그때 세션이 사라지던 문제를 검사한다.
// 테스트마다 새 브라우저를 쓰며 이 임시 값은 사용자의 게임 파일에 기록하지 않는다.
export async function checkTransition(frame) {
  const before = await frame.evaluate(() => {
    const p = window.__pack, w = p.main(), url = w.__url;
    if (!p.whole || !p.boxed || !w.document.body) throw new Error('격리 실행 확인 실패');
    w.__rentalCheck = true;
    w.localStorage.setItem('__rentalCheck', 'local-' + p.id);
    w.sessionStorage.setItem('__rentalCheck', 'session-' + p.id);
    w.history.pushState({ test: p.id }, '', '#rental-check');
    if (w.history.state.test !== p.id || w.__loc.hash !== '#rental-check') throw new Error('방문 기록 추가 실패');
    w.history.back();
    if (w.__url !== url) throw new Error('뒤로 가기 실패');
    w.__loc.reload();
    return { id: p.id, url };
  });
  await frame.waitForFunction(({ id }) => {
    const p = window.__pack, w = p && p.main();
    return w && w.__pkid === id && !w.__rentalCheck && w.document.readyState !== 'loading' && !!w.document.body?.childElementCount;
  }, before, { polling: 120, timeout: 30000 });
  await frame.evaluate(({ id, url }) => {
    const w = window.__pack.main();
    if (w.__url !== url) throw new Error('다시 연 주소가 다름');
    if (w.localStorage.getItem('__rentalCheck') !== 'local-' + id) throw new Error('다시 열 때 저장 기록 사라짐');
    if (w.sessionStorage.getItem('__rentalCheck') !== 'session-' + id) throw new Error('다시 열 때 임시 기록 사라짐');
  }, before);
}
export async function check(file, { block = false } = {}) {
  const bad = [];
  // 한 번은 파일을 그냥 열고, 한 번은 안드로이드에서 받은 파일을 바로 연 것처럼 저장이 막힌 채로 연다.
  // 한 번은 안쪽 창이 about:srcdoc 로 옮겨 가는 것을 막는 앱(아이폰의 앱 안 브라우저)처럼 연다.
  // 한 번은 파일을 가두어 놓고 보여 주는 앱처럼 연다. 거기서는 안쪽 창을 못 써서 창 없이 돈다(shell.js 의 whole)
  for (const way of ['file', 'sealed', 'barred', 'boxed']) {
    const browser = await chromium.launch({ executablePath: EXE, args: ARGS });
    try {
      const page = await (await browser.newContext({ viewport: { width: 390, height: 780 }, hasTouch: true, isMobile: true, locale: 'zh-CN', timezoneId: 'Asia/Shanghai' })).newPage();
      page.on('pageerror', e => bad.push(`${way} 오류: ${String(e.stack || e).replace(/\s+/g, ' ').slice(0, 240)}`)); page.on('crash', () => bad.push(`${way} 화면이 죽음`));
      page.on('request', r => { if (!/^(data|blob|about|file):/.test(r.url())) bad.push(`${way} 바깥 요청: ${r.url().slice(0, 120)}`); });
      if (way === 'barred') await page.addInitScript(() => { Object.defineProperty(HTMLIFrameElement.prototype, 'srcdoc', { configurable: true, get() { return ''; }, set() { } }); });
      const cage = path.join(os.tmpdir(), `boxed-${path.basename(file)}`), view = () => way === 'boxed' && page.frames().find(f => f.url() === 'file://' + file) || page.mainFrame();
      if (way === 'boxed') { fs.writeFileSync(cage, `<!doctype html><meta name="viewport" content="width=device-width"><style>html,body,iframe{display:block;margin:0;border:0;width:100%;height:100%}</style><iframe sandbox="allow-scripts" src="file://${file}"></iframe>`); await page.goto('file://' + cage, { waitUntil: 'domcontentloaded' }); }
      else if (way !== 'sealed') await page.goto('file://' + file, { waitUntil: 'domcontentloaded' });
      else { await page.goto('data:text/html,<!doctype html>'); await page.evaluate(t => { document.open(); document.write(t); document.close(); }, fs.readFileSync(file, 'utf8')); }
      await page.waitForTimeout(12000);
      const s = await view().evaluate(block => {
        if (block) { const b = document.querySelector('#startBtn'); return { ok: !!b && !b.disabled }; }
        const P = window.__pack; if (!P) return { ok: false };
        if (P.whole && P.wants) return { ok: !!P.saying() }; // 제 안에 또 창을 여는 게임은 가둔 곳에서 못 돈다. 안 된다고 알려 주면 된다
        return { ok: !!P.main().document.body.childElementCount, note: [...new Set(P.notes)].filter(n => /^(missing|import) /.test(n)), error: P.errors.slice(0, 4), say: P.saying() };
      }, block);
      if (!s.ok) bad.push(`${way} 게임이 안 떴음`); else if (block && way !== 'boxed') await utopia(page).catch(e => bad.push(`${way} 유토피아가 안 열림: ${e.message.slice(0, 120)}`)); for (const k of ['note', 'error']) for (const x of s[k] || []) bad.push(`${way} ${x}`); if (s.say) bad.push(`${way} ${s.say}`);
      // 그래픽 카드가 없는 컴퓨터에서 무거운 3D 가 계속 그려지고 있으면 화면을 찍지 못한다. 움직임을 멈춰 놓고 찍는다
      await view().evaluate(() => { (function still(w) { try { w.requestAnimationFrame = () => 0; } catch (e) {} for (let i = 0; i < w.frames.length; i++) still(w.frames[i]); })(window); });
      if ((await page.screenshot({ timeout: 180000 })).length < 7000) bad.push(`${way} 빈 화면`);
      if (way === 'boxed') {
        fs.rmSync(cage, { force: true });
        if (!block && s.ok) await checkTransition(view());
      }
    } catch (e) { bad.push(`${way} ${e.message.slice(0, 200)}`); } finally { await browser.close(); }
  }
  return [...new Set(bad)];
}
// 게임이 전부 든 대여점 파일을 열어 본다. 진열장이 다 차려지는지, 게임을 골라 열고 「다른 게임 하기」로 돌아올 수 있는지.
// 한 번은 그냥, 한 번은 저장이 막힌 채로, 한 번은 srcdoc 를 막는 앱처럼, 한 번은 안쪽 창을 지워 버리는 앱처럼(그때는 이 문서가 통째로 게임이 된다)
export async function checkShop(file, ids = ['whale', 'block-puzzle']) {
  const bad = [];
  for (const way of ['file', 'nostore', 'barred', 'gone']) {
    const browser = await chromium.launch({ executablePath: EXE, args: ARGS });
    try {
      const page = await (await browser.newContext({ viewport: { width: 390, height: 780 }, hasTouch: true, isMobile: true, locale: 'zh-CN', timezoneId: 'Asia/Shanghai' })).newPage();
      page.on('pageerror', e => bad.push(`${way} 오류: ${String(e.stack || e).replace(/\s+/g, ' ').slice(0, 240)}`)); page.on('crash', () => bad.push(`${way} 화면이 죽음`));
      page.on('request', r => { if (!/^(data|blob|about|file):/.test(r.url())) bad.push(`${way} 바깥 요청: ${r.url().slice(0, 120)}`); });
      if (way === 'nostore') await page.addInitScript(() => { for (const k of ['localStorage', 'sessionStorage']) Object.defineProperty(window, k, { configurable: true, get() { throw new DOMException('no', 'SecurityError'); } }); });
      if (way === 'barred') await page.addInitScript(() => { Object.defineProperty(HTMLIFrameElement.prototype, 'srcdoc', { configurable: true, get() { return ''; }, set() { } }); });
      if (way === 'gone') await page.addInitScript(() => { new MutationObserver(l => l.forEach(m => m.addedNodes.forEach(n => { if (n.tagName === 'IFRAME') n.remove(); }))).observe(document, { childList: true, subtree: true }); });
      const wait = (f, ms) => page.waitForFunction(f, null, { timeout: ms }), shelf = () => wait(() => window.__shop && !/still|play/.test(document.documentElement.className) && document.querySelector('#shelf [role=button]'), 90000);
      const game = () => page.frames().find(f => f.parentFrame() === page.mainFrame()) || page.mainFrame();
      await page.goto('file://' + file, { waitUntil: 'commit' }); await shelf(); await page.waitForLoadState('domcontentloaded');
      const lost = await page.evaluate(() => window.RENTAL_PACKS.filter((p, i) => window.__shop.state(p.id) !== 'here' || !document.querySelectorAll('#shelf [role=button]')[i]).map(p => p.id)); if (lost.length) bad.push(`${way} 빠진 게임: ${lost.join(' ')}`);
      for (const id of ids) {
        const cell = page.locator('#shelf [role=button]').nth(await page.evaluate(id => window.RENTAL_PACKS.findIndex(p => p.id === id), id)); await cell.scrollIntoViewIfNeeded(); await cell.tap(); await page.locator('#dealButtons .play').tap(); let ok = false;
        for (let i = 0; i < 240 && !ok; i++) { await page.waitForTimeout(250); ok = await game().evaluate(() => { const b = document.querySelector('#startBtn'); if (window.bpErr) return !!b && !b.disabled; const P = window.__pack; return !!(P && P.main && P.main() && P.main().document.body && P.main().document.body.childElementCount); }).catch(() => false); }
        if (!ok) { bad.push(`${way} ${id} 안 열림`); break; }
        await page.waitForTimeout(1500); await game().evaluate(() => { if (window.bpErr) { document.querySelector('#arcadeFace').click(); document.querySelector('#contactDlg [data-go=shop]').click(); } else { window.__pack.card(true); [document, ...[...document.documentElement.children].map(e => e.shadowRoot).filter(Boolean)].map(d => d.querySelector('.pk-more')).find(Boolean).click(); } }).catch(() => { });
        await shelf().catch(() => bad.push(`${way} ${id} 에서 못 돌아옴`));
      }
    } catch (e) { bad.push(`${way} ${e.message.slice(0, 200)}`); } finally { await browser.close(); }
  }
  return [...new Set(bad)];
}
if (process.argv[1] && process.argv[1].endsWith('check.mjs')) for (const f of process.argv.slice(2)) console.log(f.split('/').pop(), JSON.stringify(f.endsWith('rental-shop.html') ? await checkShop(f) : await check(f, { block: f.endsWith('block-puzzle.html') })));
