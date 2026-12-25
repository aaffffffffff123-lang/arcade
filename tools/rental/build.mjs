// 대여점에 놓을 파일을 만들어 깃허브 릴리스(rental)에 올린다. 게임을 고치면 그 게임만 다시 묶는다.
//
//   node build.mjs                  바뀐 게임만 (깃허브 액션이 여섯 시간마다 돌린다: .github/workflows/rental.yml)
//   node build.mjs whale jine       이 게임들만
//   node build.mjs --all            전부
//   node build.mjs --dry            만들어 보기만 하고 안 올린다
//
// 새로 묶은 파일은 크롬으로 열어 보고(check.mjs) 문제가 없을 때만 바꿔 올린다. 문제가 있으면 전에 올린 파일이 그대로 남는다.
// 릴리스를 처음 만드는 것은 사람이 한다: Actions → 대여점 파일 → Run workflow. 그 전에는 예약으로 돌아도 아무것도 하지 않는다.
// 새 게임을 넣을 때: 오락실 목록에 넣고 → arcade/rental/packs.js 에 한 줄 → rental/packs/<id>.webp 팩 그림. 묶는 방법이 유별나면 games.json 에 적는다.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { fileURLToPath } from 'node:url';
import { check } from './check.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url)), ARCADE = path.resolve(HERE, '../..'), OWNER = 'aaffffffffff123-lang', REPO = `${OWNER}/arcade`, TAG = 'rental';
const args = process.argv.slice(2), dry = args.includes('--dry'), all = args.includes('--all'), only = args.filter(a => !a.startsWith('--') && a);
const exec = promisify(execFile), run = async (c, a, o = {}) => (await exec(c, a, { encoding: 'utf8', maxBuffer: 1 << 28, ...o })).stdout, there = async () => { try { await run('gh', ['release', 'view', TAG, '-R', REPO]); return true; } catch { return false; } };
const OUT = path.join(os.tmpdir(), 'rental-out'), SRC = path.join(os.tmpdir(), 'rental-src'); for (const d of [OUT, SRC]) { fs.rmSync(d, { recursive: true, force: true }); fs.mkdirSync(d, { recursive: true }); }
const sum = list => { const h = crypto.createHash('sha256'); for (const f of list) h.update(path.basename(f) + '\0').update(fs.readFileSync(f)); return h.digest('hex').slice(0, 16); };
const packs = (0, eval)(`(()=>{const window={};${fs.readFileSync(path.join(ARCADE, 'rental/packs.js'), 'utf8')};return window.RENTAL_PACKS})()`);

if (process.env.GITHUB_EVENT_NAME === 'schedule' && !await there()) { console.log('릴리스가 아직 없습니다. Actions → 대여점 파일 → Run workflow 로 처음 한 번을 돌리면 그때부터 예약으로도 돕니다.'); process.exit(); }

// 전에 올린 것이 어느 커밋으로 묶은 것인지
let had = {}; try { await run('gh', ['release', 'download', TAG, '-R', REPO, '-p', 'packs.json', '-O', path.join(OUT, 'packs.json')]); had = JSON.parse(fs.readFileSync(path.join(OUT, 'packs.json'), 'utf8')); } catch { console.log('올린 적 없음'); }
const tool = sum(['pack.mjs', 'fonts.mjs', 'inner.js', 'shell.js', 'shell.css', 'shell.html', 'words.json', 'face.svg', 'package-lock.json'].map(f => path.join(HERE, f))), toolBlock = sum(['block-puzzle.py', 'lower.cjs', 'package-lock.json'].map(f => path.join(HERE, f)));
const conf = JSON.parse(fs.readFileSync(path.join(HERE, 'games.json'), 'utf8')), now = { ...had }, up = [], failed = [];
// 릴리스 화면에 보이는 글. 파일의 「다른 게임 받기」가 이 화면을 연다
const names = (0, eval)(`(()=>{${fs.readFileSync(path.join(ARCADE, 'messages.js'), 'utf8')};return arcadeMessages})()`), link = f => `https://github.com/${REPO}/releases/download/${TAG}/${f}.html`, notes = path.join(OUT, 'release.md');
fs.writeFileSync(notes, `### [租碟店文件 · 대여점 파일 · Shop file](${link('rental-shop')})

在租碟店文件里可以看着图片选游戏。每个游戏是一个文件，下载一次，以后没有网也能玩。

- 安卓：点下载好的文件，用浏览器打开。
- iPhone · iPad：先装免费的 [Documents](https://apps.apple.com/app/id364901807)，再用它打开下载好的文件。
- 电脑：双击下载好的文件。

| 游戏 | 게임 | Game |
|---|---|---|
${packs.map(({ id }) => `| [${names['zh-Hans']['game.' + id]}](${link(id)}) | [${names.ko['game.' + id]}](${link(id)}) | [${names.en['game.' + id]}](${link(id)}) |`).join('\n')}
`);
let made; const ensure = () => made ||= there().then(ok => ok || run('gh', ['release', 'create', TAG, '-R', REPO, '--title', '혐규대여점 / Hyeomgyu 租碟店', '--notes-file', notes, '--latest=false']));
const send = async file => { if (dry) return; await ensure(); await run('gh', ['release', 'upload', TAG, '-R', REPO, '--clobber', file]); };

