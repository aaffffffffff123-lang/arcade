// 대여점 진열장에 놓을 팩 그림을 그린다. 게임 표지(링크 미리보기 그림)를 딱지로 붙이고, 표지가 없는 게임은 첫 화면을 찍어 쓴다.
//   node art.mjs <id> <게임 폴더> <묶은 파일.html> <#색> <각도> <만들 그림.webp>
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';

const HERE = path.dirname(fileURLToPath(import.meta.url)), ART = path.join(HERE, 'art'), EXE = process.env.CHROME || '/usr/bin/google-chrome', ARGS = ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox', '--autoplay-policy=no-user-gesture-required'];
const TYPE = { html: 'text/html; charset=utf-8', js: 'text/javascript', jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp' };

export async function art({ src, file, color, yaw }) {
  if (!fs.existsSync(path.join(ART, 'node_modules/three'))) execFileSync('npm', ['ci', '--no-audit', '--no-fund'], { cwd: ART, stdio: 'ignore' });
  const browser = await chromium.launch({ executablePath: EXE, args: ARGS });
  try {
    let cover = null, kind = 'jpg';
    const head = fs.readFileSync(path.join(src, 'index.html'), 'utf8'), tag = (head.match(/<meta[^>]*property=["']og:image["'][^>]*>/) || [''])[0], at = (tag.match(/content=["']([^"'?#]+)/) || [])[1];
    if (at) { const f = path.join(src, decodeURIComponent(/^https?:/.test(at) ? new URL(at).pathname.split('/').slice(2).join('/') : at)); if (f.startsWith(src) && fs.existsSync(f)) { cover = fs.readFileSync(f); kind = f.split('.').pop().toLowerCase(); } }
    if (!cover) { const p = await (await browser.newContext({ viewport: { width: 1200, height: 630 }, locale: 'ko-KR', timezoneId: 'Asia/Shanghai' })).newPage(); await p.goto('file://' + file, { waitUntil: 'domcontentloaded' }); await p.waitForTimeout(12000); await p.addStyleTag({ content: '#pk-face{display:none!important}' }).catch(() => {}); cover = await p.screenshot({ type: 'jpeg', quality: 92 }); }
    const page = await browser.newPage({ viewport: { width: 960, height: 660 } }), bad = []; page.on('pageerror', e => bad.push(e.message));
    await page.route('**/*', r => { const u = new URL(r.request().url()); if (u.host !== 'art.local') return r.abort(); if (u.pathname === '/cover') return r.fulfill({ contentType: TYPE[kind] || 'image/jpeg', body: cover });
      const f = path.join(ART, u.pathname.replace(/^\/three\//, '/node_modules/three/')); return f.startsWith(ART) && fs.existsSync(f) ? r.fulfill({ contentType: TYPE[f.split('.').pop()] || 'application/octet-stream', body: fs.readFileSync(f) }) : r.fulfill({ status: 404, body: '' }); });
    await page.goto('http://art.local/pack.html?w=900&h=600&n=32'); await page.waitForFunction('window.done', null, { timeout: 280000 });
    const u = await page.evaluate(p => shoot([p]), { color, art: '/cover', yaw }); if (bad.length) throw new Error(bad.join(' / '));
    return Buffer.from(u.split(',')[1], 'base64');
  } finally { await browser.close(); }
}
if (process.argv[1] && process.argv[1].endsWith('art.mjs')) { const [, , id, src, file, color, yaw, out] = process.argv; fs.writeFileSync(out, await art({ src, file, color, yaw: +yaw })); console.log(id, (fs.statSync(out).size / 1024 | 0) + 'K'); }
