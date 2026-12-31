/* 게임이 전부 든 대여점 파일(rental-shop.html)에서만 쓰는 코드. 문서 뒤쪽에 눌러 담아 둔 게임을 꺼내 이 창 안에서 바로 연다. 바깥에는 아무것도 요청하지 않는다.
   진열장(rental/index.html)은 window.__shop 의 state · play · save 를 쓰고, 게임 쪽(shell.js, block-puzzle.py)은 제 창의 window.__shop 에 있는 note · leave · again 을 쓰고 { __shop: 'back' } 을 듣는다.
   게임이 든 창과는 postMessage 로만 주고받는다. 파일을 가두어 놓고 보여 주는 앱에서는 안쪽 창을 들여다볼 수 없어도 이 말은 오간다. */
import { inflateSync } from 'fflate';

(function () {
  var D = document, W = window, H = D.documentElement, S = W.__shop = {}, rest = {}, mem = {}, now = '', el = null, turn = 0, up = false, before = null, ear = null;
  var read = function (t) { try { return JSON.parse(t) || {}; } catch (e) { return {}; } }, name = function (o) { try { W.name = JSON.stringify(o); } catch (e) { } }, copy = function (o) { return JSON.parse(JSON.stringify(o)); };
  // 처음의 안내 화면으로 돌아간다. no 는 여기서는 게임이 안 돌아간다는 것, cut 은 파일이 끝까지 안 왔다는 것
  var fail = function () { H.classList.add('still'); D.getElementById('still').setAttribute('data-s', D.getElementById('end') ? 'no' : 'cut'); };

  // ── 게임 꺼내기 ─────────────────────────────────
  // 선택한 게임만 확인한다. 페이지를 열 때 모든 게임을 풀거나 메모리에 따로 보관하지 않는다.
  var table = new Uint32Array(256);
  for (var j = 0; j < 256; j++) {
    var c = j;
    for (var k = 0; k < 8; k++) c = (c >>> 1) ^ (c & 1 ? 0xedb88320 : 0);
    table[j] = c;
  }
  var inspect = function (id) {
    var b = /^[\w-]+$/.test(id) && D.querySelector('script[data-g="' + id + '"]');
    var data = b && b.textContent, n = b && Number(b.getAttribute('data-n'));
    if (!b || data.length < n) return { state: D.readyState === 'loading' ? 'coming' : 'cut' };
    if (!n || data.length !== n) return { state: 'damaged' };
    var crc = -1;
    for (var i = 0; i < n; i++) {
      var code = data.charCodeAt(i);
      if (code > 127) return { state: 'damaged' };
      crc = (crc >>> 8) ^ table[(crc ^ code) & 255];
    }
    if (String((~crc) >>> 0) !== b.getAttribute('data-crc')) return { state: 'damaged' };
    return { state: 'here', data: data };
  };
  S.state = function (id) { return inspect(id).state; };
  var text = function (id) {
    // 선택 후 본문이 바뀌었어도, 검사한 문자열만 실행하거나 저장한다.
    var pack = inspect(id);
    if (pack.state !== 'here') {
      var error = new Error(pack.state);
      error.packState = pack.state;
      throw error;
    }
    var s = atob(pack.data), a = new Uint8Array(s.length); for (var i = 0; i < s.length; i++) a[i] = s.charCodeAt(i);
    return new TextDecoder().decode(inflateSync(a));
  };
  // 게임 하나만 따로 파일로 받기
  S.save = function (id) {
    var a = D.createElement('a'), u = URL.createObjectURL(new Blob([text(id)], { type: 'text/html' })); a.href = u; a.download = id + '.html'; a.style.display = 'none'; D.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(u); }, 120000);
  };

  // ── 저장 ───────────────────────────────────────
  // 저장이 되는 브라우저에서는 게임이 저마다 저장한다. 안드로이드에서 받은 파일을 바로 열면 브라우저가 저장을 막으므로, 그때는 게임마다의 기록을 여기 들고 있는다.
  // 다른 앱에 갔다 와서 창이 새로 불려도 하던 게임이 이어지게 창 이름에 적어 둔다
  // 세션과 직전 화면의 오류는 현재 게임을 다시 여는 동안만 쓴다. 게임별 저장 기록(rest)에는 넣지 않는다.
  var active = null;
  var tell = function (more) { var o = { shop: 1, rest: rest, mem: mem }; if (now) { o.pk = now; o.bp = 1; o.d = rest[now] || {}; if (active) { o.s = active.s; o.prior = active.prior; } } for (var k in more || {}) o[k] = more[k]; name(o); };
  S.note = function (d, s, prior) { if (!now) return; rest[now] = copy(d); active = s || prior ? copy({ s: s, prior: prior }) : null; tell(); };
  S.store = {
    getItem: function (k) { try { return localStorage.getItem(k); } catch (e) { return Object.prototype.hasOwnProperty.call(mem, k) ? mem[k] : null; } },
    setItem: function (k, v) { try { localStorage.setItem(k, v); } catch (e) { mem[k] = String(v); tell(); } },
    removeItem: function (k) { try { localStorage.removeItem(k); } catch (e) { delete mem[k]; tell(); } }
  };

  // ── 게임 열기 ───────────────────────────────────
  // 여는 방법 세 가지. 안 되면 다음 것으로 넘어가고, 한 번 막힌 방법은 다시 쓰지 않는다(shell.js 와 같다).
  //   0  화면을 덮는 창에 글을 통째로 맡긴다(srcdoc)   1  빈 창에 글을 써 넣는다   2  창 없이 이 문서를 통째로 게임으로 바꾼다. 돌아올 때는 파일을 새로 부른다
  var way = 0, MARK = '<script>(' + function (s) {
    var say = function (k, d, s, prior) { window.parent.postMessage({ __shop: k, d: d, s: s, prior: prior }, '*'); }; window.__shop = { note: function (d, s, prior) { say('note', d, s, prior); }, leave: function (d) { say('leave', d); }, again: function (d) { say('again', d); } };
    say('up'); s.parentNode.removeChild(s);
  } + ')(document.currentScript)<\/script>';
  W.addEventListener('message', function (e) { var m = e.data; if (el && m && e.source === el.contentWindow && /^(up|note|leave|again)$/.test(m.__shop)) S[m.__shop](m.d, m.s, m.prior); });
  var chunks = function (d, h, go) {
    var at = 0; (function more() {
      if (!go()) return; var cut = h.indexOf('<\/script>', at + 200000), end = cut < 0 ? h.length : cut + 9; d.write(h.slice(at, end)); at = end;
      if (at < h.length) setTimeout(more, 0); else d.close();
    })();
  };
  var whole = function (h) {
    if (D.readyState === 'loading') { var n = turn; return setTimeout(function () { if (n === turn) whole(h); }, 100); }
    way = 2; S.whole = true; if (el) el.remove(); el = null; try { D.open(); } catch (e) { S.whole = false; return fail(); }
    W.addEventListener('popstate', pop); S.hold(); // 문서를 새로 쓰면 걸어 둔 것이 풀린다
    chunks(D, h, function () { return true; });
  };
  var put = function (h, tag) {
    var n = ++turn, t = Date.now(); up = false; if (way > 1) return whole(h);
    if (el) el.remove(); el = D.createElement('iframe'); el.id = 'play'; el.name = tag; el.allowFullscreen = true; el.title = D.title;
    el.setAttribute('allow', 'autoplay *; fullscreen *; gamepad *; accelerometer *; gyroscope *; clipboard-write *; screen-wake-lock *');
    var m = /<head[^>]*>/i.exec(h), page = h.slice(0, m.index + m[0].length) + MARK + h.slice(m.index + m[0].length); if (!way) el.srcdoc = page; D.body.appendChild(el);
    var look = function () {
      if (n !== turn || up) return; var on = !!el && H.contains(el), at = ''; try { at = el.contentDocument.URL; } catch (e) { } // 가둔 곳에서는 주소를 못 본다
      if (on && Date.now() - t < (way ? 3000 : at === 'about:srcdoc' ? 8000 : at ? 2500 : 6000)) return setTimeout(look, 200);
      way = on && at ? way + 1 : 2; put(h, tag);
    };
    if (way) setTimeout(function () { try { el.contentDocument.open(); chunks(el.contentDocument, page, function () { return n === turn; }); } catch (e) { } look(); }, 0); else setTimeout(look, 200);
  };
  // 게임이 돌기 시작했다. 진열장을 치우고 화면을 넘긴다. 확대와 주소창 색은 게임이 정한 대로 한다
  S.up = function () {
    up = true; if (before) return hear();
    before = { y: W.pageYOffset, title: D.title, metas: [] }; H.classList.add('play'); D.title = S.title || D.title;
    ['viewport', 'theme-color'].forEach(function (k) { var m = D.querySelector('meta[name="' + k + '"]'); if (!m) return; before.metas.push([m, m.content]); if (S.metas[k]) m.content = S.metas[k]; });
    try { el.focus(); el.contentWindow.focus(); } catch (e) { } hear(); if (S.opened) S.opened();
  };
  // 3D가 꺼져서 막힌 뒤에 사람이 새로고침하면 크롬은 이 문서만 바로 풀어 주고 안쪽 창은 2분을 더 막아 둔다. 그때는 창 없이 이 문서에서 바로 연다(shell.js 의 shut 과 같다)
  var draws = function (d) { var c = d.createElement('canvas'), g = c.getContext('webgl2') || c.getContext('webgl'), x = g && g.getExtension('WEBGL_lose_context'); if (x) x.loseContext(); return !!g; };
  var held = function () { var e = D.createElement('iframe'), no = false; e.style.display = 'none'; D.body.appendChild(e); try { no = !draws(e.contentDocument) && draws(D); } catch (x) { } e.remove(); return no; };
  S.play = function (id, more) {
    if (!way && held()) { way = 2; more = copy(more || {}); more.way = 2; }
    var h = text(id); now = id; S.metas = {}; ['viewport', 'theme-color'].forEach(function (k) { var m = new RegExp('<meta name="' + k + '" content="([^"]*)"').exec(h.slice(0, 300000)); if (m) S.metas[k] = m[1]; });
    active = more && (more.s || more.prior) ? { s: more.s, prior: more.prior } : null;
    tell(more);
    var o = { pk: id, bp: 1, d: rest[id] || {} }; for (var k in more || {}) o[k] = more[k]; put(h, JSON.stringify(o));
  };
  // 게임 안에서 부르는 것. 진열장으로 돌아간다
  S.leave = function (d) {
    if (d) rest[now] = copy(d); var id = now; now = ''; active = null; tell(); turn++;
    if (S.whole) return location.reload();
    var old = el; el = null; H.classList.remove('play'); if (before) { D.title = before.title; before.metas.forEach(function (m) { m[0].content = m[1]; }); W.scrollTo(0, before.y); before = null; }
    if (ear) { try { ear.destroy(); } catch (e) { } ear = null; }
    setTimeout(function () { if (old) old.remove(); }, 0); // 지우는 창 안에서 부른 것이라 한 박자 쉬고 지운다
    if (S.closed) S.closed(id);
  };
  // 게임이 다른 화면으로 옮겨 가려고 저를 처음부터 다시 열어 달라는 것
  S.again = function (more) { if (!now) return; more = copy(more); rest[now] = more.d; if (S.whole) { tell(more); return location.reload(); } var id = now, n = turn; setTimeout(function () { if (turn === n && now === id) S.resume(id, more); }, 0); };
  // 폰의 뒤로 가기. 초점이 게임 창에 있으면 게임이 듣고, 이 문서에 남아 있으면 여기서 듣고 게임에 넘긴다
  var pass = function () { if (!now) return; try { (el ? el.contentWindow : W).postMessage({ __shop: 'back' }, '*'); if (el) el.focus(); } catch (e) { } setTimeout(function () { if (now) hear(); }, 0); };
  var hear = function () {
    if (!W.CloseWatcher) return S.hold();
    if (ear || !el || !W.matchMedia || !matchMedia('(pointer:coarse)').matches) return;
    try { ear = new CloseWatcher(); ear.onclose = function () { ear = null; pass(); }; } catch (e) { ear = null; }
  };
  // CloseWatcher 가 없는 브라우저(크롬 126 이전, 중국 폰에 깔려 나오는 것들)에서 뒤로 가기를 누르면 파일이 통째로 닫힌다. 방문 기록을 한 칸 쌓아 두고, 그 칸이 빠지면 뒤로 가기를 누른 것으로 듣는다.
  // 화면의 단추로 진열장에 돌아오면 한 칸이 남는데, 다음에 여는 팩이나 게임이 그 칸을 그대로 쓴다
  var mine = function (s) { return !!(s && s.shop); }, kept = false; try { kept = mine(history.state); } catch (e) { }
  S.hold = function () { if (W.CloseWatcher || kept) return; try { history.pushState({ shop: 1 }, ''); kept = true; } catch (e) { } };
  var pop = function (e) { var was = kept; kept = mine(e.state); if (was && !kept) pass(); };
  W.addEventListener('popstate', pop);

  // ── 처음 ───────────────────────────────────────
  // 첫 게임이 읽히면 안내 화면이 한 번 그려진 다음 진열장을 꾸민다. 스크립트를 막거나 읽다가 멈추는 앱에서는 안내 화면이 그대로 남는다. 나머지 게임은 그 뒤로도 읽힌다
  var named = read(W.name), start = function () {
    if (named.shop && named.pk && S.state(named.pk) === 'coming') return setTimeout(start, 150); // 하던 게임이 읽히기를 기다린다
    if (named.shop) { rest = named.rest || {}; mem = named.mem || {}; if (named.pk) rest[named.pk] = named.d || {}; }
    try { S.shelf(); } catch (e) { if (W.console) console.error(e); return fail(); }
    H.classList.remove('still');
    if (named.shop && named.pk && W.RENTAL_PACKS.some(function (p) { return p.id === named.pk; })) {
      var more = named.go ? { d: named.d, go: named.go, trail: named.trail, way: named.way, writes: named.writes } : {};
      more.s = named.s; more.prior = named.prior;
      S.resume(named.pk, more);
    } else if (named.shop) tell();
  };
  var gone = false, once = function () { if (!gone) { gone = true; start(); } };
  S.go = function () { if (W.requestAnimationFrame) requestAnimationFrame(function () { setTimeout(once, 0); }); setTimeout(once, 400); };
  if (D.readyState === 'loading') D.addEventListener('DOMContentLoaded', S.go); else S.go();
})();
