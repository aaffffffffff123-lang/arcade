// 대여점(/arcade/rental/)을 파일 하나로 묶는다. 사이트가 안 열리는 곳에서도 이 파일에서 게임을 골라 깃허브로 바로 받을 수 있다.
//   node shop.mjs <arcade 폴더> <만들 파일>
import fs from 'node:fs';
import path from 'node:path';
import * as esbuild from 'esbuild';
import { embed } from './fonts.mjs';

const [arcade, out] = process.argv.slice(2), here = path.join(arcade, 'rental'), TARGET = ['chrome74', 'safari14.1', 'firefox90'];
const read = f => fs.readFileSync(path.join(here, f), 'utf8'), b64 = f => fs.readFileSync(path.join(here, f)).toString('base64');
const uri = f => `data:image/${/svg$/.test(f) ? 'svg+xml' : /png$/.test(f) ? 'png' : /jpe?g$/.test(f) ? 'jpeg' : 'webp'};base64,${b64(f)}`;
let h = read('index.html'); const swap = (a, b, n = 1) => { const k = h.split(a).length - 1; if (k !== n) throw new Error(`${k}곳: ${String(a).slice(0, 70)}`); h = h.split(a).join(b); };

const packs = (0, eval)(`(()=>{const window={};${read('packs.js')};return window.RENTAL_PACKS})()`);
const messages = (0, eval)(`(()=>{${read('../messages.js')};return arcadeMessages})()`);
const need = Object.fromEntries(Object.entries(messages).map(([l, m]) => [l, Object.fromEntries(Object.entries(m).filter(([k]) => /^(site\.(title|arcade)|language\.)/.test(k) || packs.some(p => k === 'game.' + p.id)))]));

// 한국에서 다운로드를 막을지, 어느 게임을 막을지는 region.js 의 스위치와 목록을 그대로 따른다
const region = read('../region.js'), take = (what, how) => { const m = region.match(how); if (!m) throw new Error('region.js 에서 못 찾음: ' + what); return m[0]; };
const korea = (0, eval)(`(()=>{${['BLOCK', 'SHUT_FILES', 'OPEN'].map(k => take(k, new RegExp(`^ *var ${k} = [^;]*;`, 'm'))).join('\n')}\n${take('closedPacks', /function closedPacks\([\s\S]*?\n {2}\}/)}\nreturn closedPacks(BLOCK || SHUT_FILES)})()`);

