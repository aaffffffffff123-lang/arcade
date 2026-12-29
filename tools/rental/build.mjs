// 대여점에 놓을 파일을 만들어 깃허브 릴리스(rental)에 올린다. 게임을 고치면 그 게임만 다시 묶는다.
//
//   node build.mjs                  바뀐 게임만 (깃허브 액션이 여섯 시간마다 돌린다: .github/workflows/rental.yml)
//   node build.mjs whale jine       이 게임들만
//   node build.mjs --all            전부
//   node build.mjs --dry            만들어 보기만 하고 안 올린다 (rental/ 안의 진열장 파일은 고쳐 놓지만 커밋하지 않는다)
//
// 새로 묶은 파일은 크롬으로 열어 보고(check.mjs) 문제가 없을 때만 바꿔 올린다. 문제가 있으면 전에 올린 파일이 그대로 남는다.
// 끝으로 게임을 전부 넣은 대여점 파일(rental-shop.html, shop.mjs)을 만든다. 게임이 하나라도 새로 올라갔거나 진열장이 바뀌었으면 다시 묶는다.
// 릴리스를 처음 만드는 것은 사람이 한다: Actions → 대여점 파일 → Run workflow. 그 전에는 예약으로 돌아도 아무것도 하지 않는다.
// 오락실 목록(arcade/index.html 의 GAMES)에 새 게임이 들어오면 파일을 묶어 올리고, 팩 그림을 그려(art.mjs) 진열장(rental/packs.js)에 놓고 커밋한다. 목록에서 빠진 게임은 진열장에서도 뺀다.
// 묶는 방법이 유별난 게임은 games.json 에 적는다.
// 다 묶은 뒤 aaffffffffff123-lang.github.io 저장소의 「대여점 파일 옮기기」(files.yml)를 한 번 돌리면 사이트에도 새 파일이 놓인다. 그 전까지는 다운로드 단추가 릴리스에서 받게 한다(rental/latest.json).
// 업데이트 날짜: 게임 파일이 바뀐 커밋의 시각을 packs.js 의 at 에 적는다. 무엇을 고쳤는지는 사람이 rental/updates.js 에 적고, 거기 적은 시각이 더 나중이면 그것이 날짜가 된다.
//
// 지메일이 막는 파일: <script> 가 열리고 1000자 안에 Math.random 이 나오면 바이러스로 잘못 알고 메일을 통째로 돌려보낸다(2026-12-29 지게차 연수원에서 확인).
// 그런 파일이 생기면 묶을 때 알려 준다. 고치는 방법: 그 게임의 js 파일에서 난수를 쓰는 함수를 뒤로 옮긴다.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { fileURLToPath } from 'node:url';
import { check, checkShop } from './check.mjs';
import { art } from './art.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url)), ARCADE = path.resolve(HERE, '../..'), OWNER = 'aaffffffffff123-lang', REPO = `${OWNER}/arcade`, TAG = 'rental';
const args = process.argv.slice(2), dry = args.includes('--dry'), all = args.includes('--all'), only = args.filter(a => !a.startsWith('--') && a);
const exec = promisify(execFile), run = async (c, a, o = {}) => (await exec(c, a, { encoding: 'utf8', maxBuffer: 1 << 28, ...o })).stdout, there = async () => { try { await run('gh', ['release', 'view', TAG, '-R', REPO]); return true; } catch { return false; } };
const OUT = path.join(os.tmpdir(), 'rental-out'), SRC = path.join(os.tmpdir(), 'rental-src'); for (const d of [OUT, SRC]) { fs.rmSync(d, { recursive: true, force: true }); fs.mkdirSync(d, { recursive: true }); }
const sum = list => { const h = crypto.createHash('sha256'); for (const f of list) h.update(path.basename(f) + '\0').update(fs.readFileSync(f)); return h.digest('hex').slice(0, 16); };
const read = f => fs.readFileSync(path.join(ARCADE, f), 'utf8'), packs = (0, eval)(`(()=>{const window={};${read('rental/packs.js')};return window.RENTAL_PACKS})()`), onShelf = new Set(packs.map(p => p.id));
const updates = (0, eval)(`(()=>{const window={};${read('rental/updates.js')};return window.RENTAL_UPDATES})()`), late = (...l) => l.filter(Boolean).sort().pop() || '', noted = id => ((updates[id] || [])[0] || [])[0], when = Object.fromEntries(packs.map(p => [p.id, late(p.at, noted(p.id))]));
// 게임이 정말 바뀌었는지는 저장소에 든 것으로 본다. 소개 글과 그림, 나라를 가리는 코드만 바뀐 것은 빼고
const plain = html => { let out = '', i = 0; for (;;) { const a = html.indexOf('<script', i), z = a < 0 ? -1 : html.indexOf('</script>', a); if (z < 0) return (out + html.slice(i)).replace(/<meta[^>]*(?:og|twitter):[^>]*>\s*/g, ''); const block = html.slice(a, z + 9), drop = block.length < 4000 && /region\.js|hg-gate/.test(block); out += html.slice(i, a) + (drop ? '' : block); i = z + 9; if (drop) while (/\s/.test(html[i])) i++; } };
const content = async src => { const h = crypto.createHash('sha256'); for (const f of (await run('git', ['-C', src, 'ls-files', '-z'])).split('\0').filter(Boolean).sort()) if (!/(^|\/)\.|\.(md|py|sh|map)$|(^|\/)(LICENSE|CLAUDE)|(^|\/)(tests?|tools|docs)\/|(^|\/)(og|preview|main-preview)[-.\w]*\.(png|jpe?g|webp)$/i.test(f)) { const b = fs.readFileSync(path.join(src, f)); h.update(f + '\0').update(/\.html$/i.test(f) ? plain(b.toString()) : b); } return h.digest('hex').slice(0, 16); };
let games = [...read('index.html').matchAll(/\{\s*id:\s*'([\w-]+)',\s*url:\s*'https:\/\/([\w-]+)\.github\.io\/([\w.-]+)\/',\s*chip:\s*'(#[0-9a-fA-F]{6})'/g)].filter(m => m[2] === OWNER).map(m => ({ id: m[1], repo: m[3], chip: m[4] }));
if (games.length < packs.length / 2) { console.log(`오락실 목록을 못 읽었습니다(${games.length}개). 지금 진열장에 있는 게임만 봅니다.`); games = packs.map(({ id }) => ({ id, repo: id, chip: '#8892A0' })); }

if (process.env.GITHUB_EVENT_NAME === 'schedule' && !await there()) { console.log('릴리스가 아직 없습니다. Actions → 대여점 파일 → Run workflow 로 처음 한 번을 돌리면 그때부터 예약으로도 돕니다.'); process.exit(); }

// 업로드 전에 검사한다. 모의 실행과 실제 빌드를 분리하고 검사에는 토큰을 넘기지 않는다.
const regression = async (src) => {
  const env = { PATH: process.env.PATH, LANG: 'C.UTF-8' };
  const flags = src ? [src, '--quick'] : ['--self'];
  console.log((await run('node', [path.join(HERE, 'regression.mjs'), ARCADE, ...flags], { cwd: HERE, env })).trim());
};
if (process.env.GITHUB_ACTIONS === 'true') await regression();

// 전에 올린 것이 어느 커밋으로 묶은 것인지
let manifestLoaded=false, had = {}; try { await run('gh', ['release', 'download', TAG, '-R', REPO, '-p', 'packs.json', '-O', path.join(OUT, 'packs.json')]); had = JSON.parse(fs.readFileSync(path.join(OUT, 'packs.json'), 'utf8')); manifestLoaded=true; } catch { console.log('올린 적 없음'); }
const tool = sum(['pack.mjs', 'fonts.mjs', 'inner.js', 'shell.js', 'shell.css', 'shell.html', 'words.json', 'face.svg', '../../rental/report.js', 'package-lock.json'].map(f => path.join(HERE, f))), toolBlock = sum(['block-puzzle.py', 'lower.cjs', 'words.json', '../../rental/report.js', 'package-lock.json'].map(f => path.join(HERE, f)));
const conf = JSON.parse(fs.readFileSync(path.join(HERE, 'games.json'), 'utf8')), now = { ...had }, up = [], same = [], failed = [];
// 릴리스 화면에 보이는 글. 파일의 「다른 게임 받기」가 이 화면을 연다
const names = (0, eval)(`(()=>{${read('messages.js')};return arcadeMessages})()`), name = (l, id) => (names[l] || {})['game.' + id] || names.ko['game.' + id] || id, link = f => `https://github.com/${REPO}/releases/download/${TAG}/${f}.html`, notes = path.join(OUT, 'release.md');
const weight = () => { const b = (now['rental-shop'] || {}).bytes; return b > 1e7 ? ` (${Math.round(b / 1048576)} MB)` : ''; };
const write = ids => fs.writeFileSync(notes, `### [租碟店文件 · 대여점 파일 · Shop file](${link('rental-shop')})${weight()}

全部游戏都在这一个文件里。下载一次，以后没有网也能玩。只想要一个游戏的话，点下面表格里的名字。

- 微信：先点右上角「···」→「用其他应用打开」。
- 安卓：点下载好的文件，用浏览器打开。
- iPhone · iPad：先装免费的 [Documents](https://apps.apple.com/app/id364901807)，再用它打开下载好的文件。
- 电脑：双击下载好的文件。

게임이 전부 이 파일 하나에 들어 있습니다. 한 번 받아 두면 인터넷이 없어도 됩니다. 하나만 받으려면 아래 표에서 이름을 누르세요.

- 안드로이드: 받은 파일을 눌러 브라우저로 엽니다.
- 아이폰 · 아이패드: 무료 앱 [Documents](https://apps.apple.com/app/id364901807)를 깔고, 받은 파일을 그 앱으로 엽니다.
- 컴퓨터: 받은 파일을 두 번 누릅니다.

All the games are in this one file. Download it once and you can play without the internet. To get just one game, tap its name in the table below.

- Android: Tap the downloaded file and open it in a browser.
- iPhone · iPad: Get the free app [Documents](https://apps.apple.com/app/id364901807) and open the downloaded file in it.
- Computer: Double-click the downloaded file.

遇到问题 · 오류 신고 · Report a problem: aaffffffffff123@gmail.com

| 游戏 | 게임 | Game | 更新 |
|---|---|---|---|
${ids.map(id => `| [${name('zh-Hans', id)}](${link(id)}) | [${name('ko', id)}](${link(id)}) | [${name('en', id)}](${link(id)}) | ${(when[id] || '').slice(0, 10).replace(/-/g, '.')} |`).join('\n')}
`); write(packs.map(p => p.id));
let made; const ensure = () => made ||= there().then(ok => ok || run('gh', ['release', 'create', TAG, '-R', REPO, '--title', '혐규대여점 / Hyeomgyu 租碟店', '--notes-file', notes, '--latest=false']));
const uncertain = new Set();
async function send(file) {
    if(dry)return;
    await ensure();
    const name=path.basename(file);
    if(!/^[A-Za-z0-9_-]+\.(?:html|json)$/.test(name))throw Error('Invalid asset name');
    const gh=(verb,...args)=>run('gh',['release',verb,TAG,'-R',REPO,...args]);
    const dir=fs.mkdtempSync(path.join(OUT,'safe-'));
    const old=path.join(dir,name);
    const download=dest=>gh('download','-p',name,'-O',dest);
    const upload=(source,replace)=>gh('upload',...(replace?['--clobber']:[]),source);
    const list=async()=>{
      const assets=JSON.parse(await gh('view','--json','assets')).assets;
      if(!Array.isArray(assets))throw Error('No asset listing');
      const matches=assets.filter(a=>a.name===name);
      if(matches.length>1)throw Error('Ambiguous asset '+name);
      return matches[0];
    };
    const prior=await list();
    if(!prior){await upload(file,false);return;}
    if(name==='packs.json' && !manifestLoaded)throw Error('기존 목록을 읽지 못해 교체 중단');
    await download(old);
    if(!prior.size || fs.statSync(old).size!==prior.size)throw Error('기존 파일 백업 크기 불일치');
    if(prior.digest && prior.digest.startsWith('sha256:') &&
       'sha256:'+crypto.createHash('sha256').update(fs.readFileSync(old)).digest('hex')!==prior.digest)
      throw Error('백업 내용 불일치');
    const current=await list();
    if(!current || current.id!==prior.id || current.updatedAt!==prior.updatedAt || current.size!==prior.size)
      throw Error('백업 중 파일 변경');
    const same=(a,b)=>fs.readFileSync(a).equals(fs.readFileSync(b));
    if(same(file,old))return;
    try { await upload(file,true); return; }
    catch(failure) {
      // A reply may have been lost after an upload. Never overwrite a third party's bytes.
      for(let i=0;i<3;i++){
        const probe=path.join(dir,'probe-'+i);
        try {
          if(!await list())await upload(old,false);
          await download(probe);
          if(same(probe,file))return;
          if(same(probe,old))throw Object.assign(Error('기존 파일 확인: '+failure.message),{verified:true});
          break;
        }catch(e){
          if(e.verified)throw e;
          // A non-clobber restore is safe even if the list request failed.
          try{await upload(old,false);}catch{}
          if(i<2)await new Promise(resolve=>setTimeout(resolve,300*(i+1)));
        }
      }
      const last=path.join(dir,'last');
      try{
        await download(last);
        if(same(last,file))return;
        if(same(last,old))throw Object.assign(Error('기존 파일 확인: '+failure.message),{verified:true});
      }catch(e){if(e.verified)throw e;}
      throw Object.assign(Error('복구 확인 실패 '+name+' / 임시 백업 '+old),{uncertain:true});
    }
  }

const refused = file => [...fs.readFileSync(file, 'utf8').matchAll(/<script\b[^>]*>((?:(?!<\/script)[\s\S]){0,1000})/g)].filter(m => m[1].includes('Math.random')).map(m => (/data-f="([^"]+)/.exec(m[0]) || [0, '?'])[1]);
async function one({ id, repo, chip }) {
  const block = id === 'block-puzzle', before = when[id]; let commit = '';
  try {
    commit = (await run('git', ['ls-remote', `https://github.com/${OWNER}/${repo}.git`, 'HEAD'])).slice(0, 12); const old = had[id] || {}, key = block ? toolBlock : tool + crypto.createHash('sha256').update(JSON.stringify(conf[id] || {})).digest('hex').slice(0, 6);
    if (!all && !only.length && onShelf.has(id) && old.commit === commit && old.tool === key && old.at === when[id]) return;
    const src = path.join(SRC, id), out = path.join(OUT, `${id}.html`); fs.rmSync(src, { recursive: true, force: true }); await run('git', ['clone', '-q', '--depth', '1', `https://github.com/${OWNER}/${repo}.git`, src]);
    const inside = await content(src); if (!when[id] || (old.content ? old.content !== inside : old.commit && old.commit !== commit)) when[id] = late(when[id], (await run('git', ['-C', src, 'log', '-1', '--format=%cd', '--date=format-local:%Y-%m-%d %H:%M'], { env: { ...process.env, TZ: 'Asia/Seoul' } })).trim());
    if (!all && !only.length && onShelf.has(id) && old.content === inside && old.tool === key && old.at === when[id]) { now[id] = { ...old, commit }; same.push(id); return; } // 나라 가리는 코드나 소개 그림만 바뀌었다
    if (block && process.env.GITHUB_ACTIONS === 'true') await regression(src);
    const said = await run(block ? 'python3' : 'node', block ? [path.join(HERE, 'block-puzzle.py'), src, out, when[id]] : [path.join(HERE, 'pack.mjs'), id, src, out, when[id]], { cwd: HERE });
    let bad = await check(out, { block }); if (bad.length) bad = await check(out, { block }); // 느린 컴퓨터에서 덜 떴을 수도 있으니 한 번 더 본다
    if (bad.length) throw new Error(bad.join('\n     '));
    if (!onShelf.has(id)) { const n = games.findIndex(g => g.id === id); fs.writeFileSync(path.join(ARCADE, 'rental/packs', `${id}.webp`), await art({ src, file: out, color: chip, yaw: [-12, 9, -7, 12, -10, 7, -13, 8][n % 8] })); }
    const mail = refused(out); if (mail.length) console.log(`  ! ${id}: 지메일이 이 파일을 막습니다. 난수를 쓰는 함수를 뒤로 옮기세요: ${mail.join(', ')}`);
    await send(out); onShelf.add(id); now[id] = { commit, tool: key, content: inside, at: when[id], bytes: fs.statSync(out).size, made: new Date().toISOString() }; up.push(id); fs.rmSync(src, { recursive: true, force: true }); console.log(`${said.trim()}\n  ✓ ${id} ${dry ? '묶음' : '올림'}`);
  } catch (e) { if(e.uncertain)uncertain.add(id); failed.push(id); when[id] = before; const why = String(e.stderr || e.message); console.log(`✗ ${id} ${commit} — 파일 생성 또는 교체 실패\n     ${why.slice(0, 1500)}`); now[id] = { ...(had[id] || {}), failed: { commit, why: why.slice(0, 300) } }; }
}
const line = games.filter(g => !only.length || only.includes(g.id)); await Promise.all([0, 1].map(async () => { while (line.length) await one(line.shift()); }));
for (const g of games.filter(g => failed.includes(g.id) && !uncertain.has(g.id))) { failed.splice(failed.indexOf(g.id), 1); console.log(`↻ ${g.id} 하나만 다시`); await one(g); } // 못 묶은 것은 다른 게임이 다 끝나 한가해진 뒤에 한 번 더

