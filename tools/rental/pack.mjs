// 게임 저장소 하나를 받아서 인터넷 없이 도는 HTML 파일 하나로 묶는다.
//   node pack.mjs <게임 id> <저장소 폴더> <만들 파일> ['2026-12-25 13:59']   마지막은 게임이 마지막으로 바뀐 한국 시각. 안 적으면 마지막 커밋 시각
// 게임 코드는 고치지 않는다. 주소·이동·파일 읽기를 inner.js 가 파일 안에서 처리하도록 부르는 이름만 바꿔 끼운다.
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import * as esbuild from 'esbuild';
import * as acorn from 'acorn';
import * as walk from 'acorn-walk';
import MagicString from 'magic-string';
import { embed, wanted } from './fonts.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url)), [id, root, outFile, when] = process.argv.slice(2);
const at = when || (() => { try { return execFileSync('git', ['-C', root, 'log', '-1', '--format=%cd', '--date=format-local:%Y-%m-%d %H:%M'], { encoding: 'utf8', env: { ...process.env, TZ: 'Asia/Seoul' } }).trim(); } catch { return ''; } })();
const SITE = 'https://aaffffffffff123-lang.github.io', BASE = `${SITE}/${id}/`;
const conf = (JSON.parse(fs.readFileSync(`${HERE}/games.json`, 'utf8'))[id]) || {};
const TARGET = ['chrome74', 'safari14.1', 'firefox90'];
const log = (...a) => console.log('  ', ...a), warn = (...a) => console.log('  ⚠', ...a);
const DATA = /data:[\w/+.-]+(?:;[\w=-]+)*;base64,[A-Za-z0-9+/=]+/g;
const TEXTY = /\.(html|js|mjs|css|json|svg|txt|csv)$/i;
const skip = new RegExp(conf.skip || '(^|/)(tests?|tools|node_modules|docs)/|\\.(md|cjs|map|py|sh)$|(^|/)(LICENSE|COPYING|THIRD-PARTY[^/]*|\\.[^/]+)$|(^|/)og[-.\\w]*\\.(png|jpe?g|webp)$', 'i');