// 나라를 IP 로 확인하는 코드는 인터넷이 있어야 돈다. 파일에서는 시간대만 보고, 막은 게임이 없으면 그것도 안 본다
h = h.replace(/<script>\/\* 한국에서 열 게임과[\s\S]*?<\/script>/, () => (korea && "<script>try{if(/^(Asia\\/Seoul|ROK)$/.test(Intl.DateTimeFormat().resolvedOptions().timeZone))document.documentElement.classList.add('hg-kr')}catch(e){}</script>\n<style>" + korea + "</style>\n") + "<meta http-equiv=\"Content-Security-Policy\" content=\"default-src 'unsafe-inline' data:; base-uri 'none'\">");
h = h.replace(/<meta (?:property|name)="(?:og|twitter):[^>]*>\n/g, '').replace(/<script>\n\/\/ 글꼴이 늦으면[\s\S]*?<\/script>\n/, '').replace(/<link class="webfont"[^>]*>\n/, '<style>@@FONTS@@</style>\n');
swap('<html lang="ko">', '<html lang="ko" class="filed">');
h = h.replace(/<link rel="icon"[^>]*>/, `<link rel="icon" href="${uri('../assets/face.webp')}">`);
h = h.replace(/<a class="brand" href="\.\.\/"[^>]*>([\s\S]*?)<\/a>/, (m, a) => `<span class="brand">${a}</span>`);
swap('data-i18n="rental.send">', 'data-i18n="rental.hub">');
swap('src="../assets/face.webp"', `src="${uri('../assets/face.webp')}"`);
swap("'../assets/face-christmas.webp'", `'${uri('../assets/face-christmas.webp')}'`);
swap('url(packs/shelf.webp)', `url(${uri('packs/shelf.webp')})`);
// 아이폰에서 파일을 그냥 누르면 스크립트가 안 도는 미리보기로 열린다. 그때는 여는 방법과, 깃허브로 바로 이어진 진열장이 나온다.
// 여는 방법은 게임 파일의 미리보기에 있는 말을 그대로 쓴다. 스크립트가 도는 곳에서는 그림만 꺼내 쓰고 통째로 치운다
const GET = (h.match(/const FROM = '([^']+)'/) || [])[1], esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;'), called = (l, id) => esc(messages[l]['game.' + id]);
const ways = [...fs.readFileSync(new URL('shell.html', import.meta.url), 'utf8').matchAll(/<p lang="([\w-]+)">[^<]*<br>([\s\S]*?)<\/p>/g)].map(m => `<p lang="${m[1]}">${m[2]}</p>`); if (!GET || ways.length !== 5) throw new Error('미리보기에 쓸 말이나 주소를 못 찾음 ' + ways.length);
const spare = c => (c - packs.length % c) % c, blank = i => `.blank:nth-last-child(-n+${3 - i}){display:none}`;
const still = `<div id="still"><style>@@STILL@@</style><div class="front"><div class="ways">${ways[0]}<a class="btn get" href="https://apps.apple.com/app/id364901807">Documents (App Store)</a>${ways.slice(1).join('')}</div></div>
<div class="counter"></div>
<div class="shelf">${packs.map(p => `<a class="cell" href="${GET}${p.id}.html" data-id="${p.id}"><span class="niche"><img width="900" height="600" alt="" src="${uri(`packs/${p.id}.webp`)}"></span><span class="plate"><b><span lang="zh-Hans">${called('zh-Hans', p.id)}</span><small><span lang="ko">${called('ko', p.id)}</span> · ${called('en', p.id)}</small></b></span></a>`).join('\n')}${'<div class="cell blank"><div class="niche"></div><div class="plate"></div></div>'.repeat(3)}</div></div>
<script>(function(){var s=document.getElementById('still'),a=window.RENTAL_ART={};[].forEach.call(s.querySelectorAll('[data-id]'),function(e){a[e.getAttribute('data-id')]=e.querySelector('img').src});s.parentNode.removeChild(s)})()</script>`;
swap('    <div class="shelf" id="shelf"></div>\n', '    <div class="shelf" id="shelf"></div>\n' + still + '\n');
swap('@@STILL@@', `
.language,.shop>.front,.shop>.counter,#shelf,#bug{display:none!important}
.ways{flex:1;min-width:0;margin:0 6px 16px 14px;padding:4px 16px 8px;border:3px solid var(--ink);background:var(--paper);box-shadow:4px 4px 0 var(--ink)}
.ways p{margin:0;padding:11px 0;border-top:1px solid #D5D9D8;font-size:14.5px;font-weight:600;line-height:1.55;overflow-wrap:break-word}
.ways p:first-child{border-top:0;font-size:16px}
.ways .btn{margin:0 0 12px}
a.cell{color:inherit;text-decoration:none}
@media (max-width:759.98px){${blank(spare(2))}}
@media (min-width:760px) and (max-width:999.98px){${blank(spare(3))}}
@media (min-width:1000px){${blank(spare(4))}}
`);
h = h.replace(/<script src="\.\.\/game-i18n\.js[^"]*"><\/script>/, () => `<script>${read('../game-i18n.js')}</script>`)
  .replace(/<script src="\.\.\/messages\.js[^"]*"><\/script>/, () => `<script>const arcadeMessages = ${JSON.stringify(need)};</script>`)
  .replace(/<script src="packs\.js[^"]*"><\/script>/, () => `<script>${read('packs.js')}</script>`)
  .replace(/<script src="updates\.js[^"]*"><\/script>/, () => `<script>${read('updates.js')}</script>`).replace(/<script src="report\.js[^"]*"><\/script>/, () => `<script>${read('report.js')}</script>`);

const words = h.replace(/data:[\w/+.-]+;base64,[A-Za-z0-9+/=]+/g, ''), put = new Map(), fonts = await embed(['pretendard'], words, '', (k, b) => put.set(k, b), { pretendard: [600, 700, 800, 900] });
h = h.replace('@@FONTS@@', () => fonts.css.replace(/@@F:([^@]+)@@/g, (m, k) => 'data:font/woff2;base64,' + put.get(k).toString('base64')));

const parts = h.split(/(<script>[\s\S]*?<\/script>|<style>[\s\S]*?<\/style>)/);
for (let i = 1; i < parts.length; i += 2) {
  const js = parts[i].startsWith('<script>'), code = parts[i].slice(js ? 8 : 7, js ? -9 : -8), r = await esbuild.transform(code, { loader: js ? 'js' : 'css', target: TARGET, charset: 'utf8', legalComments: 'inline', logLevel: 'silent' });
  parts[i] = js ? `<script>${r.code.replace(/<\/script/gi, '<\\/script')}</script>` : `<style>${r.code}</style>`;
}
h = parts.join(''); const left = [...new Set(h.replace(/data:[\w/+.-]+;base64,[A-Za-z0-9+/=]+/g, '').match(/(?:src|href)="(?!data:|#)[^"]+"/g) || [])];
fs.writeFileSync(out, h); console.log('■ 대여점 파일', packs.length, '개', (Buffer.byteLength(h) / 1048576).toFixed(2) + ' MB', '| 링크', left.join(' '));
