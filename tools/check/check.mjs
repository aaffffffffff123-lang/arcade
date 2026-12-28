// 오락실 게임을 폰 세로·가로·PC 크기로 열어 단추를 눌러 보고, 이상한 곳을 한 장으로 모은다. 쓰는 법은 README.md
//   node check.mjs                      오락실 목록의 게임 전부
//   node check.mjs forklift split       그 게임만
//   node check.mjs /작업폴더/forklift    올리기 전의 작업 폴더 (폴더 이름이 저장소 이름과 같아야 한다)
//   --sizes ph,land,pc,en,ja,zh   볼 화면 (ph 세로, land 가로, pc PC, en·ja·zh 세로 영어·일본어·중국어)      --quick  첫 화면과 시작 직후만
//   --work 폴더             받은 게임과 결과를 둘 곳 (없으면 임시 폴더)              --jobs 2 한꺼번에 몇 개
import { execFileSync, spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url)), ARCADE = path.resolve(HERE, '../..'), RENTAL = path.join(ARCADE, 'tools/rental');
const opt = { sizes: 'ph,land,pc,en,ja,zh', jobs: String(Math.max(1, Math.min(4, os.cpus().length))), work: path.join(os.tmpdir(), 'arcade-check') }, want = [];
for (let a = process.argv.slice(2); a.length;) { const x = a.shift(); if (x === '--quick') opt.quick = true; else if (x.startsWith('--')) opt[x.slice(2)] = a.shift(); else want.push(x); }
const GAMES = path.join(opt.work, 'games'), OUT = path.join(opt.work, 'out');
const say = (...a) => console.log(new Date().toLocaleTimeString('ko-KR', { hour12: false, timeZone: 'Asia/Seoul' }), ...a);

