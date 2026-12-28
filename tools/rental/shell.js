/* 파일 하나로 묶은 게임의 겉 화면. 게임에 필요한 파일이 전부 이 문서 안에 들어 있고, 바깥에는 아무것도 요청하지 않는다. */
(function () {
  var D = document, C = JSON.parse(D.getElementById('pk-set').textContent), stage = D.getElementById('pk-stage'), inner = D.getElementById('pk-inner'), pack = {}, cache = {};
  [].forEach.call(D.querySelectorAll('script[data-f]'), function (s) { pack[s.getAttribute('data-f')] = s; });
  var has = function (k) { return Object.prototype.hasOwnProperty.call(pack, k); };
  var MIME = { html: 'text/html', js: 'text/javascript', mjs: 'text/javascript', css: 'text/css', json: 'application/json', svg: 'image/svg+xml', txt: 'text/plain', csv: 'text/csv', mp3: 'audio/mpeg', wav: 'audio/wav', ogg: 'audio/ogg', flac: 'audio/flac', m4a: 'audio/mp4', aac: 'audio/aac', opus: 'audio/ogg', webm: 'video/webm', mp4: 'video/mp4', png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', webp: 'image/webp', gif: 'image/gif', avif: 'image/avif', ico: 'image/x-icon', woff2: 'font/woff2', woff: 'font/woff', ttf: 'font/ttf', otf: 'font/otf', glb: 'model/gltf-binary', bin: 'application/octet-stream', wasm: 'application/wasm' };
  var mime = function (k) { return MIME[(/\.([a-z0-9]+)$/i.exec(k) || [0, ''])[1].toLowerCase()] || 'application/octet-stream'; };
  var isText = function (k) { return pack[k].type === 'application/json'; };
  var text = function (k) {
    if (isText(k)) return JSON.parse(pack[k].textContent);
    var b = bytes(k); if (window.TextDecoder) return new TextDecoder().decode(b); var s = ''; for (var i = 0; i < b.length; i++) s += '%' + ('0' + b[i].toString(16)).slice(-2); return decodeURIComponent(s);
  };
  var bytes = function (k, W) {
    var U = (W || window).Uint8Array;
    if (isText(k)) { var u = unescape(encodeURIComponent(text(k))), a = new U(u.length); for (var j = 0; j < u.length; j++) a[j] = u.charCodeAt(j); return a; }
    var s = atob(pack[k].textContent), b = new U(s.length); for (var i = 0; i < s.length; i++) b[i] = s.charCodeAt(i); return b;
  };
  var uri = function (k) { return cache[k] || (cache[k] = isText(k) ? 'data:' + mime(k) + ';charset=utf-8,' + encodeURIComponent(text(k)) : 'data:' + mime(k) + ';base64,' + pack[k].textContent); };
  var home = new URL(C.base), frames = [], trail = [], fingers = 0, rest = 0, P;
  // 게임이 전부 든 대여점 파일(shop.js)에서 고른 것이면 그 진열장. 이 파일 하나만 연 것이면 없다
  var shop = window.__shop || null;
  // 태그 안에 넣을 글. 코드 속에 닫는 태그가 들어 있으면 거기서 끊긴다
  var tame = function (s) { return s.replace(/<\/(script)/gi, '<\\/$1').replace(/<!--/g, '<\\!--'); };
  var page = function (k) {
    var h = text(k).replace(/@@S:([^@]+)@@/g, function (m, f) { return tame(text(f)); }).replace(/@@F:([^@]+)@@/g, function (m, f) { return uri(f); });
    var boot = '<script>' + tame(inner.textContent) + '<\/script>', m = /<head[^>]*>/i.exec(h);
    return m ? h.slice(0, m.index + m[0].length) + boot + h.slice(m.index + m[0].length) : '<!doctype html><head>' + boot + '</head>' + h;
  };
  // 창 하나하나의 window. 창 없이 돌 때는 이 문서의 window 가 곧 게임의 window 다
  var win = function (f) { return f.whole ? window : f.el && f.el.contentWindow; }, first = function () { return frames.filter(function (f) { return !f.nested; })[0]; };
  var entry = function (W) { for (var i = frames.length; i--;) if (win(frames[i]) === W) return frames[i]; return null; };
  // 게임을 띄우는 방법 세 가지. 안 되면 다음 것으로 넘어가고, 한 번 막힌 방법은 다시 쓰지 않는다.
  //   0  창에 글을 통째로 맡긴다(srcdoc). 앱 안의 브라우저는 about:srcdoc 로 옮겨 가는 것을 막기도 한다(아이폰 앱은 about: 로 시작하는 주소를 막아 두곤 한다)
  //   1  빈 창에 글을 바로 써 넣는다
  //   2  창 없이 이 문서를 통째로 게임으로 바꾼다. 가두어 놓고 보여 주는 앱은 창 안을 못 건드리게 하고, 광고를 막는 브라우저는 창을 지우기도 한다
  // 막힌 창은 아무 말 없이 비어 있어서 「불러오는 중」에서 영영 멈춘다. 그래서 게임 맨 앞의 코드(inner.js)가 돌았는지(f.up)를 보고 넘어간다.
  var way = 0, put = function (f) {
    if (way > 1 && !f.nested) return whole(f);
    var h = page(P.find(new URL(f.url))), n = f.n = (f.n || 0) + 1, t = Date.now(); f.up = false; if (!way) f.el.srcdoc = h;
    var look = function () {
      if (f.n !== n || f.up) return; var on = f.el.ownerDocument.documentElement.contains(f.el), at = ''; try { at = f.el.contentDocument.URL; } catch (e) { }
      if (f.nested && !on) {
        if (P.whole && !f.up && /^(endingScreen|mazeFrame|dasFrame|pajiShift)$/.test(f.el.id)) say('old');
        return;
      }
      if (on && Date.now() - t < (way ? 3000 : at === 'about:srcdoc' ? 8000 : 2500)) return setTimeout(look, 200);
      if (on && !way) { way = 1; put(f); } else if (!f.nested) { way = 2; whole(f); } else if (P.whole && on) stuck(f.el);
    };
    if (way) setTimeout(function () { if (f.n === n) fill(f, h, n); look(); }, 0); else setTimeout(look, 200); // 안쪽 화면이 부른 채로 쓰면 글이 새 창으로 안 들어간다. 반드시 여기서 따로 부른다
  };
  // 창을 못 쓰는 곳에서 게임이 제 안에 또 여는 창은 다른 길이 없다. 그 창이 화면에 나와 있는 동안만 여기서는 안 된다고 알린다
  var stuck = function (el) {
    var told = false, check = setInterval(function () {
      if (!D.documentElement.contains(el) || frames.some(function (x) { return x.el === el && x.up; })) { clearInterval(check); if (told && bar.textContent === C.words[lang()].old) say(''); return; }
      var r = el.getBoundingClientRect(), seen = r.width * r.height > innerWidth * innerHeight * .4 && r.left < innerWidth && r.top < innerHeight && r.right > 0 && r.bottom > 0;
      for (var p = el; seen && p && p.nodeType === 1; p = p.parentNode) { var s = getComputedStyle(p); seen = s.visibility !== 'hidden' && +s.opacity > .1; }
      // 엔딩 창은 준비가 끝날 때까지 숨겨져 있다. 열리지 않으면 게임의 재시도 화면 전에 알린다.
      if (el.id === 'endingScreen') seen = true;
      if (seen !== told) say((told = seen) ? 'old' : '');
    }, 500);
  };
  // 분리된 창이라도 메시지를 쓸 수 있는 미니게임에는 파일 안의 사본을 준다.
  // 부모 문서의 DOM이나 전체 저장소를 공유하지 않는다. 지원하지 않는 창은 원래 안내를 남긴다.
  var childKey = '', isolated = function (f) {
    var k = P.find(new URL(f.url)), el = f.el, data = {};
    if (childKey || !('srcdoc' in el)) return;
    if (C.id === 'floor3' && /^(maze|das|paji-ninja)\.html$/.test(k)) {
      ['bluespot.set', 'floor3-paji-best'].forEach(function (key) {
        try { var v = localStorage.getItem(key); if (v !== null) data[key] = v; } catch (e) { }
      });
    } else if (!(C.id === 'not-on-my-bridge' && k === 'ending/index.html' && el.id === 'endingScreen')) return;
    f.channel = C.id + '-' + Date.now() + '-' + f.n;
    var boot = { pk: C.id, d: data, s: {}, way: 2, child: f.channel, go: { url: f.url } };
    try { el.srcdoc = parts(JSON.stringify(boot)).join(''); } catch (e) { P.note('frame', k); }
  };
  var toParent = function (action, value) {
    window.parent.postMessage({ pkChild: childKey, action: action, value: value }, '*');
  };
  var relay = function (e) {
    var m = e.data; if (!m || !m.pkChild) return;
    if (childKey) {
      if (e.source !== window.parent || m.pkChild !== childKey || m.action !== 'open' || typeof window.openEnding !== 'function') return;
      window.openEnding(m.record, m.silent, {
        confirm: function () { toParent('confirm'); },
        sound: function (v) { toParent('sound', !!v); },
        leave: function () { toParent('leave'); }
      });
      return;
    }
    var f = entry(e.source);
    if (!f || !f.nested || f.channel !== m.pkChild || !D.documentElement.contains(f.el)) return;
    if (m.action === 'ready' && !f.up) {
      if (C.id === 'not-on-my-bridge') {
        f.el.__pkEnding = function (record, silent, controls) {
          f.controls = controls;
          win(f).postMessage({ pkChild: f.channel, action: 'open', record: record, silent: silent }, '*');
        };
      }
      f.up = true; f.el.dispatchEvent(new Event('load'));
    } else if (m.action === 'best' && C.id === 'floor3' && typeof m.value === 'string') {
      try { localStorage.setItem('floor3-paji-best', m.value); } catch (x) { }
    } else if (f.controls && /^(confirm|sound|leave)$/.test(m.action)) f.controls[m.action](!!m.value);
  };
  var fill = function (f, h, n) {
    // 떼었다 붙이면 아무것도 안 들어 있는 새 창이 된다
    var el = f.el, box = el.parentNode, next = el.nextSibling, at = 0, d; if (!box) return; box.removeChild(el); el.removeAttribute('srcdoc'); el.removeAttribute('src'); box.insertBefore(el, next);
    try { d = el.contentDocument; d.open(); } catch (e) { if (P.whole && f.nested) isolated(f); return; }
    (function more() {
      if (f.n !== n || el.contentDocument !== d) return;
      var cut = h.indexOf('<\/script>', at + 200000), end = cut < 0 ? h.length : cut + 9; d.write(h.slice(at, end)); at = end;
      if (at < h.length) setTimeout(more, 0); else d.close();
    })();
  };
  // 이 문서를 통째로 게임으로 바꾼다. 한 문서에서 게임을 두 번 돌릴 수는 없으므로, 다른 화면으로 옮겨 갈 때는 파일을 새로 불러 그 화면에서 시작한다(again)
  var whole = function (f) {
    if (D.readyState === 'loading') return setTimeout(function () { whole(f); }, 30);
    var h = page(P.find(new URL(f.url))), n = f.n = (f.n || 0) + 1, at = 0; f.up = false; f.whole = true;
    // 정상 창은 기존 함수를 그대로 부른다. 읽을 수 없는 엔딩 창에만 메시지 연결을 설치한다.
    if (C.id === 'not-on-my-bridge' && !childKey) h = h.replace('frame.contentWindow.openEnding', '(frame.__pkEnding || frame.contentWindow.openEnding)');
    f.wants = []; h.replace(/<script\b[\s\S]*?<\/script>/gi, '').replace(/<iframe\b[^>]*?\sid="([^"]+)"/gi, function (m, id) { f.wants.push(id); }); // 게임이 처음부터 제 안에 여는 창
    if (f.el && f.el.parentNode) f.el.parentNode.removeChild(f.el); f.el = null; P.whole = true; P.wants = f.wants.length;
    [bar, face, dlg].forEach(function (e) { if (e && e.parentNode) e.parentNode.removeChild(e); }); // 문서를 새로 열면 그 안에 있던 것에 걸어 둔 일이 다 풀린다. 빼놓았다가 도로 얹는다
    try { D.open(); } catch (e) { return dress(), say('old'); }
    hear();
    (function more() {
      var cut = h.indexOf('<\/script>', at + 200000), end = cut < 0 ? h.length : cut + 9; D.write(h.slice(at, end)); at = end;
      if (at < h.length) setTimeout(more, 0); else D.close();
    })();
    setTimeout(function () { if (f.n === n && !f.up) { dress(); say('old'); } }, 5000);
  };
  // 새 문서를 열 때만 넘기는 자료. 다운로드하는 기록 파일에는 sessionStorage와 방문 이력을 담지 않는다.
  var recent = function () { return { errors: P.errors.slice(-3), notes: P.notes.slice(-2) }; };
  var pending = false, previous = null, transfer = null;
  var again = function (to) {
    if (leaving) return;
    var next = { pk: C.id, d: kept.d, s: session, go: to, trail: trail, prior: recent(), way: 2 };
    if (transfer) next.writes = transfer();
    var timer, url, failed = function () {
      clearTimeout(timer);
      if (url) URL.revokeObjectURL(url);
      if (previous) trail = previous;
      previous = null; pending = leaving = false;
      P.note('transition', to.url); note(true); say('moveFailed'); watch();
    };
    leaving = true;
    // 거절되어도 예외가 나지 않는 앱이 있다. 이전 문서가 계속 살아 있으면 다시 조작할 수 있게 한다.
    timer = setTimeout(failed, 7000);
    try {
      if (shop) return shop.again(next);
      var encoded = JSON.stringify(next);
      // 격리된 창에서는 file: 재호출이 금지된다. 받은 내용으로만 다음 문서를 만든다.
      // 매번 새 URL을 사용한다. 이전 문서 소멸 시 그 문서가 만든 URL도 해제된다.
      var ram = P.boxed && session && (window !== window.parent || location.protocol !== 'file:');
      if (!ram) {
        try { window.name = encoded; ram = window.name !== encoded; } catch (e) { ram = true; }
      }
      if (!ram) return location.reload();
      if (!P.boxed || !session) return failed();
      next.hop = true;
      url = URL.createObjectURL(new Blob(parts(JSON.stringify(next)), { type: 'text/html;charset=utf-8' }));
      location.replace(url);
    } catch (e) { failed(); }
  };
  var schedule = function (to, from, pop) {
    if (pending || leaving) return;
    pending = true; previous = trail.slice();
    if (pop) trail.pop(); else if (from) trail.push(from);
    setTimeout(function () { pending = false; open(to); }, 0);
  };
  // 게임으로 바뀐 문서 위에 구석 얼굴과 알림판을 도로 얹는다. 게임의 모양과 섞이지 않게 따로 막아 둔다
  var host = null, css = D.querySelector('head style').textContent, dress = function () {
    if (childKey || !P.whole || host && D.documentElement.contains(host)) return; host = host || D.createElement('div');
    if (!host.firstChild && !host.shadowRoot) {
      var r = host.attachShadow ? host.attachShadow({ mode: 'open' }) : host, st = D.createElement('style'); st.textContent = (r === host ? '' : ':host{all:initial}') + css.replace(/^\s*html,body\{[^}]*\}/, '');
      host.style.cssText = 'position:fixed;left:0;top:0;width:0;height:0;z-index:2147483647'; [st, bar, face, dlg].forEach(function (e) { if (e) r.appendChild(e); });
      ['pointerdown', 'pointermove', 'pointerup', 'mousedown', 'mousemove', 'mouseup', 'click', 'dblclick', 'touchstart', 'touchmove', 'touchend', 'wheel', 'contextmenu', 'keydown', 'keyup', 'keypress'].forEach(function (k) { host.addEventListener(k, function (e) { e.stopPropagation(); }); });
    }
    D.documentElement.appendChild(host);
  };
  // 빈 창 하나를 붙여 본다. 붙이자마자 안을 못 들여다보는 곳은 기다려 볼 것도 없다.
  // 3D가 꺼져서 막힌 뒤에 사람이 새로고침하면 크롬은 이 문서만 바로 풀어 주고 안쪽 창은 2분을 더 막아 둔다. 그때도 창 없이 여기서 바로 연다
  var shut = function () { var e = D.createElement('iframe'), no = true; e.style.display = 'none'; stage.appendChild(e); try { no = !e.contentDocument || !!C.gl && no3d({ el: e }) === 'held' && !no3d({ whole: true }); } catch (x) { } if (e.parentNode) e.parentNode.removeChild(e); return no; };
  var open = function (to) {
    if (P.whole) return again(to);
    var old = first(), f = { el: null, url: to.url, state: to.state, nested: false, depth: 0 }, el;
    if (old) { try { stage.style.background = getComputedStyle(old.el.contentDocument.body).backgroundColor; } catch (e) { } old.el.remove(); }
    frames = [f]; fingers = 0; if (!way && shut()) way = 2; if (way > 1) return whole(f);
    el = f.el = D.createElement('iframe'); el.setAttribute('allow', 'autoplay *; fullscreen *; gamepad *; accelerometer *; gyroscope *; clipboard-write *; screen-wake-lock *'); el.allowFullscreen = true; el.title = C.title; put(f); stage.appendChild(el); watch();
  };

  P = window.__pack = {
    id: C.id, base: C.base, notes: [], errors: [], boxed: false,
    find: function (u) {
      if (u.origin !== home.origin || u.pathname.indexOf(home.pathname) !== 0) return null;
      var k; try { k = decodeURIComponent(u.pathname.slice(home.pathname.length)); } catch (e) { return null; }
      if (!k || k.slice(-1) === '/') k += 'index.html';
      if (has(k)) return k; if (P.notes.length < 200 && !/^arcade\//.test(k)) P.note('missing', k); return null;
    },
    boot: function (W) { var f = entry(W); if (f) { f.depth = 0; f.up = true; W.__pkid = C.id; deaf(W); } return f; },
    main: function () { return win(first()); },
    child: function () { return !!childKey; },
    text: text, bytes: bytes, uri: uri, mime: mime, sheets: C.sheets || {}, sheet: function (k) { return text(k).replace(/@@F:([^@]+)@@/g, function (m, f) { return uri(f); }); },
    blob: function (k, W) { var c = W.__blobs || (W.__blobs = {}); return c[k] || (c[k] = W.URL.createObjectURL(new W.Blob([isText(k) ? text(k) : bytes(k, W)], { type: mime(k) }))); },
    frame: function (el, url, W) {
      // 게임이 제거한 안쪽 창과 그 창의 자료는 붙잡고 있지 않는다.
      frames = frames.filter(function (x) { return !x.nested || x.el === el || !x.up || x.el.ownerDocument.documentElement.contains(x.el); });
      var f = frames.filter(function (x) { return x.el === el; })[0];
      // 아직 게임이 안 들어간 빈 창의 load 는 게임에 알리지 않는다
      if (f) f.url = url; else { frames.push(f = { el: el, url: url, nested: true, depth: 0 }); el.addEventListener('load', function (e) { if (!f.up || (f.channel && e.isTrusted)) e.stopImmediatePropagation(); }, true); }
      put(f);
    },
    // to 로 옮겨 간다. from 이 있으면 뒤로 가기로 돌아올 자리로 적어 둔다
    go: function (W, to, from) {
      var f = entry(W); if (!f) return; if (f.nested) { f.url = to.url; f.state = to.state; put(f); return; }
      schedule(to, from, false);
    },
    back: function (W) { if (trail.length) { schedule(trail[trail.length - 1], null, true); return true; } return false; },
    depth: function (W, n) { var f = entry(W); if (f) f.depth = n; watch(); },
    out: function (u, W) { if (u.indexOf(home.origin + '/') === 0) return card(true); link(u); },
    note: function (k, v) { P.notes.push(k + ' ' + String(v).slice(0, 200)); },
    error: function (m, line, url) { P.errors.push(m + ' @' + line + ' ' + url); if (/SyntaxError|Unexpected token|Unexpected identifier/.test(m) && !P.started) say('old'); },
    // n 은 화면에 닿은 손가락 수의 변화. 만지는 동안에는 구석 얼굴을 치워 두고, 5초 쉬면 도로 보여 준다
    touched: function (n) { P.started = true; fingers = Math.max(0, fingers + n); if (n <= 0) watch(); clearTimeout(rest); if (face) { face.classList.add('off'); if (!fingers) rest = setTimeout(function () { face.classList.remove('off'); }, 5000); } },
    ready: function (W, d) {
      var f = entry(W); if (!f || f.nested) return;
      if (childKey) { if (C.id !== 'not-on-my-bridge' || typeof W.openEnding === 'function') toParent('ready'); return; }
      dress(); say((f.wants || []).some(function (id) { return !d.getElementById(id); }) ? 'old' : ''); // 게임이 제 안에 여는 창까지 지워졌으면 여기서는 못 한다
      if (!f.whole) {
        var name = function () { if (d.title) D.title = d.title; }; name(); try { new MutationObserver(name).observe(d.head, { childList: true, subtree: true, characterData: true }); } catch (e) { }
        try { f.el.focus(); W.focus(); } catch (e) { }
      }
      watch();
      if (C.gl && !P.gl) { P.gl = 1; var k = no3d(f); if (k === 'held') held(f); else if (k) say(k); }
    },
    // 파일을 다시 연 뒤 사용 가능했던 저장소도 비어 있을 수 있다.
    // 이 게임이 직접 쓴 값만 다음 화면으로 한 번 전달한다.
    handoff: function (write) {
      transfer = write;
      return named && named.way === 2 && object(named.writes) ? named.writes : {};
    },
    temporary: function (k) { return !!boxes[k] || (k === 'sessionStorage' && !!session); },
    store: function (k) {
      if (k === 'localStorage') P.boxed = true;
      else if (!session) session = {};
      return boxes[k] || (boxes[k] = box(k));
    }
  };

  // ── 저장 ───────────────────────────────────────
  // 안드로이드에서 받은 파일을 바로 열면 브라우저가 저장을 막는다. 그때는 기록을 여기 들고 있다가,
  // 창이 새로 불릴 때를 위해 창 이름에 적어 두고, 「기록 저장」을 누르면 기록을 담은 새 파일을 만들어 준다.
  var boxes = {}, kept, object = function (v) { return v && typeof v === 'object' && !Array.isArray(v); };
  var parse = function (t) { try { var d = JSON.parse(t); return d && d.pk === C.id && object(d.d) ? d : null; } catch (e) { return null; } };
  var tag = D.getElementById('pk-record'), filed = parse(tag.textContent), named;
  try { named = parse(window.name); } catch (e) { }
  if (D.URL === 'about:srcdoc' && filed && typeof filed.child === 'string' && window !== window.parent) {
    childKey = filed.child; named = filed; filed = null; tag.textContent = '';
  }
  if (location.protocol === 'blob:' && filed && filed.hop === true) {
    named = filed; filed = null; tag.textContent = '';
  }
  kept = named || filed || { d: {} };
  var session = named && object(named.s) ? named.s : null, importSkipped = false;
  var strings = function (a, n) {
    return Array.isArray(a) ? a.slice(-n).filter(function (v) { return typeof v === 'string'; }).map(function (v) { return v.slice(0, 600); }) : [];
  };
  if (named && named.prior) {
    P.errors = strings(named.prior.errors, 3); P.notes = strings(named.prior.notes, 2);
  }
  var box = function (kind) {
    var data = kind === 'localStorage' ? kept.d : session, jot = soon, own = function (k) { return Object.prototype.hasOwnProperty.call(data, k); };
    if (childKey && kind === 'localStorage') jot = function () {
      if (C.id === 'floor3' && own('floor3-paji-best')) toParent('best', data['floor3-paji-best']);
    };
    var api = {
      getItem: function (k) { k = String(k); return own(k) ? data[k] : null; }, setItem: function (k, v) { data[String(k)] = String(v); jot(); }, removeItem: function (k) { delete data[String(k)]; jot(); },
      clear: function () { for (var k in data) delete data[k]; jot(); }, key: function (i) { return Object.keys(data)[i] || null; }
    };
    var size = function () { return Object.keys(data).length; };
    if (!window.Proxy) { Object.defineProperty(api, 'length', { get: size }); return api; }
    return new Proxy({}, {
      get: function (t, k) { return k === 'length' ? size() : Object.prototype.hasOwnProperty.call(api, k) ? api[k] : typeof k === 'string' && own(k) ? data[k] : undefined; }, set: function (t, k, v) { data[k] = String(v); jot(); return true; }, has: function (t, k) { return k in api || own(k); },
      deleteProperty: function (t, k) { delete data[k]; jot(); return true; }, ownKeys: function () { return Object.keys(data); }, getOwnPropertyDescriptor: function (t, k) { return own(k) ? { value: data[k], enumerable: true, configurable: true, writable: true } : undefined; }
    });
  };
  var pack1 = function () { return JSON.stringify({ pk: C.id, d: kept.d }); };
  // 떠날 때 적으면 늦다. 크롬은 새로고침이 시작된 뒤에 적은 창 이름을 버린다. 그래서 기록이 바뀌면 1초 안에 적어 둔다
  var due = 0, soon = function () { if (!due) due = setTimeout(function () { due = 0; note(); }, 1000); };
  var leaving = false, note = function (force) {
    if (childKey || leaving || (!P.boxed && !session && force !== true)) return;
    if (shop) return shop.note(kept.d, session, recent());
    try { window.name = JSON.stringify({ pk: C.id, d: kept.d, s: session, prior: recent() }); } catch (e) { }
  };
  // 저장이 되는 브라우저에서 기록이 든 파일을 열었을 때: 여기에 아직 기록이 없을 때만 옮겨 담는다
  if (filed) try { var ks = Object.keys(filed.d), any = ks.some(function (k) { return localStorage.getItem(k) !== null; }); if (!any) ks.forEach(function (k) { localStorage.setItem(k, filed.d[k]); });
    else importSkipped = ks.some(function (k) { return localStorage.getItem(k) !== filed.d[k]; }); } catch (e) { }
  // 새 파일은 지금 문서의 뼈대에 기록만 바꿔 끼워 만든다
  var bones = D.documentElement.cloneNode(true); [].forEach.call(bones.querySelectorAll('script'), function (s, i) { s.textContent = ''; s.setAttribute('data-i', i); });
  var shape = bones.outerHTML.split(/<script([^>]*?) data-i="(\d+)"([^>]*)><\/script>/), live = [].slice.call(D.scripts); bones = null;
  var parts = function (record) {
    var out = ['<!doctype html>\n', shape[0]];
    for (var i = 1; i < shape.length; i += 4) { var s = live[+shape[i + 1]]; out.push('<script' + shape[i] + shape[i + 2] + '>', s === tag ? record.replace(/</g, '\\u003c') : s.textContent, '<\/script>', shape[i + 3]); }
    return out;
  };
  var saveCopy = function () {
    var out = parts(pack1());
    var n = new Date(), z = function (x) { return ('0' + x).slice(-2); }, name = C.id + '-' + z(n.getMonth() + 1) + z(n.getDate()) + '-' + z(n.getHours()) + z(n.getMinutes()) + '.html';
    var a = D.createElement('a'), u = URL.createObjectURL(new Blob(out, { type: 'text/html' })); try { a.href = u; a.download = name; D.body.appendChild(a); a.click(); }
    finally { a.remove(); setTimeout(function () { URL.revokeObjectURL(u); }, 120000); }
    return name;
  };

  // ── 말 ─────────────────────────────────────────
  var pick = function (l) { l = String(l || '').toLowerCase(); return /^zh/.test(l) ? (/hant|tw|hk|mo/.test(l) ? 'zh-Hant' : 'zh-Hans') : C.words[l.slice(0, 2)] ? l.slice(0, 2) : ''; };
  var lang = function () {
    var d = null; try { d = P.main().document.documentElement.lang; } catch (e) { }
    var l = pick(d), i, n = navigator.languages && navigator.languages.length ? navigator.languages : [navigator.language]; if (l && C.langs) return l; for (l = '', i = 0; i < n.length && !l; i++) l = pick(n[i]); return l || 'ko';
  };
  var bar = D.getElementById('pk-say'), say = function (k) { if (k) dress(); bar.textContent = k ? C.words[lang()][k] : ''; bar.className = k && k !== 'wait' ? 'bad' : ''; bar.hidden = !k; };

  // 3D가 되는지. 안 되면 무슨 말을 할지를 돌려준다. 그래픽이 연달아 꺼지면 브라우저가 2분쯤 3D를 막는데(그때 까닭에 blocked 라고 적어 준다), 그것은 다른 브라우저로 열 일이 아니다.
  // 크롬은 창마다 따로 막으므로 반드시 게임이 든 창에서 켜 본다
  var no3d = function (f) {
    var c = win(f).document.createElement('canvas'), g = null, why = ''; c.addEventListener('webglcontextcreationerror', function (e) { why = e.statusMessage || ''; });
    try { g = c.getContext('webgl2') || c.getContext('webgl') || c.getContext('experimental-webgl'); } catch (e) { }
    if (!g) return /block/i.test(why) ? 'held' : 'gl'; var x = g.getExtension('WEBGL_lose_context'); if (x) x.loseContext(); return '';
  };
  // 막혔으면 알리고, 풀리면 게임을 다시 연다. 스스로 기다렸다가 다시 여는 게임(__revives)은 그냥 둔다.
  // 3D 없는 첫 화면에서 벌써 놀고 있으면(3D를 못 켰다는 오류도 안 났으면) 하던 것이 날아가지 않게 글만 치운다
  var held = function (f) {
    setTimeout(function () {
      if (win(f).__revives || first() !== f) return; say('held');
      var t = setInterval(function () { if (D.hidden) return; try { if (no3d(f)) return; } catch (e) { } clearInterval(t); say(''); if (first() === f && (!P.started || /webgl/i.test(P.errors.join()))) open({ url: f.url, state: f.state }); }, 3000);
    }, 1500);
  };

  // ── 얼굴을 누르면 나오는 창 ─────────────────────
  // 중국 본토에서는 사이트 주소를 눌러도 끝없이 불러오기만 한다
  var china = function () { try { return /^Asia\/(Shanghai|Urumqi|Chongqing|Harbin|Kashgar)$|^PRC$/.test(Intl.DateTimeFormat().resolvedOptions().timeZone); } catch (e) { return false; } };
  var dlg = D.getElementById('pk-card'), link = function (u) { var a = D.createElement('a'); a.__out = 1; a.href = u; a.target = '_blank'; a.rel = 'noopener noreferrer'; D.body.appendChild(a); a.click(); a.remove(); };
  var card = function (on) {
    if (on) {
      var w = C.words[lang()]; [].forEach.call(dlg.querySelectorAll('[data-w]'), function (e) { e.textContent = w[e.getAttribute('data-w')]; });
      dlg.querySelector('.pk-at').textContent = C.at ? (D.title || C.title) + ' · ' + w.at.replace('{at}', hgReportDate(C.at, 'day')) : ''; form(false);
      dlg.querySelector('.pk-save').hidden = !(P.boxed && Object.keys(kept.d).length); var notice = dlg.querySelector('.pk-saved'); notice.hidden = !importSkipped;
      if (importSkipped) notice.textContent = w.importSkipped; dlg.querySelector('.pk-shut-off').hidden = !china();
    }
    dlg.hidden = !on; watch(); if (on) dlg.querySelector('.pk-shut').focus(); else try { P.main().focus(); } catch (e) { }
  };
  // 오류 신고. 그때까지 난 오류와 못 찾은 파일을 같이 적는다
  var form = function (on) {
    var a = dlg.querySelector('.pk-main'), b = dlg.querySelector('.pk-form'), w = C.words[lang()]; a.hidden = !!on; b.hidden = !on; if (!on) { b.textContent = ''; return; }
    hgReport(b, { words: { report: w.report, ask: w.ask, info: w.info, send: w.mail, copy: w.copy, copied: w.copied, back: w.back, help: w.help }, to: C.links.mail.replace('mailto:', ''), name: D.title || C.title, id: C.id, at: C.at, gpu: P.boxed ? kept.d['hg-gpu'] : '', more: (shop ? ['in rental-shop file'] : []).concat(P.boxed ? ['storage blocked'] : []).concat(P.errors.slice(-3), P.notes.slice(-2)), back: function () { form(false); } });
  };
  var leave = function () { if (leaving) return; leaving = true; shop.leave(P.boxed ? kept.d : null); };
  if (shop) dlg.querySelector('.pk-more').setAttribute('data-w', 'other');
  dlg.addEventListener('click', function (e) {
    if (e.target.closest('.pk-bug')) return form(true);
    if (shop && e.target.closest('.pk-more')) return leave();
    var g = e.target.closest('[data-go]'); if (g) return link(C.links[g.getAttribute('data-go')]);
    if (e.target.closest('.pk-save')) {
      var p = dlg.querySelector('.pk-saved'), w = C.words[lang()];
      // 브라우저가 다운로드를 거부해도 click 자체는 성공한다. 실제 파일 확인을 부탁한다.
      try { p.textContent = w.saved.replace('{file}', saveCopy()); }
      catch (err) { P.note('download', err.name); p.textContent = w.saveFailed; }
      p.hidden = false; return;
    }
    if (e.target === dlg || e.target.closest('.pk-shut')) card(false);
  });
  // 이 문서 전체에 걸어 두는 일. 문서를 게임으로 바꾸면 풀리므로 그때 다시 건다
  var hear = function () {
    addEventListener('pagehide', note); addEventListener('beforeunload', note); D.addEventListener('visibilitychange', function () { if (D.hidden) note(); });
    addEventListener('keydown', function (e) { if (e.key !== 'Escape') return; P.esc = Date.now(); if (!dlg.hidden) card(false); });
    if (C.id === 'floor3' || C.id === 'not-on-my-bridge') addEventListener('message', relay);
    if (shop) addEventListener('message', function (e) { if (e.data && e.data.__shop === 'back' && e.source === window.parent) back(); });
  };
  hear();
  P.card = card; P.saveCopy = saveCopy; P.saying = function () { return bar.hidden ? '' : bar.textContent; };
  var face = D.getElementById('pk-face'); if (face) face.addEventListener('click', function () { card(true); });

  // ── 폰의 뒤로 가기 ─────────────────────────────
  // 방문 기록을 쌓지 않으므로 CloseWatcher 로 받는다. 크롬은 지금 만지고 있는(초점이 있는) 창에 걸어 둔 것만 듣는다. 그래서 게임이 든 창에도 하나씩 걸어 둔다.
  // 돌아갈 데가 있을 때만 듣는다. 대여점 파일 안에서는 언제나 진열장으로 돌아갈 수 있다. 글자판의 Esc 도 같은 신호를 보내는데, 그것은 게임이 알아서 한다
  var back = function () { if (!dlg.hidden) return card(false); var g = first(); if (g && g.back && g.back() || P.back()) return; if (shop) leave(); };
  var ears = [], deaf = function (W) { ears = ears.filter(function (e) { if (W && e.W !== W) return true; try { e.w.destroy(); } catch (x) { } return false; }); };
  var watch = function () {
    if (!window.CloseWatcher || !window.matchMedia || !matchMedia('(pointer:coarse)').matches) return;
    var f = first(), on = !dlg.hidden || trail.length || f && f.depth > 0 || shop;
    if (!on) return deaf();
    [window].concat(frames.filter(function (f) { return f.up; }).map(win)).forEach(function (W) {
      if (!W || ears.some(function (e) { return e.W === W; })) return;
      try { var w = new W.CloseWatcher(), e = { W: W, w: w }; w.onclose = function () { ears = ears.filter(function (x) { return x !== e; }); if (!(Date.now() - P.esc < 300)) back(); setTimeout(watch, 0); }; ears.push(e); } catch (x) { }
    });
  };
  window.__packReady = true;
  // 창 없이 돌다가 다른 화면으로 옮겨 가려고 파일을 새로 부른 것이면 거기서 이어 간다
  var validPage = function (item) {
    if (!item || typeof item.url !== 'string') return false;
    try { return /\.html$/i.test(P.find(new URL(item.url)) || ''); } catch (e) { return false; }
  };
  var go = named && validPage(named.go) ? named.go : null;
  if (named && named.way === 2) {
    way = 2; trail = Array.isArray(named.trail) ? named.trail.filter(validPage) : [];
    note(true);
  }
  open(go && go.url ? go : { url: C.base + (C.start || '') });
})();