// 진열장: 오락실 목록 차례대로, 파일이 올라간 게임만. 크기도 새로 묶은 것에 맞춘다
const mb = id => Math.max(.1, Math.round((now[id] && now[id].bytes || (packs.find(p => p.id === id) || {}).mb * 1048576) / 104857.6) / 10).toFixed(1), shelf = games.filter(g => onShelf.has(g.id)).map(g => g.id), text = read('rental/packs.js'); let fresh = text.replace(/\[[\s\S]*\]/, () => `[\n${shelf.map(id => `  { id: '${id}', mb: ${mb(id)}, at: '${when[id]}' }`).join(',\n')}\n]`); const came = shelf.filter(id => !packs.some(p => p.id === id)), gone = packs.map(p => p.id).filter(id => !shelf.includes(id));
if (fresh !== text) { fs.writeFileSync(path.join(ARCADE, 'rental/packs.js'), fresh); write(shelf); }

// 대여점 파일: 진열장과 게임을 전부 넣은 파일 하나. 이 파일의 크기도 packs.js 에 적는다(사이트의 단추에 나온다)
const size = /\nwindow\.RENTAL_SHOP_MB = [\d.]+;/, inside = shelf.map(id => { const g = now[id] || {}; return [id, g.tool, g.content, g.at]; });
const shop = crypto.createHash('sha256').update(sum(['shop.mjs', 'shop.js', 'fonts.mjs'].map(f => path.join(HERE, f)).concat(['region.js', 'rental/index.html', 'rental/updates.js', 'rental/report.js', 'messages.js', 'game-i18n.js', 'assets/face.webp', 'assets/face-christmas.webp'].map(f => path.join(ARCADE, f)), fs.readdirSync(path.join(ARCADE, 'rental/packs')).sort().map(f => path.join(ARCADE, 'rental/packs', f))))).update(fresh.replace(size, '')).update(JSON.stringify(inside)).digest('hex').slice(0, 16);
if (all || only.includes('rental-shop') || (had['rental-shop'] || {}).tool !== shop) try {
  const out = path.join(OUT, 'rental-shop.html'), packed = path.join(os.tmpdir(), 'rental-games'); fs.rmSync(packed, { recursive: true, force: true }); fs.mkdirSync(packed);
  const old = shelf.filter(id => !up.includes(id)); if (old.length) await run('gh', ['release', 'download', TAG, '-R', REPO, '-D', packed, ...old.flatMap(id => ['-p', `${id}.html`])]); for (const id of up) if (shelf.includes(id)) fs.copyFileSync(path.join(OUT, `${id}.html`), path.join(packed, `${id}.html`));
  const said = await run('node', [path.join(HERE, 'shop.mjs'), ARCADE, packed, out], { cwd: HERE }), ids = ['whale', 'block-puzzle'].filter(id => shelf.includes(id)); let bad = await checkShop(out, ids); if (bad.length) bad = await checkShop(out, ids); if (bad.length) throw new Error(bad.join('\n     '));
  await send(out); const bytes = fs.statSync(out).size; now['rental-shop'] = { tool: shop, bytes, made: new Date().toISOString() }; up.push('rental-shop'); console.log(`${said.trim()}\n  ✓ 대여점 파일 ${dry ? '묶음' : '올림'}`);
  const f = fresh.replace(size, `\nwindow.RENTAL_SHOP_MB = ${Math.round(bytes / 1048576)};`); if (f !== fresh) fs.writeFileSync(path.join(ARCADE, 'rental/packs.js'), fresh = f);
} catch (e) { failed.push('rental-shop'); console.log(`✗ 대여점 파일을 못 묶었습니다. 생성 또는 교체 상태를 확인하세요\n     ${String(e.stderr || e.message).slice(0, 1500)}`); }

