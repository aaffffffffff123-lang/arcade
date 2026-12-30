// 대여점(/arcade/rental/)을 게임까지 전부 넣어 파일 하나로 묶는다. 사이트도 깃허브도 안 열리는 곳에서 이 파일 하나로 게임을 골라 바로 한다.
//   node shop.mjs <arcade 폴더> <게임 파일(<id>.html)이 전부 든 폴더> <만들 파일>
//
// 문서의 차례: 안내 화면 → 진열장 → 게임을 여는 코드(shop.js) → 눌러 담은 게임들 → 끝 표시
// 첫 게임이 읽히면 진열장을 꾸민다(그 뒤의 게임들은 읽히는 대로 시작 단추가 켜진다). 안내 화면은 진열장이 다 꾸며진 뒤에야 치운다. 스크립트를 막거나 도중에 멈추는 앱(위챗의 파일 보기, 아이폰의 미리보기)에서는 어떻게 열면 되는지가 그대로 남는다.
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import * as esbuild from 'esbuild';
import { embed } from './fonts.mjs';

const [arcade, games, out] = process.argv.slice(2), here = path.join(arcade, 'rental'), TARGET = ['chrome61', 'safari11.1', 'firefox60'];
const read = f => fs.readFileSync(path.join(here, f), 'utf8'), b64 = f => fs.readFileSync(path.join(here, f)).toString('base64');
const uri = f => `data:image/${/svg$/.test(f) ? 'svg+xml' : /png$/.test(f) ? 'png' : /jpe?g$/.test(f) ? 'jpeg' : 'webp'};base64,${b64(f)}`, bare = s => s.replace(/data:[\w/+.-]+;base64,[A-Za-z0-9+/=]+/g, '');
let h = read('index.html'); const swap = (a, b, n = 1) => { const k = h.split(a).length - 1; if (k !== n) throw new Error(`${k}곳: ${String(a).slice(0, 70)}`); h = h.split(a).join(b); };

function validateShop(input) {
    function exactly(re,key) {
      const n=(input.match(re)||[]).length;
      if(n!==1)throw Error(n+'곳: '+key);
    }
    exactly(/<script>\/\* 한국에서 열 게임과/g,'region start');
    exactly(/<script>\/\* 한국에서 열 게임과[\s\S]*?<\/script>/g,'region');
    for(const file of ['../game-i18n.js','../messages.js','packs.js','updates.js','report.js']){
      const escaped=file.replace(/\./g,'\\.');
      exactly(new RegExp('<script src="'+escaped+'(?:\\?v=[^"\\s]+)?"></script>','g'),file);
      exactly(new RegExp('<script\\b[^>]*\\bsrc\\s*=\\s*["\\x27]'+escaped+'(?=["\\x27?#])','gi'),file+' reference');
    }
  }
validateShop(h);
const packs = (0, eval)(`(()=>{const window={};${read('packs.js')};return window.RENTAL_PACKS})()`);
const messages = (0, eval)(`(()=>{${read('../messages.js')};return arcadeMessages})()`);
const need = Object.fromEntries(Object.entries(messages).map(([l, m]) => [l, Object.fromEntries(Object.entries(m).filter(([k]) => /^(site\.(title|arcade)|language\.)/.test(k) || packs.some(p => k === 'game.' + p.id)))]));

// 한국에서 막을지, 어느 게임을 막을지는 region.js 의 스위치와 목록을 그대로 따른다
const region = read('../region.js'), take = (what, how) => { const m = region.match(how); if (!m) throw new Error('region.js 에서 못 찾음: ' + what); return m[0]; };
const korea = (0, eval)(`(()=>{${['BLOCK', 'SHUT_FILES', 'OPEN'].map(k => take(k, new RegExp(`^ *var ${k} = [^;]*;`, 'm'))).join('\n')}\n${take('closedPacks', /function closedPacks\([\s\S]*?\n {2}\}/)}\nreturn closedPacks(BLOCK || SHUT_FILES)})()`);

