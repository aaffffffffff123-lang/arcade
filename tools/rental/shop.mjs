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
h = h.replace(/<script src="\.\.\/game-i18n\.js[^"]*"><\/script>/, () => `<script>${read('../game-i18n.js')}</script>`)
  .replace(/<script src="\.\.\/messages\.js[^"]*"><\/script>/, () => `<script>const arcadeMessages = ${JSON.stringify(need)};</script>`)
  .replace(/<script src="packs\.js[^"]*"><\/script>/, () => `<script>${read('packs.js')}</script>\n<script>window.RENTAL_ART = {${packs.map(p => `'${p.id}':'${uri(`packs/${p.id}.webp`)}'`).join(',\n')}};</script>`)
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
