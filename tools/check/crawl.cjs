// 게임 하나를 한 가지 크기로 열어서 단추를 하나씩 눌러 보고, 화면마다 probe.js 로 살펴본다. check.mjs 가 부른다.
//   node crawl.cjs '{"repo":"forklift","dirs":{"forklift":"/…/forklift","arcade":"/…/arcade"},"out":"/…/out","size":"ph","lang":"ko","rental":"/…/tools/rental","budget":240,"quick":false}'
// 결과는 out/<repo>-<size>-<lang>.json 과 화면 사진. 진짜 폰이 아니라 폰 크기로 띄운 크롬이다.
const fs = require('fs'), http = require('http'), path = require('path');
const job = JSON.parse(process.argv[2]);
const NM = path.join(job.rental, 'node_modules');
const { chromium } = require(require.resolve('playwright-core', { paths: [job.rental] }));
const CHROME = process.env.CHROME || ['/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium', '/usr/bin/chromium-browser'].find(f => fs.existsSync(f));
const VIEW = { ph: { width: 390, height: 664 }, land: { width: 780, height: 340 }, pc: { width: 1280, height: 720 } }[job.size], touch = job.size !== 'pc';
const LOCALE = { ko: 'ko-KR', en: 'en-US', ja: 'ja-JP', 'zh-Hans': 'zh-CN', 'zh-Hant': 'zh-TW' }[job.lang];
const TYPE = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.gif': 'image/gif', '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg', '.m4a': 'audio/mp4', '.wav': 'audio/wav', '.woff2': 'font/woff2', '.glb': 'model/gltf-binary', '.wasm': 'application/wasm', '.csv': 'text/csv; charset=utf-8' };
const type = f => TYPE[path.extname(f).toLowerCase()] || 'application/octet-stream';

const res = { repo: job.repo, size: job.size, lang: job.lang, states: [], errors: [], missing: [], dead: [], far: [], loud: null };
const t0 = Date.now(), left = () => job.budget * 1000 - (Date.now() - t0), wait = ms => new Promise(r => setTimeout(r, ms));

// /저장소/파일 → 내려받은 폴더의 파일
const local = p => {
  p = decodeURIComponent(p.split('?')[0].split('#')[0]);
  const [, repo, ...rest] = p.split('/'), dir = job.dirs[repo];
  if (!dir) return null;
  let f = path.join(dir, rest.join('/'));
  if (fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, 'index.html');
  return fs.existsSync(f) ? f : null;
};