// 나라를 IP 로 확인하는 코드는 인터넷이 있어야 돈다. 파일에서는 시간대만 보고, 막은 게임이 없으면 그것도 안 본다. 바깥으로 아무것도 못 보내게 막아 두는 규칙은 게임 파일(shell.html)과 같다
h = h.replace(/<script>\/\* 한국에서 열 게임과[\s\S]*?<\/script>/, () => (korea && "<script>try{if(/^(Asia\\/Seoul|ROK)$/.test(Intl.DateTimeFormat().resolvedOptions().timeZone))document.documentElement.classList.add('hg-kr')}catch(e){}</script>\n<style>" + korea + "</style>\n") + "<meta http-equiv=\"Content-Security-Policy\" content=\"default-src 'unsafe-inline' 'unsafe-eval' data: blob:; frame-src * data: blob: mailto:; base-uri 'none'\">");
h = h.replace(/<meta (?:property|name)="(?:og|twitter):[^>]*>\n/g, '').replace(/<script>\n\/\/ 글꼴이 늦으면[\s\S]*?<\/script>\n/, '').replace(/<link class="webfont"[^>]*>\n/, '');
swap('<html lang="ko">', '<html lang="ko" class="filed still">');
h = h.replace(/<link rel="icon"[^>]*>/, `<link rel="icon" href="${uri('../assets/face.webp')}">`);
h = h.replace(/<a class="brand" href="\.\.\/"[^>]*>([\s\S]*?)<\/a>/, (m, a) => `<span class="brand">${a}</span>`);
swap('data-i18n="rental.send">', 'data-i18n="rental.hub">');
swap('src="../assets/face.webp"', `src="${uri('../assets/face.webp')}"`);
swap("'../assets/face-christmas.webp'", `'${uri('../assets/face-christmas.webp')}'`);
swap('url(packs/shelf.webp)', `url(${uri('packs/shelf.webp')})`);

// 안내 화면. 스크립트가 안 도는 곳에서는 다섯 가지 말이 다 나오고, 도는 곳에서는 보는 사람의 말 하나만 나온다
//   pre 스크립트가 안 돎(미리보기)   wait 불러오는 중   no 여기서는 안 돎   cut 파일이 끝까지 안 옴
const GUIDE = {
  'zh-Hans': { name: '租碟店', pre: '这里只是预览，玩不了游戏。', wait: '加载中…', no: '这里玩不了游戏。', cut: '文件没有下载完整，请重新下载。', how: '打开方法', ways: ['微信：先点右上角「···」→「用其他应用打开」。', '安卓：用浏览器打开这个文件。', 'iPhone · iPad：先装免费的 Documents，再用它打开这个文件。', '电脑：双击这个文件。'] },
  ko: { name: '대여점', pre: '지금은 미리보기라 게임을 할 수 없습니다.', wait: '불러오는 중…', no: '여기서는 게임이 돌아가지 않습니다.', cut: '파일이 끝까지 받아지지 않았습니다. 다시 받아 주세요.', how: '여는 방법', ways: ['안드로이드: 이 파일을 브라우저로 엽니다.', '아이폰 · 아이패드: 무료 앱 Documents를 깔고 이 파일을 그 앱으로 엽니다.', '컴퓨터: 이 파일을 두 번 누릅니다.'] },
  en: { name: 'Rental Shop', pre: 'This is only a preview, so the games won’t run.', wait: 'Loading…', no: 'The games can’t run here.', cut: 'The file was not downloaded completely. Please download it again.', how: 'How to open', ways: ['Android: open this file in a browser.', 'iPhone · iPad: get the free app Documents and open this file in it.', 'Computer: double-click this file.'] },
  ja: { name: 'レンタル店', pre: 'これはプレビューなので、ゲームは動きません。', wait: '読み込み中…', no: 'ここではゲームが動きません。', cut: 'ファイルが最後までダウンロードされていません。もう一度ダウンロードしてください。', how: '開き方', ways: ['Android：このファイルをブラウザで開きます。', 'iPhone・iPad：無料アプリの Documents を入れて、このファイルをそのアプリで開きます。', 'パソコン：このファイルをダブルクリックします。'] },
  'zh-Hant': { name: '出租店', pre: '這裡只是預覽，玩不了遊戲。', wait: '載入中…', no: '這裡玩不了遊戲。', cut: '檔案沒有下載完整，請重新下載。', how: '開啟方法', ways: ['Android：用瀏覽器打開這個檔案。', 'iPhone · iPad：先安裝免費的 Documents，再用它打開這個檔案。', '電腦：雙擊這個檔案。'] }
};
const STORE = '<a class="btn get" href="https://apps.apple.com/app/id364901807" target="_blank" rel="noopener">Documents (App Store)</a>';
const guide = `<div id="still"><main class="shop"><h1 class="sign"><span class="tag" aria-hidden="true" lang="ko"><span>혐</span><span>규</span></span>${Object.entries(GUIDE).map(([l, g]) => `<span class="name" lang="${l}">${g.name}</span>`).join('')}</h1><div class="awning" aria-hidden="true"></div>
<div class="front"><img src="${uri('../assets/face.webp')}" width="118" height="118" alt=""><div class="talk">${Object.entries(GUIDE).map(([l, g]) => `<p lang="${l}">${['pre', 'wait', 'no', 'cut'].map(k => `<span class="s-${k}">${g[k]}</span>`).join('')}</p>`).join('')}</div></div><div class="counter" aria-hidden="true"></div>
<div class="ways">${Object.entries(GUIDE).map(([l, g]) => `<div lang="${l}"><h2>${g.how}</h2>${g.ways.map(w => `<p>${w}</p>${/Documents/.test(w) ? STORE : ''}`).join('')}</div>`).join('')}</div></main></div>
<script>(function(){var s=document.getElementById('still'),l='',n=navigator.languages&&navigator.languages.length?navigator.languages:[navigator.language],i,x;
for(i=0;i<n.length&&!l;i++){x=String(n[i]||'').toLowerCase();l=/^zh/.test(x)?(/hant|tw|hk|mo/.test(x)?'zh-Hant':'zh-Hans'):/^(ko|en|ja)/.test(x)?x.slice(0,2):''}
s.setAttribute('data-l',l||'ko');s.setAttribute('data-s','wait');
document.addEventListener('DOMContentLoaded',function(){if(!window.__shop)s.setAttribute('data-s',document.getElementById('end')?'no':'cut')})})()</script>`;
swap('<body>\n', `<body>\n${guide}\n`);
const L = Object.keys(GUIDE);
swap('</style>\n</head>', `
.still .shell,.play .shell,.play .deal,html:not(.still) #still{display:none!important}
#still{width:100%;max-width:560px}#still .shop{margin-top:0}
#still .talk p{margin-bottom:0}#still .talk p span,#still .name{display:none}
#still:not([data-s]) .name[lang=zh-Hans]{display:inline}#still:not([data-s]) .talk p:not([lang=zh-Hans]){display:none}#still:not([data-s]) .s-pre,#still[data-s=wait] .s-wait,#still[data-s=no] .s-no,#still[data-s=cut] .s-cut{display:inline!important}
${L.map(l => `#still[data-l=${l}] .name[lang=${l}]{display:inline}#still[data-l=${l}] .talk p:not([lang=${l}]),#still[data-l=${l}] .ways>div:not([lang=${l}]){display:none}`).join('')}
.ways{background:var(--paper);padding:4px 18px 16px}
.ways>div{padding:14px 0 10px}#still:not([data-s]) .ways>div+div{border-top:2px solid var(--ink)}
.ways h2{margin:0 0 4px;font-size:17px;font-weight:800;letter-spacing:-.04em;line-height:1.3}
.ways p{margin:0;padding:6px 0;font-size:15.5px;font-weight:600;letter-spacing:-.02em;line-height:1.5}
.ways .btn{margin:4px 0 8px;font-size:15px}
html.play,html.play body{display:block;height:100%;min-height:0;padding:0;overflow:hidden;overscroll-behavior:none;background:#fff}
#play{position:fixed;left:0;top:0;width:100%;height:100%;border:0;display:block;visibility:hidden;background:#fff}.play #play{visibility:visible}
</style>
</head>`);

// 스크립트. 게임이 창 없이 이 문서에서 바로 도는 때가 있어서, 진열장의 이름들이 바깥으로 새지 않게 한데 싸 둔다. 저장이 막힌 곳에서는 shop.js 의 store 가 대신 받는다
const js = (code, o = {}) => esbuild.transform(code, { loader: 'js', target: TARGET, charset: 'utf8', legalComments: 'inline', logLevel: 'silent', ...o }).then(r => r.code.replace(/<\/script/gi, '<\\/script').replace(/<!--/g, '<\\!--'));
const start = h.indexOf('<script src="../game-i18n.js'), end = h.lastIndexOf('</script>') + 9, main = h.slice(h.lastIndexOf('<script>', end) + 8, end - 9); if (start < 0 || main.length < 5000) throw new Error('진열장의 스크립트를 못 찾음');
const opener = (await esbuild.build({ entryPoints: [new URL('shop.js', import.meta.url).pathname], bundle: true, write: false, format: 'iife', target: ['chrome61', 'safari11.1', 'firefox60'], charset: 'utf8', legalComments: 'none', minifyWhitespace: true, logLevel: 'silent' })).outputFiles[0].text.replace(/<\/script/gi, '<\\/script').replace(/<!--/g, '<\\!--');
const front = await js(`(function(){var localStorage=window.__shop.store;\n${read('../game-i18n.js')}\nconst arcadeMessages=${JSON.stringify(need)};\n${read('packs.js')}\n${read('updates.js')}\n${read('report.js')}\nwindow.RENTAL_ART=${JSON.stringify(Object.fromEntries(packs.map(p => [p.id, uri(`packs/${p.id}.webp`)])))};\nwindow.__shop.shelf=function(){${main}\n};})();`);
// 게임별로 원래 글자 수와 Base64 본문의 CRC32를 적는다. 길이가 그대로인 손상도 풀기 전에 알 수 있다.
const tapes = packs.map(p => {
  const s = zlib.deflateRawSync(fs.readFileSync(path.join(games, `${p.id}.html`)), { level: 9, memLevel: 9 }).toString('base64');
  return `<script type="text/plain" data-g="${p.id}" data-n="${s.length}" data-crc="${zlib.crc32(s)}">${s}</script>`;
});
h = h.slice(0, start) + '<style>@@FONTS@@</style>\n@@OPENER@@' + h.slice(end);

const words = bare(h + front), put = new Map(), fonts = await embed(['pretendard'], words, '', (k, b) => put.set(k, b), { pretendard: [600, 700, 800, 900] });
h = h.replace('@@FONTS@@', () => fonts.css.replace(/@@F:([^@]+)@@/g, (m, k) => 'data:font/woff2;base64,' + put.get(k).toString('base64')));
const parts = h.split(/(<script>[\s\S]*?<\/script>|<style>[\s\S]*?<\/style>)/);
for (let i = 1; i < parts.length; i += 2) parts[i] = parts[i].startsWith('<script>') ? `<script>${await js(parts[i].slice(8, -9))}</script>` : `<style>${(await esbuild.transform(parts[i].slice(7, -8), { loader: 'css', target: TARGET, charset: 'utf8', logLevel: 'silent' })).code}</style>`;
h = parts.join('').replace('@@OPENER@@', () => `<script>/* fflate (MIT) © 2023 Arjun Barrett — github.com/101arrowz/fflate */\n${opener}</script>\n<script>${front}</script>\n${tapes[0]}\n<script>__shop.go()</script>\n${tapes.slice(1).join('\n')}\n<i id="end" hidden></i>`);
const left = [...new Set(bare(h).match(/(?:src|href)="(?!data:|#)[^"]+"/g) || [])];
fs.writeFileSync(out, h); console.log('■ 대여점 파일', packs.length, '개', (Buffer.byteLength(h) / 1048576).toFixed(1) + ' MB', '| 진열장', ((Buffer.byteLength(h) - tapes.join('').length) / 1048576).toFixed(2) + ' MB', '| 링크', left.join(' '));