const files = new Map();           // 파일 안에 넣을 것: 이름 → Buffer | string
const src = new Map();             // 저장소에 있는 것
(function scan(d) { for (const f of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, f.name), r = path.relative(root, p).split(path.sep).join('/'); if (f.name === '.git') continue; if (f.isDirectory()) scan(p); else src.set(r, p); } })(root);
const read = r => { let t = fs.readFileSync(src.get(r), 'utf8'); for (const [f, a, b, n = 1] of conf.edits || []) if (f === r) { const k = t.split(a).length - 1; if (k !== n) throw new Error(`${r}: '${a.slice(0, 60)}' 가 ${k}곳 (${n}곳이어야 함)`); t = t.split(a).join(b); } return t; };
const used = new Set();            // 실제로 쓰인 저장소 파일
// 어떤 파일에서 적은 상대 주소가 가리키는 저장소 파일
function local(from, ref) {
  if (!ref || /^(data|blob|javascript|mailto|tel|about):|^#/i.test(ref)) return null;
  let r = ref.replace(/&amp;/g, '&').split('#')[0].split('?')[0];
  if (r.startsWith(BASE)) r = '/' + id + '/' + r.slice(BASE.length); else if (/^(https?:)?\/\//.test(r)) return null;
  r = r.startsWith('/') ? (r.startsWith(`/${id}/`) ? r.slice(id.length + 2) : null) : path.posix.normalize(path.posix.join(path.posix.dirname(from), r));
  if (r === null) return null; try { r = decodeURIComponent(r); } catch { }
  if (r === '.' || r === '' || r.endsWith('/')) r = r === '.' || r === './' ? 'index.html' : r + 'index.html';
  return src.has(r) ? r : null;
}

// ── 코드 ────────────────────────────────────────
const NAMES = { location: '__loc', 'window.location': '__loc', 'document.location': '__loc', 'self.location': '__loc', 'globalThis.location': '__loc', parent: '__par', 'window.parent': '__par', 'self.parent': '__par', 'parent.location': '__par.__loc', 'window.parent.location': '__par.__loc',
  top: '__top', 'window.top': '__top', 'self.top': '__top', 'top.location': '__top.__loc', 'window.top.location': '__top.__loc', frameElement: '__fe', 'window.frameElement': '__fe', 'window.open': '__open', open: '__open', 'document.baseURI': '__url', 'document.URL': '__url', 'document.referrer': '""' };
function touch(code, file, module) {
  let ast; const opt = { ecmaVersion: 'latest', allowReturnOutsideFunction: true, allowHashBang: true };
  try { ast = acorn.parse(code, { ...opt, sourceType: module ? 'module' : 'script' }); } catch (e) { warn('읽지 못한 코드', file, e.message); return code; }
  const s = new MagicString(code); let n = 0;
  walk.full(ast, x => {
    if (x.type === 'ImportExpression') { s.overwrite(x.start, x.source.start, `__imp(${JSON.stringify(file)},`); n++; }
    else if (x.type === 'CallExpression' && x.callee.type === 'MemberExpression' && !x.callee.computed && x.callee.property.name === 'postMessage' && x.arguments.length > 1 && !(x.callee.object.type === 'Identifier' && x.callee.object.name === 'self') && !['ArrayExpression', 'ObjectExpression'].includes(x.arguments[1].type)) { s.overwrite(x.start, x.arguments[0].start, `__pm(${code.slice(x.callee.object.start, x.callee.object.end)},`); n++; }
    else if (x.type === 'MemberExpression' && !x.computed && x.property.name === 'location' && x.object.type === 'MemberExpression' && !x.object.computed && ['contentWindow', 'defaultView', 'opener'].includes(x.object.property.name)) { s.overwrite(x.property.start, x.property.end, '__loc'); n++; }
    else if (x.type === 'MetaProperty' && x.meta.name === 'import') { s.overwrite(x.start, x.end, `({url:${JSON.stringify(BASE + file)}})`); n++; }
    else if (x.type === 'MemberExpression' && x.object.type === 'MemberExpression' && x.object.property.name === 'currentScript' && x.property.name === 'src') { s.overwrite(x.start, x.end, JSON.stringify(BASE + file)); n++; }
  });
  return n ? s.toString() : code;
}
// 여러 코드 파일이 함께 쓰는 이름(open, top 같은 함수를 게임이 따로 만든 경우)은 바꾸면 안 된다
const taken = new Set();
function declared(code) { try { for (const n of acorn.parse(code, { ecmaVersion: 'latest', sourceType: 'script', allowReturnOutsideFunction: true }).body) { if (n.type === 'FunctionDeclaration' || n.type === 'ClassDeclaration') taken.add(n.id.name); else if (n.type === 'VariableDeclaration') for (const d of n.declarations) if (d.id.type === 'Identifier') taken.add(d.id.name); else walk.full(d.id, x => { if (x.type === 'Identifier') taken.add(x.name); }); } } catch { } }
const isCode = c => { try { return acorn.parse(c, { ecmaVersion: 'latest', sourceType: 'script', allowReturnOutsideFunction: true }).body.length > 3; } catch { return false; } };
async function classic(code, file) {
  const r = await esbuild.transform(touch(code, file, false), { loader: 'js', target: TARGET, charset: 'utf8', legalComments: 'inline', define: Object.fromEntries(Object.entries(NAMES).filter(([k]) => k.includes('.') || !taken.has(k))), logLevel: 'silent' });
  for (const w of r.warnings) if (!/equals-negative-zero|duplicate-case|duplicate-object-key|assign-to-constant/.test(w.id)) warn(file, w.text, w.location ? w.location.lineText.slice(0, 100) : '');
  return r.code;
}
// 한 화면의 모듈 코드 전부와, 나중에 불러 쓰는 모듈까지 한 덩어리로 묶는다
async function bundle(entries, imports, lazy, page) {
  const inline = new Map(entries.map((e, i) => [`pk-entry-${i}.js`, e]));
  const where = (spec, from) => { const m = imports[spec] || Object.keys(imports).filter(k => k.endsWith('/') && spec.startsWith(k)).map(k => imports[k] + spec.slice(k.length))[0]; return local(m ? page : from, m || spec) || (m ? null : local(page, spec)); };
  // 나중에 부를 모듈의 차림표를 맨 먼저 걸어 둔다
  if (lazy.length) inline.set('pk-lazy.js', { file: page, code: `window.__mods={${lazy.map(f => `${JSON.stringify(f)}:()=>pkload(${JSON.stringify('pk:' + f)})`).join(',')}};` });
  const main = [...inline.keys()].sort((a, b) => (b === 'pk-lazy.js') - (a === 'pk-lazy.js')).map(k => `import ${JSON.stringify('pk:' + k)};`).join('\n');
  const r = await esbuild.build({
    stdin: { contents: main, resolveDir: root, sourcefile: 'pk-main.js', loader: 'js' }, bundle: true, write: false, format: 'esm', target: TARGET, charset: 'utf8', legalComments: 'inline', define: NAMES, logLevel: 'silent', supported: { 'top-level-await': true },
    plugins: [{ name: 'pk', setup(b) {
      b.onResolve({ filter: /.*/ }, a => {
        if (a.path.startsWith('pk:')) return { path: a.path.slice(3), namespace: 'pk' };
        const from = a.namespace === 'pk' ? (inline.has(a.importer) ? inline.get(a.importer).file : a.importer) : page, f = where(a.path, from);
        if (!f) return { errors: [{ text: `모듈을 찾지 못함: ${a.path} (${from})` }] }; return { path: f, namespace: 'pk' };
      });
      b.onLoad({ filter: /.*/, namespace: 'pk' }, a => {
        const e = inline.get(a.path), code = e ? e.code : read(a.path); if (!e) used.add(a.path);
        if (/\.json$/.test(a.path)) return { contents: code, loader: 'json' }; if (/\.css$/.test(a.path)) return { contents: code, loader: 'css' };
        return { contents: a.path === 'pk-lazy.js' ? code.replace(/pkload\(/g, 'import(') : touch(code, e ? e.file : a.path, true), loader: 'js' };
      });
    } }]
  });
  for (const w of r.warnings) if (!/equals-negative-zero|duplicate-case|duplicate-object-key/.test(w.id)) warn(page, w.text);
  const code = r.outputFiles[0].text; return /^\s*(for\s+)?await\b|[^.\w$]await\s/m.test(code) && hasTopAwait(code) ? `(async()=>{${code}\n})().catch(e=>{setTimeout(()=>{throw e})});` : `(()=>{${code}\n})();`;
}
function hasTopAwait(code) { let top = false; const a = acorn.parse(code, { ecmaVersion: 'latest', sourceType: 'module' }); const go = (n, fn) => { if (!n || typeof n !== 'object') return; if (Array.isArray(n)) return n.forEach(x => go(x, fn)); if (!n.type) return; if (!fn && (n.type === 'AwaitExpression' || (n.type === 'ForOfStatement' && n.await))) top = true; const f = fn || /Function/.test(n.type); for (const k in n) if (k !== 'type' && k !== 'start' && k !== 'end') go(n[k], f); }; go(a.body, false); return top; }

// ── 모양 ────────────────────────────────────────
async function css(text, from) {
  text = text.replace(/@import\s+(?:url\()?["']?([^"')]+)["']?\)?[^;]*;/g, (m, u) => { fontUrls.add(u); return ''; });
  // 한 화면이 곧 액자 크기라서 주소창 높이를 따로 셈할 필요가 없다. 옛 엔진이 모르는 dvh·svh·lvh 를 vh 로 적는다
  text = text.replace(/([\d.])(?:d|s|l)v(h|w|min|max)\b/g, '$1v$2');
  text = text.replace(/url\(\s*(["']?)([^"')]+)\1\s*\)/g, (m, q, u) => { const f = local(from, u); if (!f) { if (/^https?:/.test(u)) warn('바깥 그림', u); return m; } keep(f); return `url("@@F:${f}@@")`; });
  try { return (await esbuild.transform(text, { loader: 'css', target: TARGET, charset: 'utf8', logLevel: 'silent' })).code; } catch (e) { warn('모양 코드를 읽지 못함', from, e.message.split('\n')[1]); return text; }
}
const fontUrls = new Set();
function keep(f) { used.add(f); if (!files.has(f)) files.set(f, TEXTY.test(f) && !/\.svg$/.test(f) ? read(f) : fs.readFileSync(src.get(f))); }

// ── 화면(HTML) ───────────────────────────────────
const TAG = /<!--[\s\S]*?-->|<script\b((?:[^>"']|"[^"]*"|'[^']*')*)>([\s\S]*?)<\/script\s*>|<style\b((?:[^>"']|"[^"]*"|'[^']*')*)>([\s\S]*?)<\/style\s*>|<([a-zA-Z][\w:-]*)((?:[^>"']|"[^"]*"|'[^']*')*)>/g;
const attr = (a, k) => { const m = new RegExp(`(?:^|\\s)${k}\\s*=\\s*(?:"([^"]*)"|'([^']*)'|([^\\s"'>]+))`, 'i').exec(a); return m ? m[1] ?? m[2] ?? m[3] : new RegExp(`(?:^|\\s)${k}(?=\\s|$)`, 'i').test(a) ? '' : null; };
const pages = [], pagesSeen = new Set(); let title = '', viewport = '', theme = '', icon = '', setsLang = false, gl = false;
async function page(name) {
  if (pagesSeen.has(name)) return; pagesSeen.add(name); used.add(name);
  const html = read(name), out = [], late = [], mods = []; let at = 0, imports = {}, m; TAG.lastIndex = 0;
  const jobs = [];
  while ((m = TAG.exec(html))) {
    out.push(html.slice(at, m.index)); at = TAG.lastIndex; const slot = out.length; out.push('');
    if (m[0].startsWith('<!--')) { out[slot] = ''; continue; }
    if (m[1] !== undefined) { // <script>
      const a = m[1], c = m[2], s = attr(a, 'src'), t = (attr(a, 'type') || '').toLowerCase(), extra = [...a.matchAll(/\s(id|class|data-[\w-]+)\s*=\s*("[^"]*"|'[^']*')/g)].map(x => x[0]).join('');
      if (s === null ? c.length < 3500 && !t && (/arcade\/region\.js/.test(c) && /document\.write/.test(c) || /reopenPage\s*=\s*function/.test(c)) : /arcade\/region\.js/.test(s)) continue;  // 나라를 가리는 코드와, 못 받은 파일을 다시 받는 코드
      if (t === 'importmap') { const im = JSON.parse(c).imports || {}; imports = { ...imports, ...im }; continue; }
      if (t === 'module') { if (s !== null) { const f = local(name, s); if (!f) { warn('바깥 모듈', s); continue; } used.add(f); mods.push({ file: f, code: read(f) }); } else mods.push({ file: name, code: c }); continue; }
      if (t === 'text/plain' && c.length > 2000 && isCode(c)) { out[slot] = `<script${a}>${(await classic(c, name)).replace(/<\/script/gi, '<\\/script').replace(/<!--/g, '<\\!--')}</script>`; continue; }  // 글 칸에 넣어 두었다가 나중에 돌리는 코드
      if (t && !/^(text|application)\/(javascript|ecmascript)$/.test(t)) { out[slot] = m[0]; continue; }     // 자료 칸
      if (s !== null) {
        const f = local(name, s); if (!f) { warn('바깥 코드', s); continue; }
        used.add(f); if (!files.has(f)) files.set(f, await classic(read(f), f));
        const tag = `<script${extra} data-from="${f}">@@S:${f}@@</script>`; if (attr(a, 'defer') !== null) late.push(tag); else out[slot] = tag; continue;
      }
      out[slot] = `<script${extra}>${(await classic(c, name)).replace(/<\/script/gi, '<\\/script').replace(/<!--/g, '<\\!--')}</script>`; continue;
    }
    if (m[3] !== undefined) { out[slot] = `<style${m[3]}>${await css(m[4], name)}</style>`; continue; }
    const el = m[5].toLowerCase(); let a = m[6];
    if (el === 'meta') {
      const k = (attr(a, 'property') || attr(a, 'name') || '').toLowerCase();
      if (['robots', 'google-site-verification'].includes(k)) continue;
      // 링크를 보낼 때 뜨는 소개 칸. 게임이 말을 바꿔 적으려고 찾으므로 칸은 두고 주소만 비운다
      if (/^(og|twitter|article|fb):/.test(k)) { out[slot] = /https?:/.test(attr(a, 'content') || '') ? `<meta${a.replace(/(\scontent\s*=\s*)("[^"]*"|'[^']*')/i, '$1""')}>` : m[0]; continue; }
      if (name === 'index.html' && k === 'viewport') viewport = attr(a, 'content'); if (name === 'index.html' && k === 'theme-color' && !theme) theme = attr(a, 'content');
      out[slot] = m[0]; continue;
    }
    if (el === 'link') {
      const rel = (attr(a, 'rel') || '').toLowerCase(), h = attr(a, 'href') || '';
      if (/stylesheet/.test(rel) || (/preload/.test(rel) && attr(a, 'as') === 'style')) {
        const f = local(name, h); if (f) { used.add(f); out[slot] = `<style data-from="${f}">${await css(read(f), f)}</style>`; }
        else if (wanted(h)) { fontUrls.add(h); out[slot] = `<style${attr(a, 'id') ? ` id="${attr(a, 'id')}"` : ''}>@@FONTS@@</style>`; } else warn('바깥 모양 파일', h);
      } else if (/icon/.test(rel) && !/apple/.test(rel) && name === 'index.html') { const f = local(name, h) || (h.startsWith('data:') ? h : null); if (f && (!icon || /32|svg/.test(h))) icon = f; }
      continue;   // 미리 받기·표준 주소 같은 나머지 줄은 파일 안에서 할 일이 없다
    }
    if (el === 'base') { warn('<base>', a); continue; }
    a = a.replace(/(\s)(src|poster|href|xlink:href)(\s*=\s*)("([^"]*)"|'([^']*)'|([^\s"'>]+))/gi, (x, sp, k, eq, q, d, s1, u) => {
      const v = d ?? s1 ?? u, lk = k.toLowerCase(); if (el === 'a' || el === 'area' || (lk === 'href' && !['image', 'use'].includes(el))) return x;
      const f = local(name, v); if (!f) { if (/^https?:/.test(v)) warn('바깥 자료', el, v); return x; }
      if (el === 'iframe') { need.add(f); return `${sp}data-pk-src="${v}"`; } keep(f); return `${sp}${k}="@@F:${f}@@"`;
    });
    if (/\ssrcset\s*=/i.test(a)) a = a.replace(/(\ssrcset\s*=\s*)("([^"]*)"|'([^']*)')/gi, (x, k, q, d, s1) => k + '"' + (d ?? s1).split(/,\s+/).map(c => { const [u, ...r] = c.trim().split(/\s+/), f = local(name, u); if (!f) return c; keep(f); return [`@@F:${f}@@`, ...r].join(' '); }).join(', ') + '"');
    if (/\son\w+\s*=/i.test(a)) a = a.replace(/(\son\w+\s*=\s*)("([^"]*)"|'([^']*)')/gi, (x, k, q, d, s1) => { const c = (d ?? s1).replace(/(?<![\w$.])(?:window\.|document\.)?location\b/g, '__loc'); return k + (d !== undefined ? `"${c}"` : `'${c}'`); });
    if (/\sstyle\s*=/i.test(a)) a = a.replace(/url\(\s*(&quot;|["']?)([^"')&]+)\1\s*\)/g, (x, q, u) => { const f = local(name, u); if (!f) return x; keep(f); return `url(@@F:${f}@@)`; }).replace(/(style\s*=\s*["'][^"']*)/gi, x => x.replace(/([\d.])(?:d|s|l)v(h|w)\b/g, '$1v$2'));
    if (el === 'html' && name === 'index.html' && !viewport) { /* 언어는 게임이 스스로 정한다 */ }
    out[slot] = `<${m[5]}${a}>`;
  }
  out.push(html.slice(at));
  let h = out.join('');
  const lazy = lazyMods(name);
  if (mods.length || lazy.length) { const code = await bundle(mods, imports, lazy, name), f = `pk-mod/${name}.js`; files.set(f, code); late.push(`<script data-from="${f}">@@S:${f}@@</script>`); }
  // 미룬 코드는 원래 순서대로 문서 맨 끝에 둔다
  const e = h.toLowerCase().lastIndexOf('</body>'); h = e < 0 ? h + late.join('\n') : h.slice(0, e) + late.join('\n') + '\n' + h.slice(e);
  if (name === 'index.html') title = (/<title[^>]*>([^<]*)<\/title>/i.exec(html) || [0, id])[1].trim();
  pages.push([name, h]);
}
const need = new Set();
// 코드 도중에 import() 로 부르는 저장소 안의 모듈
const lazyMods = name => (conf.lazy || []).filter(x => !x.page || x.page === name).map(x => x.file || x);

// ── 묶기 ────────────────────────────────────────
console.log('■', id);
const list = [...src.keys()].filter(f => !skip.test(f));
for (const f of list) if (/\.js$/.test(f)) declared(fs.readFileSync(src.get(f), 'utf8')); else if (/\.html$/.test(f)) for (const m of fs.readFileSync(src.get(f), 'utf8').matchAll(/<script>([\s\S]*?)<\/script>/g)) declared(m[1]);
{ const hit = ['location', 'parent', 'top', 'open', 'frameElement'].filter(k => taken.has(k)); if (hit.length) log('게임이 따로 만든 이름이라 그대로 둠', hit.join(' ')); }
const htmls = conf.pages || list.filter(f => f.endsWith('.html'));
for (const f of ['index.html', ...htmls.filter(x => x !== 'index.html')]) await page(f);
for (const f of need) if (!pagesSeen.has(f)) await page(f);
// 코드에서 이름으로 부르는 나머지 자료(소리·그림·번역 등)
let rest = list.filter(f => !used.has(f) && !f.endsWith('.html')), codeText = [...src.keys()].filter(f => /\.(html|js|mjs|css|json)$/.test(f) && !skip.test(f)).map(f => fs.readFileSync(src.get(f), 'utf8').replace(DATA, '').replace(/<meta\b[^>]*>/gi, '')).join('\n');
for (const f of src.keys()) if (/(^|\/)(THIRD-PARTY|CREDITS|LICENSE|COPYING|[\w-]*(OFL|LICENSE|licen[sc]e|credits))[^/]*$/i.test(f) && !/\.(js|html)$/.test(f) && !/(^|\/)(tests?|tools|node_modules)\//.test(f)) { used.add(f); files.set(f, fs.readFileSync(src.get(f), 'utf8')); }
// 'assets/소리-' + 번호 + '.mp3' 처럼 이름을 이어 붙여 부르는 것도 앞토막으로 찾는다
const bits = [...new Set((codeText.match(/["'`][^"'`\n$]{4,90}(?=["'`$])/g) || []).map(s => s.slice(1).replace(/^\.\//, '')))].filter(s => /^[\w./-]+$/.test(s));
const joined = f => { const b = f.lastIndexOf('/') + 1; return bits.some(s => (s.length >= b + 3 && s.length < f.length && f.startsWith(s) && /[-_/\d]$/.test(s)) || (!s.includes('/') && s.length >= 5 && s.length < f.length - b && f.slice(b).startsWith(s) && /[-_]$/.test(s))); };
const unused = [];
for (const f of [...rest, ...(conf.also || [])]) {
  if (files.has(f)) continue; const b = path.posix.basename(f), stem = b.replace(/\.\w+$/, ''), named = codeText.includes(b) || (conf.keep && new RegExp(conf.keep).test(f)) || joined(f) || (/^[\w-]+$/.test(stem) && new RegExp(`["'\`/]${stem}["'\`.]`).test(codeText));
  if (!named || /(apple-touch-icon|favicon|touch-icon)/i.test(b)) { unused.push(f); continue; }
  if (/\.(js|mjs)$/.test(f)) files.set(f, await classic(read(f), f)); else keep(f);
}
const all = codeText.replace(/[A-Za-z0-9+/=]{400,}/g, ''), own = [...src.keys()].filter(f => /\.(html|js|mjs)$/.test(f) && !skip.test(f) && !/(locale|messages|i18n|lang|\/(ja|en|zh[\w-]*)\.)/i.test(f)).map(f => fs.readFileSync(src.get(f), 'utf8').replace(DATA, '')).join('\n');
let fonts = { css: '', bytes: 0 };
if (fontUrls.size) { fonts = await embed([...fontUrls], all, conf.han ? own : '', (k, b) => files.set(k, b), conf); log('글꼴', [...fontUrls].length, '묶음', Math.round(fonts.bytes / 1024) + 'K'); }
// 코드가 도중에 붙이는 글꼴 줄
const sheets = {};
for (const u of new Set((codeText.match(/https:\/\/fonts\.googleapis\.com\/css2[^\s"'`<>\\)]+/g) || []))) if (!fontUrls.has(u) && wanted(u)) { const r = await embed([u], all, conf.han ? own : '', (k, b) => files.set(k, b), conf), k = `pk-css/${Object.keys(sheets).length}.css`; files.set(k, r.css); sheets[u] = k; log('코드가 붙이는 글꼴', Math.round(r.bytes / 1024) + 'K'); }
for (const [n, h] of pages) files.set(n, h.replace(/@@FONTS@@/g, () => fonts.css));
setsLang = /documentElement\.lang\s*=|documentElement\.setAttribute\(\s*["']lang/.test(all); gl = /webgl|WebGLRenderer/i.test(all);

// 어느 것도 바깥을 가리키지 않는지
for (const [f, c] of files) if (typeof c === 'string') for (const u of new Set((c.replace(DATA, '').match(/https?:\/\/[^\s"'`)<>\\]+/g) || []).filter(u => !/w3\.org|github\.io|threejs\.org|github\.com|mozilla\.org|opensource\.org|creativecommons|wikipedia|jcgt\.org|khronos|blog\.|doi\.org|\.pdf|arxiv|shadertoy|stackoverflow|goo\.gl|mrdoob|clicktorelease|learnopengl|casual-effects|iquilezles|unrealengine|seblagarde|graphics|adobe|google\.com\/patents|codepen|jsfiddle|discourse|en\./i.test(u)))) log('바깥 주소', f, u.slice(0, 110));

const W = JSON.parse(fs.readFileSync(`${HERE}/words.json`, 'utf8')), ART = { face: fs.readFileSync(`${HERE}/face.svg`, 'utf8').trim() };
const set = { id, title, at, base: BASE, start: conf.start || '', sheets, langs: setsLang, gl, words: W, links: { site: `${SITE}/arcade/`, mail: 'mailto:aaffffffffff123@gmail.com', shop: 'https://github.com/aaffffffffff123-lang/arcade/releases/tag/rental' } };
const hasFace = /github\.io\/arcade\//.test(files.get('index.html')) && !conf.face;
const json = o => JSON.stringify(o).replace(/</g, '\\u003c'), tame = s => s.replace(/<\/(script)/gi, '<\\/$1').replace(/<!--/g, '<\\!--');
let iconUri = icon.startsWith('data:') ? icon : icon ? `data:${/svg$/.test(icon) ? 'image/svg+xml' : /ico$/.test(icon) ? 'image/x-icon' : /webp$/.test(icon) ? 'image/webp' : 'image/png'};base64,${fs.readFileSync(src.get(icon)).toString('base64')}` : 'data:image/svg+xml;base64,' + Buffer.from(ART.face).toString('base64');
let shell = fs.readFileSync(`${HERE}/shell.html`, 'utf8');
const fill = { TITLE: title.replace(/&(?!\w+;)/g, '&amp;'), VIEWPORT: viewport || 'width=device-width,initial-scale=1', THEME: theme ? `<meta name="theme-color" content="${theme}">` : '', ICON: iconUri, FACE: ART.face, CORNER: hasFace ? '' : `<button id="pk-face" type="button" aria-label="혐규오락실"${conf.face ? ` class="${conf.face}"` : ''}>${ART.face}</button>`, SET: json(set),
  CSS: fs.readFileSync(`${HERE}/shell.css`, 'utf8').trim(), INNER: tame(fs.readFileSync(`${HERE}/inner.js`, 'utf8').trim()), SHELL: tame(fs.readFileSync(`${HERE}/shell.js`, 'utf8').trim()), REPORT: tame(fs.readFileSync(path.join(HERE, '../../rental/report.js'), 'utf8').trim()), WORDS: json(Object.fromEntries(Object.entries(W).map(([k, v]) => [k, { wait: v.wait, old: v.old, cut: v.cut }]))),
  FILES: [...files].map(([k, v]) => typeof v === 'string' ? `<script type="application/json" data-f="${k}">${json(v)}</script>` : `<script type="text/plain" data-f="${k}">${v.toString('base64')}</script>`).join('\n') };
shell = shell.replace(/\{\{(\w+)\}\}/g, (m, k) => { if (!(k in fill)) throw new Error(k); return fill[k]; });
fs.writeFileSync(outFile, shell);
const size = [...files].map(([k, v]) => [k, typeof v === 'string' ? Buffer.byteLength(v) : Math.round(v.length * 4 / 3)]).sort((a, b) => b[1] - a[1]);
log(`파일 ${files.size}개 · 큰 것 ${size.slice(0, 5).map(([k, n]) => `${k} ${Math.round(n / 1024)}K`).join(', ')}`); if (unused.length) log('안 넣은 것', unused.join(' '));
console.log('  →', path.basename(outFile), (fs.statSync(outFile).size / 1048576).toFixed(2) + ' MB');