// 구글·jsdelivr 글꼴을 npm 꾸러미의 같은 글꼴로 준다. 글꼴이 다르면 줄바꿈이 달라져서 엉뚱한 것이 걸린다
function font(u) {
  let m;
  if (u.hostname === 'fonts.googleapis.com') {
    let css = '';
    for (const f of u.searchParams.getAll('family')) {
      const [family, spec] = f.split(':'), slug = family.toLowerCase().replace(/ /g, '-');
      for (const w of spec ? spec.split('@')[1].split(';').map(x => x.split(',').pop()) : ['400']) {
        const file = path.join(NM, '@fontsource', slug, w + '.css');
        if (fs.existsSync(file)) css += fs.readFileSync(file, 'utf8').replace(/url\(\.\/files\//g, `url(https://fonts.gstatic.com/${slug}/files/`);
        else res.missing.push(`글꼴 ${family} ${w}`);
      }
    }
    return { body: css, contentType: 'text/css' };
  }
  let file = null;
  if (u.hostname === 'fonts.gstatic.com') file = path.join(NM, '@fontsource', u.pathname);
  else if ((m = /^\/gh\/orioncactus\/pretendard@[^/]+\/(.+)/.exec(u.pathname))) file = path.join(NM, 'pretendard', m[1]);
  else if ((m = /^\/npm\/(galmuri|pretendard)(?:@[^/]+)?\/(.+)/.exec(u.pathname))) file = path.join(NM, m[1], m[2]);
  return file && fs.existsSync(file) ? { body: fs.readFileSync(file), contentType: type(file) } : null;
}

(async () => {
  const srv = http.createServer((q, s) => { const f = local(q.url); if (!f) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'content-type': type(f) }); fs.createReadStream(f).pipe(s); });
  await new Promise(r => srv.listen(0, '127.0.0.1', r));
  const port = srv.address().port;
  const browser = await chromium.launch({ executablePath: CHROME, headless: true, args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--disable-dev-shm-usage', '--mute-audio', '--autoplay-policy=no-user-gesture-required'] });

  // 누를 것이 생기고 1.2초 동안 그대로일 때까지 기다린다
  const settle = async p => {
    let prev = '', still = 0;
    for (let i = 0; i < 40 && still < 3; i++) {
      await wait(400);
      const s = await p.evaluate(() => __qa.list().filter(b => b.ok).map(b => b.name).join('|') + '#' + document.body.innerText.length).catch(() => '');
      still = s && s === prev && !s.startsWith('#') ? still + 1 : 0;
      prev = s;
    }
  };

  // 게임을 처음 온 사람처럼 새로 연다
  const fresh = async () => {
    const c = await browser.newContext({ viewport: VIEW, isMobile: touch, hasTouch: touch, deviceScaleFactor: 1, locale: LOCALE, timezoneId: 'America/New_York' });
    await c.addInitScript(lang => {
      try { localStorage.setItem('arcade.language', lang); } catch {}
      // 스피커로 나가는 소리를 옆에서 잰다
      window.__taps = []; window.__media = new Set();
      if (window.AudioNode) {
        const connect = AudioNode.prototype.connect, by = new WeakMap();
        AudioNode.prototype.connect = function (to, ...a) {
          const offline = window.OfflineAudioContext && this.context instanceof OfflineAudioContext; // 소리를 미리 만들어 두는 것은 스피커로 안 나간다
          if (to instanceof AudioDestinationNode && !offline) { let an = by.get(this.context); if (!an) { an = this.context.createAnalyser(); an.fftSize = 2048; by.set(this.context, an); window.__taps.push(an); } connect.call(this, an); }
          return connect.call(this, to, ...a);
        };
      }
      const play = HTMLMediaElement.prototype.play;
      HTMLMediaElement.prototype.play = function () { window.__media.add(this); return play.apply(this, arguments); };
    }, job.lang);
    await c.addInitScript({ path: path.join(__dirname, 'probe.js') });
    await c.route('**/*', r => {
      const u = new URL(r.request().url());
      if (!/^https?:$/.test(u.protocol) || u.hostname === 'localhost') return r.continue();
      const f = u.hostname.endsWith('.github.io') ? local(u.pathname) : null, g = f ? { body: fs.readFileSync(f), contentType: type(f) } : font(u);
      if (g) return r.fulfill({ ...g, headers: { 'access-control-allow-origin': '*' } });
      if (!/google-analytics|googletagmanager|script\.google|cloudflare|icanhazip|country\.is|geojs\.io|ipapi|ipinfo/.test(u.hostname)) res.missing.push(u.hostname + u.pathname.slice(0, 60));
      return r.abort();
    });
    const p = await c.newPage();
    p.on('pageerror', e => res.errors.push(String(e.message || e).slice(0, 220)));
    p.on('console', m => { const t = m.text(); if (m.type() === 'error' && !/ERR_FAILED|Failed to load|net::|CORS|GPU stall|favicon|when fetching the script|Ignored attempt to cancel/.test(t)) res.errors.push('콘솔: ' + t.slice(0, 220)); });
    p.on('dialog', d => d.dismiss().catch(() => {}));
    await p.goto(`http://localhost:${port}/${job.repo}/${job.page || ''}`, { waitUntil: 'load', timeout: 60000 }).catch(e => res.errors.push('안 열림: ' + e.message.slice(0, 120)));
    await settle(p);
    // 긴 인트로는 화면을 눌러 넘긴다
    for (let i = 0; i < 14; i++) {
      if ((await list(p)).some(q => (q.ok || q.far) && !skip(q) && !idle(q))) break;
      await tap(p, VIEW.width / 2, VIEW.height * .55);
      await wait(1500);
    }
    return { c, p };
  };

  // 단추 이름으로 무엇인지 짐작한다
  const SOUND = /소리|음소거|sound|mute|サウンド|音/i;
  const LANG = /^\W*(한국어|자동|English|Auto(matic)?|日本語|自動|简体中文|自动|繁體中文|文A?)\W*$|English.*日本語|언어|language|言語|语言|語言/i;
  const OTHER = /기록|랭킹|순위|설정|후원|도움|안내|record|rank|leader|setting|support|help|about|ランキング|設定|记录|排行|设置/i;
  const START = /시작|들어가|입장|하러|달리기|풀이|플레이|start|play|begin|enter|始|スタート|プレイ|开始|進入|进入/i;
  const NEXT = /시작|출발|다음|건너뛰|확인|들어가|start|play|next|skip|begin|^ok$|^go|始|スタート|次へ|スキップ|开始|出发|出發|下一|跳[过過]/i;
  const BACK = /돌아가|닫기|나가기|취소|뒤로|처음으로|^[×✕xX]$|back|close|cancel|exit|戻る|閉じる|キャンセル|返回|关闭|關閉|取消/i;
  const CLOSE = /닫기|계속|돌아가기|^[×✕xX]$|취소|알겠|확인|이어서|재개|close|back|resume/i;
  const idle = q => SOUND.test(q.name) || LANG.test(q.name); // 눌러도 게임이 시작되지 않는 것
  const list = p => p.evaluate(() => __qa.list()).catch(() => []);
  const skip = q => (/^(https?|mailto)/.test(q.href) && !q.href.includes('localhost')) || /arcade|오락실|혐규/i.test(q.name + q.href) || q.tag === 'SELECT' || q.tag === 'INPUT';
  const tap = (p, x, y) => (touch ? p.touchscreen.tap(x, y) : p.mouse.click(x, y)).catch(() => {});
  const find = async (p, name) => (await list(p)).find(q => q.name === name && (q.ok || q.far));
  const press = async (p, q) => {
    if (!q.ok && q.far) { q = await p.evaluate(n => __qa.reveal(n), q.name).catch(() => null); if (!q) return; await wait(250); }
    await tap(p, q.x, q.y);
  };
  let shots = 0;
  const look = async (p, label) => {
    const check = () => p.evaluate(t => __qa.check(t), touch).catch(e => [{ kind: '검사 실패', what: String(e).slice(0, 80), more: '' }]);
    let bad = await check();
    if (bad.length) { // 창이 열리고 닫히는 사이에 잠깐 겹친 것은 걸지 않는다
      await wait(300);
      const again = await check();
      bad = bad.filter(x => again.some(y => y.kind === x.kind && y.what.slice(0, 4) === x.what.slice(0, 4)));
    }
    const hangul = job.lang === 'ko' ? [] : await p.evaluate(() => __qa.hangul()).catch(() => []);
    const shot = `${job.repo}-${job.size}-${job.lang}-${shots++}.jpg`;
    await p.screenshot({ path: path.join(job.out, shot), type: 'jpeg', quality: 82 }).catch(() => {});
    res.states.push({ label, bad, hangul, shot });
  };
  // 눌러 보고 화면이 그대로면 반응이 없는 것으로 적는다. 원래 혼자 움직이는 화면이면 판단하지 않는다
  const poke = async (p, q, label, ms) => {
    const a = await p.evaluate(() => __qa.sig()).catch(() => ''); await wait(400);
    const b = await p.evaluate(() => __qa.sig()).catch(() => ''), url = p.url(), pages = p.context().pages().length;
    await p.evaluate(() => __qa.mark()).catch(() => {});
    await press(p, q); await wait(ms);
    if (p.url().split('#')[0] !== url.split('#')[0]) await settle(p); // 다른 페이지로 넘어갔으면 다 열린 뒤에 본다
    const z = await p.evaluate(() => __qa.sig()).catch(() => 'gone');
    let still = a === b && b === z && p.url() === url && p.context().pages().length === pages;
    if (still) { // 글과 단추는 그대로여도 그림이 움직이고 있으면 반응이 있었는지 알 수 없다
      const one = await p.screenshot().catch(() => null); await wait(500);
      const two = await p.screenshot().catch(() => null);
      still = !!one && !!two && one.equals(two);
    }
    if (still) res.dead.push(label);
    else await look(p, label);
  };

  try {
    const first = await fresh();
    await look(first.p, '첫 화면');
    const doors = (await list(first.p)).filter(q => (q.ok || q.far) && !skip(q) && q.tag !== 'LABEL').slice(0, 12);
    await first.c.close();
    const big = (x, y) => y.ok - x.ok || y.area - x.area, start = doors.filter(q => START.test(q.name) && !idle(q)).sort(big)[0] || doors.filter(q => !idle(q) && !OTHER.test(q.name)).sort(big)[0] || doors.sort(big)[0];
    if (start && (!start.ok || start.half)) res.far.push(start.name); // 안 보이거나 반쯤 잘려 있다

    // 첫 화면의 단추를 하나씩, 매번 새로 열어서
    if (!job.quick) for (const d of doors.filter(q => q !== start)) {
      if (left() < 70000) { res.cut = true; break; }
      const o = await fresh();
      await poke(o.p, (await find(o.p, d.name)) || d, '첫 화면 → ' + d.name, 900);
      await o.c.close();
    }

    if (!start) res.nostart = true;
    else {
      // 시작을 누른 뒤에도 고르는 창이 이어지면 (교육 과정, 다음, 확인 …) 게임에 들어갈 때까지 세 번까지 더 누른다
      const steps = [];
      const next = async p => {
        const q = (await list(p)).filter(q => q.ok && !skip(q) && !idle(q)), pick = q.filter(x => !OTHER.test(x.name) && !BACK.test(x.name));
        return pick.find(x => NEXT.test(x.name)) || (q.some(x => BACK.test(x.name)) ? pick.sort((x, y) => y.area - x.area)[0] : null);
      };
      const enter = async note => {
        const o = await fresh();
        const url = o.p.url();
        await press(o.p, (await find(o.p, start.name)) || start);
        await wait(1500);
        if (o.p.url().split('#')[0] !== url.split('#')[0]) await settle(o.p);
        if (note) await look(o.p, `시작(${start.name}) 1초 뒤`); // 인트로 글은 몇 초 만에 지나간다
        await wait(2000);
        if (note) await look(o.p, `시작(${start.name}) 3초 뒤`);
        for (let k = 0; k < (note ? 3 : steps.length); k++) {
          const q = note ? await next(o.p) : await find(o.p, steps[k]);
          if (!q) break;
          if (note) steps.push(q.name);
          await press(o.p, q); await wait(2000);
          if (note) await look(o.p, '이어서 → ' + q.name);
        }
        return o;
      };
      let o = await enter(true);
      await wait(5000);
      await look(o.p, '시작 9초 뒤');

      // 게임 안의 단추. 창이 열리면 살펴보고 닫는다. 안 닫히면 처음부터 다시 들어간다
      if (!job.quick) {
        for (const d of (await list(o.p)).filter(q => q.ok && !skip(q) && q.tag !== 'LABEL').slice(0, 9)) {
          if (left() < 35000) { res.cut = true; break; }
          let q = await find(o.p, d.name);
          for (let k = 0; k < 2 && !q; k++) {
            const x = (await list(o.p)).find(z => z.ok && CLOSE.test(z.name));
            if (!x) break;
            await press(o.p, x); await wait(600);
            q = await find(o.p, d.name);
          }
          if (!q) { await o.c.close(); o = await enter(); await wait(1500); q = await find(o.p, d.name); if (!q) continue; }
          await poke(o.p, q, '게임 안 → ' + d.name, 800);
        }
        await o.c.close();
        o = await enter();
      }

      // 앱을 내린 것처럼: 소리가 멎는가
      const level = () => o.p.evaluate(async () => {
        const b = new Float32Array(2048); let s = 0, n = 0;
        for (const end = performance.now() + 2000; performance.now() < end;) {
          for (const a of window.__taps || []) if (a.context.state === 'running') { a.getFloatTimeDomainData(b); for (const v of b) s += v * v; n += b.length; }
          await new Promise(r => setTimeout(r, 40));
        }
        const file = [...(window.__media || [])].some(m => !m.paused && !m.muted && m.volume > .01);
        return { dB: n ? Math.round(20 * Math.log10(Math.sqrt(s / n) + 1e-9)) : -180, file };
      }).catch(() => null);
      const before = await level();
      await o.p.evaluate(() => {
        Object.defineProperty(document, 'hidden', { configurable: true, get: () => true });
        Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'hidden' });
        document.dispatchEvent(new Event('visibilitychange'));
        window.__raf = window.requestAnimationFrame; window.__held = [];
        window.requestAnimationFrame = f => { window.__held.push(f); return 0; }; // 내려간 앱은 화면을 그리지 않는다
      }).catch(() => {});
      await wait(1800);
      const loud = x => x && (x.dB > -75 || x.file);
      let after = await level();
      if (loud(after)) { await wait(4000); after = await level(); } // 느린 기계에서는 멈추는 데 몇 초 걸린다
      if (loud(after)) res.loud = { before, after };
      await o.p.evaluate(() => {
        delete document.hidden; delete document.visibilityState;
        window.requestAnimationFrame = window.__raf;
        document.dispatchEvent(new Event('visibilitychange'));
        window.__held.splice(0).forEach(f => requestAnimationFrame(f));
      }).catch(() => {});
      await wait(900);
      await look(o.p, '나갔다 돌아온 뒤');
      await o.c.close();
    }
  } catch (e) { res.broke = String(e.message || e).slice(0, 200); }
  res.sec = Math.round((Date.now() - t0) / 1000);
  for (const k of ['errors', 'missing', 'dead']) res[k] = [...new Set(res[k])];
  fs.writeFileSync(path.join(job.out, `${job.repo}-${job.size}-${job.lang}.json`), JSON.stringify(res, null, 1));
  await browser.close().catch(() => {});
  srv.close();
  process.exit(0);
})();