// ── 오락실 목록과 이름
const read = f => fs.readFileSync(path.join(ARCADE, f), 'utf8');
const names = Object.fromEntries([...read('messages.js').matchAll(/"game\.([\w-]+)":\s*"([^"]+)"/g)].reverse().map(m => [m[1], m[2]])); // 맨 앞(한국어)이 남는다
const all = [...read('index.html').matchAll(/\{\s*id:\s*'([\w-]+)',\s*url:\s*'https:\/\/([\w-]+)\.github\.io\/([\w.-]+)\//g)].map(m => ({ id: m[1], owner: m[2], repo: m[3], name: names[m[1]] || m[1] }));
const dirs = { arcade: ARCADE }, games = [];
for (const w of want.length ? want : all.map(g => g.id)) {
  const folder = /[\\/]/.test(w) || w === '.' ? path.resolve(w) : null, key = folder ? path.basename(folder) : w;
  const g = all.find(g => g.id === key || g.repo === key) || (folder && { id: key, repo: key, name: key });
  if (!g) { console.error('오락실 목록에 없는 게임:', w, '\n있는 것:', all.map(g => g.id).join(' ')); process.exit(1); }
  if (folder) dirs[g.repo] = folder;
  games.push(g);
}

// ── 준비: 크롬 조종 도구와 글꼴(대여점 도구와 같은 것을 쓴다), 게임 받기
if (!fs.existsSync(path.join(RENTAL, 'node_modules/playwright-core'))) { say('글꼴과 도구 받는 중'); execFileSync('npm', ['ci', '--no-audit', '--no-fund'], { cwd: RENTAL, stdio: ['ignore', 'ignore', 'inherit'] }); }
fs.mkdirSync(GAMES, { recursive: true });
fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(OUT, { recursive: true });
const git = (...a) => execFileSync('git', a, { stdio: ['ignore', 'pipe', 'pipe'] }).toString().trim();
const lost = [], at = {};
for (const g of games) {
  if (!dirs[g.repo]) {
    const d = path.join(GAMES, g.repo);
    for (let k = 0; k < 3 && !dirs[g.repo]; k++) try {
      if (fs.existsSync(path.join(d, '.git'))) { git('-C', d, 'fetch', '-q', '--depth', '1', 'origin', 'HEAD'); git('-C', d, 'reset', '-q', '--hard', 'FETCH_HEAD'); }
      else { fs.rmSync(d, { recursive: true, force: true }); git('clone', '-q', '--depth', '1', `https://github.com/${g.owner}/${g.repo}`, d); }
      dirs[g.repo] = d;
    } catch (e) { if (k === 2) lost.push(`${g.name}: 받지 못함 (${String(e.stderr || e.message).trim().split('\n').pop().slice(0, 100)})`); else await new Promise(r => setTimeout(r, 4000)); }
  }
  if (dirs[g.repo]) try { at[g.repo] = git('-C', dirs[g.repo], 'rev-parse', '--short', 'HEAD'); } catch { at[g.repo] = '-'; }
}
say(`게임 ${games.length - lost.length}개 준비됨`);

// ── 돌리기
const SIZE = { ph: ['ph', 'ko', '세로'], land: ['land', 'ko', '가로'], pc: ['pc', 'ko', 'PC'], en: ['ph', 'en', '영어'], ja: ['ph', 'ja', '일본어'], zh: ['ph', 'zh-Hans', '중국어'] };
const sizes = opt.sizes.split(',').filter(s => SIZE[s]), t0 = Date.now(), jobs = [];
for (const s of sizes) for (const g of games) if (dirs[g.repo]) jobs.push({ g, s });
const total = jobs.length;
let done = 0;
const run = ({ g, s }) => new Promise(ok => {
  const [size, lang] = SIZE[s], quick = !!opt.quick || !/^(ph|land)$/.test(s), budget = quick ? 90 : 240;
  const child = spawn(process.execPath, [path.join(HERE, 'crawl.cjs'), JSON.stringify({ repo: g.repo, dirs, out: OUT, size, lang, rental: RENTAL, budget, quick })], { stdio: ['ignore', 'ignore', 'pipe'], detached: true });
  let err = '';
  child.stderr.on('data', d => { err = (err + d).slice(-400); });
  const kill = setTimeout(() => { try { process.kill(-child.pid, 'SIGKILL'); } catch {} }, (budget + 300) * 1000);
  child.on('exit', () => { clearTimeout(kill); done++; if (!fs.existsSync(file(g, s))) lost.push(`${g.name} ${SIZE[s][2]}: 끝까지 못 돌림 ${err.trim().split('\n').pop().slice(0, 120)}`); if (done % 10 === 0 || done === total) say(`${done}/${total}`); ok(); });
});
const file = (g, s) => path.join(OUT, `${g.repo}-${SIZE[s][0]}-${SIZE[s][1]}.json`);
await Promise.all(Array.from({ length: +opt.jobs }, async () => { while (jobs.length) await run(jobs.shift()); }));

// ── 모으기. known.json 은 직접 보고 넘어가기로 한 것
const known = JSON.parse(fs.readFileSync(path.join(HERE, 'known.json'), 'utf8'));
const isKnown = (g, kind, what, more) => known.some(k => (k.game === '*' || k.game === g.repo) && (k.kind === '*' || k.kind === kind) && (!k.what || new RegExp(k.what).test(what)) && (!k.more || new RegExp(k.more).test(more)));
const found = new Map();
let passed = 0;
for (const g of games) for (const s of sizes) {
  if (!fs.existsSync(file(g, s))) continue;
  const r = JSON.parse(fs.readFileSync(file(g, s), 'utf8'));
  const add = (kind, what, more = '', where = '', shot = '') => {
    if (isKnown(g, kind, what, more)) { passed++; return; }
    const key = [g.repo, kind, what].join('|');
    if (!found.has(key)) found.set(key, { game: g.name, repo: g.repo, kind, what, more, where: `${SIZE[s][2]} · ${where}`, shot, sizes: new Set(), n: 0 });
    const f = found.get(key); f.sizes.add(SIZE[s][2]); f.n++;
  };
  for (const e of r.errors) add('오류', e, '', '실행 중');
  for (const m of r.missing) add('파일이 없음', m, '', '불러올 때');
  for (const d of r.dead) add('눌러도 반응이 없음', d.split(' → ')[1], '', d);
  for (const x of r.far) add('첫 화면에서 밀어야 시작 단추가 나옴', x, '', '첫 화면', r.states[0]?.shot);
  if (r.loud) add('앱을 내려도 소리가 남', r.loud.after.file ? '소리 파일' : `${r.loud.after.dB}dB`, `내리기 전 ${r.loud.before?.dB}dB`, '시작한 뒤');
  if (r.nostart) add('시작 단추를 못 찾음', '첫 화면', '', '첫 화면', r.states[0]?.shot);
  if (r.broke) lost.push(`${g.name} ${SIZE[s][2]}: ${r.broke}`);
  for (const st of r.states) {
    for (const b of st.bad) add(b.kind, b.what, b.more, st.label, st.shot);
    for (const h of st.hangul) add('다른 언어인데 한국어가 남음', h, '', st.label, st.shot);
  }
}

// ── 눈으로 볼 사진 모음: 그림 위에 겹친 글처럼 기계가 못 보는 것은 이걸로 본다
const { chromium } = createRequire(path.join(RENTAL, 'package.json'))('playwright-core');
const browser = await chromium.launch({ executablePath: process.env.CHROME || ['/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium', '/usr/bin/chromium-browser'].find(f => fs.existsSync(f)), args: ['--no-sandbox', '--allow-file-access-from-files'] });
const sheets = [];
const sheet = async (title, cells, cols, w, name) => {
  if (!cells.length) return;
  const html = path.join(OUT, name + '.html'), esc = s => s.replace(/[&<]/g, c => ({ '&': '&amp;', '<': '&lt;' })[c]);
  fs.writeFileSync(html, `<!doctype html><meta charset="utf-8"><style>body{margin:8px;font:600 13px/1.3 sans-serif;background:#fff;color:#111;width:max-content}h1{font-size:16px;margin:0 0 6px}main{display:grid;grid-template-columns:repeat(${cols},${w}px);gap:8px}img{display:block;width:${w}px;border:1px solid #bbb;box-sizing:border-box}p{margin:0 0 2px;height:17px;overflow:hidden}</style><h1>${esc(title)}</h1><main>${cells.map(c => `<div><p>${esc(c.label)}</p><img src="${encodeURI(c.shot)}"></div>`).join('')}</main>`);
  const p = await browser.newPage({ viewport: { width: cols * (w + 8) + 24, height: 600 } });
  await p.goto(pathToFileURL(html).href, { waitUntil: 'load' });
  await p.screenshot({ path: path.join(OUT, name + '.jpg'), type: 'jpeg', quality: 80, fullPage: true });
  await p.close(); fs.rmSync(html); sheets.push(name + '.jpg');
};
const GRID = { ph: [10, 190, 20], en: [10, 190, 20], ja: [10, 190, 20], zh: [10, 190, 20], land: [4, 440, 24], pc: [4, 460, 24] };
for (const s of sizes) {
  const cells = [];
  for (const g of games) if (fs.existsSync(file(g, s))) { const r = JSON.parse(fs.readFileSync(file(g, s), 'utf8')), st = r.states; for (const x of [st[0], st.find(x => /9초/.test(x.label))]) if (x) cells.push({ label: g.name, shot: x.shot }); }
  const [cols, w, per] = GRID[s];
  for (let i = 0; i * per < cells.length; i++) await sheet(`${SIZE[s][2]} · 첫 화면과 시작 9초 뒤`, cells.slice(i * per, (i + 1) * per), cols, w, `sheet-${s}-${i + 1}`);
}
const flagged = [...found.values()].filter(f => f.shot).filter((f, i, a) => a.findIndex(x => x.shot === f.shot) === i);
for (const [k, test, cols, w, per] of [['tall', f => /-ph-/.test(f.shot), 5, 370, 5], ['wide', f => !/-ph-/.test(f.shot), 2, 780, 6]]) {
  const c = flagged.filter(test).map(f => ({ label: `${f.game} · ${f.kind}: ${f.what}`, shot: f.shot }));
  for (let i = 0; i * per < c.length; i++) await sheet('걸린 화면', c.slice(i * per, (i + 1) * per), cols, w, `found-${k}-${i + 1}`);
}
await browser.close();

// ── 한 장
const L = [`오락실 게임 검사 · ${new Date().toLocaleString('ko-KR', { timeZone: 'Asia/Seoul', dateStyle: 'medium', timeStyle: 'short' })} · 게임 ${games.length}개 · ${sizes.map(s => SIZE[s][2]).join(', ')} · ${Math.round((Date.now() - t0) / 60000)}분`, ''];
const list = [...found.values()].map(f => ({ ...f, sizes: [...f.sizes] }));
L.push(list.length ? `걸린 것 ${list.length}` : '걸린 것 없음');
for (const g of games) { const m = list.filter(f => f.repo === g.repo); if (!m.length) continue; L.push('', `■ ${g.name} (${g.repo} ${at[g.repo]})`); for (const f of m) L.push(`  - ${f.kind} 「${f.what}」${f.more ? ' ' + f.more : ''} [${f.sizes.join(', ')}] ${f.where.split(' · ').slice(1).join(' · ')}${f.shot ? ' → ' + f.shot : ''}`); }
if (lost.length) L.push('', '못 돌린 것', ...lost.map(x => '  - ' + x));
L.push('', `known.json 으로 넘긴 것 ${passed}번`, `사진과 결과: ${OUT}`, `먼저 볼 것: ${sheets.filter(x => x.startsWith('found')).join(' ') || '없음'}`, `전체 모음: ${sheets.filter(x => x.startsWith('sheet')).join(' ')}`);
fs.writeFileSync(path.join(OUT, 'report.txt'), L.join('\n') + '\n');
fs.writeFileSync(path.join(OUT, 'report.json'), JSON.stringify({ at, found: list, lost, sheets }, null, 1));
console.log('\n' + L.join('\n'));