async function one(id) {
  const block = id === 'block-puzzle'; let commit = '';
  try {
    commit = (await run('git', ['ls-remote', `https://github.com/${OWNER}/${id}.git`, 'HEAD'])).slice(0, 12); const key = block ? toolBlock : tool + crypto.createHash('sha256').update(JSON.stringify(conf[id] || {})).digest('hex').slice(0, 6);
    if (!all && !only.length && had[id] && had[id].commit === commit && had[id].tool === key) return;
    const src = path.join(SRC, id), out = path.join(OUT, `${id}.html`); await run('git', ['clone', '-q', '--depth', '1', `https://github.com/${OWNER}/${id}.git`, src]);
    const said = await run(block ? 'python3' : 'node', block ? [path.join(HERE, 'block-puzzle.py'), src, out] : [path.join(HERE, 'pack.mjs'), id, src, out], { cwd: HERE });
    let bad = await check(out, { block }); if (bad.length) bad = await check(out, { block }); // 느린 컴퓨터에서 덜 떴을 수도 있으니 한 번 더 본다
    if (bad.length) throw new Error(bad.join('\n     '));
    await send(out); now[id] = { commit, tool: key, bytes: fs.statSync(out).size, at: new Date().toISOString() }; up.push(id); fs.rmSync(src, { recursive: true, force: true }); console.log(`${said.trim()}\n  ✓ ${id} ${dry ? '묶음' : '올림'}`);
  } catch (e) { failed.push(id); const why = String(e.stderr || e.message); console.log(`✗ ${id} ${commit} — 전에 올린 파일을 그대로 둡니다\n     ${why.slice(0, 1500)}`); now[id] = { ...(had[id] || {}), failed: { commit, why: why.slice(0, 300) } }; }
}
const line = packs.map(p => p.id).filter(id => !only.length || only.includes(id)); await Promise.all([0, 1].map(async () => { while (line.length) await one(line.shift()); }));

// 대여점 파일
const shop = sum(['shop.mjs', 'fonts.mjs'].map(f => path.join(HERE, f)).concat(['rental/index.html', 'rental/packs.js', 'messages.js', 'game-i18n.js', 'assets/face.webp', 'assets/face-christmas.webp'].map(f => path.join(ARCADE, f)), fs.readdirSync(path.join(ARCADE, 'rental/packs')).sort().map(f => path.join(ARCADE, 'rental/packs', f))));
if (all || only.includes('rental-shop') || (had['rental-shop'] || {}).tool !== shop) { const out = path.join(OUT, 'rental-shop.html'); console.log((await run('node', [path.join(HERE, 'shop.mjs'), ARCADE, out], { cwd: HERE })).trim()); await send(out); now['rental-shop'] = { tool: shop, bytes: fs.statSync(out).size, at: new Date().toISOString() }; up.push('rental-shop'); }

if (up.length || failed.length) { const f = path.join(OUT, 'packs.json'); fs.writeFileSync(f, JSON.stringify(now, null, 1)); await send(f); if (!dry) await run('gh', ['release', 'edit', TAG, '-R', REPO, '--notes-file', notes]); }
console.log(`새로 올림 ${up.length ? up.join(' ') : '없음'}${failed.length ? ` | 못 묶음 ${failed.join(' ')}` : ''}${dry ? ' (만들어 보기만 함: ' + OUT + ')' : ''}`);
if (failed.length) process.exitCode = 1;