if (up.length || same.length || failed.length) { const f = path.join(OUT, 'packs.json'); fs.writeFileSync(f, JSON.stringify(now, null, 1)); await send(f); write(shelf); if (!dry) await run('gh', ['release', 'edit', TAG, '-R', REPO, '--notes-file', notes]); }
// 지금 릴리스에 올라가 있는 파일들의 지문. 대여점의 다운로드 단추는 사이트에 옮겨 둔 파일이 이것과 똑같을 때만 그것을 주고, 아니면 릴리스에서 받게 한다
let marked = false; if (!dry) try {
  const marks = JSON.parse(await run('gh', ['api', `repos/${REPO}/releases/tags/${TAG}`])).assets.filter(a => a.name.endsWith('.html') && a.state === 'uploaded').map(a => [a.name.slice(0, -5), a.digest]).sort((a, b) => a[0] < b[0] ? -1 : 1), f = path.join(ARCADE, 'rental/latest.json'), t = JSON.stringify(Object.fromEntries(marks), null, 0).replace(/,/g, ',\n') + '\n';
  if (marks.length > 5 && t !== (fs.existsSync(f) ? fs.readFileSync(f, 'utf8') : '')) { fs.writeFileSync(f, t); marked = true; }
} catch (e) { console.log(`파일 지문을 못 적었습니다. 다음에 다시 합니다\n     ${String(e.stderr || e.message).slice(0, 500)}`); }
if ((fresh !== text || marked) && !dry) try {
  const git = (...a) => run('git', ['-C', ARCADE, '-c', 'user.name=github-actions[bot]', '-c', 'user.email=41898282+github-actions[bot]@users.noreply.github.com', ...a]), say = [came.length && `${came.map(id => name('ko', id)).join(', ')} 놓음`, gone.length && `${gone.map(id => name('ko', id)).join(', ')} 뺌`].filter(Boolean).join(', ') || (fresh !== text ? '업데이트 날짜와 파일 크기 고침' : '올라간 파일의 지문 고침');
  await git('add', 'rental/packs.js', 'rental/packs', 'rental/latest.json'); await git('commit', '-m', `대여점 진열장: ${say}`);
  for (let i = 0; ; i++) { try { await git('pull', '-q', '--rebase', 'origin', 'main'); await git('push', '-q', 'origin', 'HEAD:main'); break; } catch (e) { if (i > 3) throw e; } }
  await run('gh', ['api', '--method', 'POST', `repos/${REPO}/pages/builds`]); console.log(`진열장 고침: ${say}`); // 액션이 올린 커밋은 사이트를 저절로 다시 만들지 않아서 직접 시킨다
} catch (e) { failed.push('진열장'); console.log(`✗ 진열장을 못 고쳤습니다. 다음에 다시 합니다\n     ${String(e.stderr || e.message).slice(0, 1500)}`); }
console.log(`새로 올림 ${up.length ? up.join(' ') : '없음'}${failed.length ? ` | 못 묶음 ${failed.join(' ')}` : ''}${came.length ? ` | 새로 놓음 ${came.join(' ')}` : ''}${gone.length ? ` | 뺌 ${gone.join(' ')}` : ''}${dry ? ' (만들어 보기만 함: ' + OUT + ')' : ''}`);
if (failed.length) process.exitCode = 1;
