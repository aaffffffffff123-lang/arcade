// 묶은 파일이 제대로 열리는지 크롬으로 열어 본다. 문제가 하나라도 있으면 그 까닭을 돌려준다.
import fs from 'node:fs';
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
export async function check(file, { block = false } = {}) {
  const bad = [];
  // 한 번은 파일을 그냥 열고, 한 번은 안드로이드에서 받은 파일을 바로 연 것처럼 저장이 막힌 채로 연다.
  // 한 번은 안쪽 창이 about:srcdoc 로 옮겨 가는 것을 막는 앱(아이폰의 앱 안 브라우저)처럼 연다
  for (const way of ['file', 'sealed', 'barred']) {
    const browser = await chromium.launch({ executablePath: EXE, args: ARGS });
    try {
      const page = await (await browser.newContext({ viewport: { width: 390, height: 780 }, hasTouch: true, isMobile: true, locale: 'zh-CN', timezoneId: 'Asia/Shanghai' })).newPage();
      page.on('pageerror', e => bad.push(`${way} 오류: ${String(e.stack || e).replace(/\s+/g, ' ').slice(0, 240)}`)); page.on('crash', () => bad.push(`${way} 화면이 죽음`));
      page.on('request', r => { if (!/^(data|blob|about|file):/.test(r.url())) bad.push(`${way} 바깥 요청: ${r.url().slice(0, 120)}`); });
      if (way === 'barred') await page.addInitScript(() => { Object.defineProperty(HTMLIFrameElement.prototype, 'srcdoc', { configurable: true, get() { return ''; }, set() { } }); });
      if (way !== 'sealed') await page.goto('file://' + file, { waitUntil: 'domcontentloaded' });
      else { await page.goto('data:text/html,<!doctype html>'); await page.evaluate(t => { document.open(); document.write(t); document.close(); }, fs.readFileSync(file, 'utf8')); }
      await page.waitForTimeout(12000);
      const s = await page.evaluate(block => {
        if (block) { const b = document.querySelector('#startBtn'); return { ok: !!b && !b.disabled }; }
        const P = window.__pack; if (!P) return { ok: false };
        return { ok: !!P.main().document.body.childElementCount, note: [...new Set(P.notes)].filter(n => /^(missing|import) /.test(n)), error: P.errors.slice(0, 4), say: document.getElementById('pk-say').textContent };
      }, block);
      if (!s.ok) bad.push(`${way} 게임이 안 떴음`); else if (block) await utopia(page).catch(e => bad.push(`${way} 유토피아가 안 열림: ${e.message.slice(0, 120)}`)); for (const k of ['note', 'error']) for (const x of s[k] || []) bad.push(`${way} ${x}`); if (s.say) bad.push(`${way} ${s.say}`);
      // 그래픽 카드가 없는 컴퓨터에서 무거운 3D 가 계속 그려지고 있으면 화면을 찍지 못한다. 움직임을 멈춰 놓고 찍는다
      await page.evaluate(() => { (function still(w) { try { w.requestAnimationFrame = () => 0; } catch (e) {} for (let i = 0; i < w.frames.length; i++) still(w.frames[i]); })(window); });
      if ((await page.screenshot({ timeout: 180000 })).length < 7000) bad.push(`${way} 빈 화면`);
    } catch (e) { bad.push(`${way} ${e.message.slice(0, 200)}`); } finally { await browser.close(); }
  }
  return [...new Set(bad)];
}
if (process.argv[1] && process.argv[1].endsWith('check.mjs')) for (const f of process.argv.slice(2)) console.log(f.split('/').pop(), JSON.stringify(await check(f, { block: f.endsWith('block-puzzle.html') })));
