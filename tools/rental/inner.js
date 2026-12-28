/* 게임 화면 하나하나의 맨 앞에서 먼저 도는 코드.
   게임은 자기가 사이트에서 돌고 있다고 여긴다. 주소·이동·방문 기록·저장·파일 읽기를 전부 이 파일 안에서 처리해 준다. */
(function () {
  var P = window.__pack || window.parent.__pack, W = window, D = document, me = P.boot(W); // 창 없이 도는 때는 겉 화면의 것이 같은 window 에 있다
  if (!me) return;
  W.__pack = P; W.reopenPage = function () { return false; };
  var cur = new URL(me.url), dirty = false;

  // ── 주소 ───────────────────────────────────────
  var find = function (u) { var x; try { x = new URL(u, cur.href); } catch (e) { return null; } return P.find(x); };
  var fire = function (type, init, K) { var e; try { e = new K(type, init); } catch (x) { e = new Event(type); for (var k in init) try { Object.defineProperty(e, k, { value: init[k] }); } catch (y) { } } W.dispatchEvent(e); };
  var hist = [{ state: me.state === undefined ? null : me.state, url: cur.href }], at = 0, here = function () { return { url: cur.href, state: hist[at].state }; };
  var toHash = function (u, replace) {
    var old = cur.href; if (u.href === old) return;
    cur = u; if (replace) hist[at] = { state: null, url: u.href }; else { hist.length = ++at; hist.push({ state: null, url: u.href }); }
    P.depth(W, at);
    setTimeout(function () { fire('popstate', { state: null }, W.PopStateEvent); fire('hashchange', { oldURL: old, newURL: cur.href }, W.HashChangeEvent); }, 0);
  };
  var go = function (v, replace) {
    var u; try { u = new URL(String(v), cur.href); } catch (e) { return; }
    if (u.href.split('#')[0] === cur.href.split('#')[0] && u.href.indexOf('#') >= 0) return toHash(u, replace);
    if (P.find(u)) P.go(W, { url: u.href }, replace ? null : here()); else P.out(u.href, W);
  };
  var part = function (k) { return { enumerable: true, get: function () { return cur[k]; }, set: function (v) { var u = new URL(cur.href); u[k] = v; if (k === 'hash') toHash(u); else go(u.href); } }; };
  var loc = {
    assign: function (v) { go(v); }, replace: function (v) { go(v, true); }, reload: function () { P.go(W, here(), null); },
    toString: function () { return cur.href; }, ancestorOrigins: { length: 0 }
  };
  ['protocol', 'host', 'hostname', 'port', 'pathname', 'search', 'hash', 'origin'].forEach(function (k) { Object.defineProperty(loc, k, part(k)); });
  Object.defineProperty(loc, 'href', { enumerable: true, get: function () { return cur.href; }, set: function (v) { go(v); } });
  Object.defineProperty(W, '__loc', { get: function () { return loc; }, set: function (v) { go(v); } });
  Object.defineProperty(D, '__loc', { get: function () { return loc; }, set: function (v) { go(v); } });
  Object.defineProperty(W, '__url', { get: function () { return cur.href; } });
  W.__par = me.nested || P.child() ? W.parent : W; W.__top = me.nested ? P.main() : W; W.__fe = me.nested ? W.frameElement : null;
  W.__open = function (u) { var x; try { x = new URL(u, cur.href); } catch (e) { return null; } if (P.find(x)) P.go(W, { url: x.href }, here()); else P.out(x.href, W); return null; };

  // ── 나중에 불러 쓰는 모듈 ──────────────────────
  // 모듈은 전부 문서 맨 끝의 한 덩어리에 들어 있다. 그보다 먼저 부르면 그 덩어리가 돌 때까지 기다린다
  W.__imp = function (from, spec) {
    var k = decodeURIComponent(new URL(spec, new URL(from, P.base)).pathname.slice(new URL(P.base).pathname.length));
    var get = function () { var g = W.__mods && W.__mods[k]; if (g) return g(); P.note('import', k); return Promise.reject(new Error('import ' + k)); };
    return W.__mods || D.readyState !== 'loading' ? Promise.resolve().then(get) : new Promise(function (ok) { D.addEventListener('DOMContentLoaded', ok); }).then(get);
  };

  // ── 방문 기록 ─────────────────────────────────
  var step = function (n) {
    if (at + n < 0) return P.back(W);
    if (!n || at + n >= hist.length) return;
    at += n; var old = cur.href; cur = new URL(hist[at].url); P.depth(W, at);
    setTimeout(function () { fire('popstate', { state: hist[at].state }, W.PopStateEvent); if (old.split('#')[1] !== cur.href.split('#')[1]) fire('hashchange', { oldURL: old, newURL: cur.href }, W.HashChangeEvent); }, 0);
  };
  var put = function (add) { return function (s, t, u) {
    if (u != null) { var x = new URL(String(u), cur.href); cur = x; }
    try { s = s && typeof s === 'object' ? JSON.parse(JSON.stringify(s)) : s === undefined ? null : s; } catch (e) { }
    if (add) { hist.length = ++at; hist.push({ state: s, url: cur.href }); } else hist[at] = { state: s, url: cur.href };
    P.depth(W, at);
  }; };
  try {
    var H = W.history; H.pushState = put(true); H.replaceState = put(false);
    H.back = function () { step(-1); }; H.forward = function () { step(1); }; H.go = function (n) { n ? step(n) : loc.reload(); };
    Object.defineProperty(H, 'state', { configurable: true, get: function () { return hist[at].state; } });
    Object.defineProperty(H, 'length', { configurable: true, get: function () { return hist.length; } });
  } catch (e) { }
  me.back = function () { if (at > 0) { step(-1); return true; } return false; };

  // ── 저장 ───────────────────────────────────────
  var native = {}, writes = {}, carried = {};
  if (me.whole && !P.child()) carried = P.handoff(function () {
    var record = {};
    Object.keys(native).forEach(function (k) {
      var data = record[k] = Object.create(null);
      Object.keys(writes[k]).forEach(function (key) {
        try { var v = native[k].getItem(key); if (v !== null) data[key] = v; } catch (e) { }
      });
    });
    return record;
  });
  ['localStorage', 'sessionStorage'].forEach(function (k) {
    // 한 저장소만 막힐 수 있다. 다른 저장소의 정상 기록과 검사 키는 그대로 둔다.
    var ok = false;
    if (!P.temporary(k)) try {
      var storage = W[k], old = storage.getItem('__pk');
      storage.setItem('__pk', old === null ? '1' : old);
      if (old === null) storage.removeItem('__pk');
      ok = true;
    } catch (e) { }
    if (!ok) {
      storage = P.store(k); try { Object.defineProperty(W, k, { configurable: true, value: storage }); } catch (e) { }
    } else if (me.whole && !P.child()) {
      native[k] = storage; writes[k] = Object.create(null);
    }
    var previous = carried[k];
    if (previous && typeof previous === 'object') Object.keys(previous).forEach(function (key) {
      try {
        if (typeof previous[key] !== 'string') return;
        if (storage.getItem(key) === null) storage.setItem(key, previous[key]);
        if (ok && storage.getItem(key) === previous[key]) writes[k][key] = true;
      } catch (e) { }
    });
  });
  // 브라우저가 원래 갖고 있던 다른 게임의 기록은 읽어 내지 않는다.
  // 값을 적은 키만 기억하고, 지웠거나 비운 값은 옮기는 순간에 제외한다.
  if (Object.keys(native).length && W.Storage) try {
    var setItem = W.Storage.prototype.setItem;
    W.Storage.prototype.setItem = function (key, value) {
      setItem.apply(this, arguments);
      if (this === native.localStorage) writes.localStorage[String(key)] = true;
      if (this === native.sessionStorage) writes.sessionStorage[String(key)] = true;
    };
  } catch (e) { }
  try { D.cookie; } catch (e) { try { Object.defineProperty(D, 'cookie', { configurable: true, get: function () { return ''; }, set: function () { } }); } catch (x) { } }

  // ── 창끼리 주고받는 말 ─────────────────────────
  W.__pm = function (o, m, t) { var a = [].slice.call(arguments, 1); if (typeof t === 'string') a[1] = '*'; return o.postMessage.apply(o, a); };
  try {
    var od = Object.getOwnPropertyDescriptor(W.MessageEvent.prototype, 'origin');
    Object.defineProperty(W.MessageEvent.prototype, 'origin', { configurable: true, get: function () { var o = od.get.call(this); return this.source ? cur.origin : o; } });
  } catch (e) { }

  // ── 파일 읽기 ─────────────────────────────────
  // fetch 와 XMLHttpRequest 는 파일 안의 자료로 바로 답한다. 바깥 주소는 부르지 않고 곧바로 실패로 돌려준다
  var realFetch = W.fetch, outside = function (u) { return /^(https?|file|content|ftp|wss?):/i.test(u); };
  W.fetch = function (r, o) {
    var u = r && r.url ? r.url : String(r), f = /^(data|blob):/.test(u) ? null : find(u);
    if (f) return Promise.resolve(new W.Response(P.bytes(f, W), { status: 200, headers: { 'Content-Type': P.mime(f) } }));
    var x = ''; try { x = new URL(u, cur.href).href; } catch (e) { }
    if (/^(data|blob):/.test(x)) return realFetch.call(W, r, o);
    P.note('fetch', x || u); return Promise.reject(new TypeError('Failed to fetch'));
  };
  if (W.navigator.sendBeacon) try { W.navigator.sendBeacon = function (u) { P.note('beacon', String(u)); return false; }; } catch (e) { }
  var RealX = W.XMLHttpRequest;
  W.XMLHttpRequest = function () {
    var real = null, L = {}, t = this, f = null, u = '';
    t.readyState = 0; t.status = 0; t.statusText = ''; t.response = null; t.responseText = ''; t.responseType = ''; t.timeout = 0; t.withCredentials = false; t.upload = { addEventListener: function () { } }; t.responseURL = '';
    var say = function (k, more) { var e = { type: k, target: t, currentTarget: t, lengthComputable: true, loaded: 0, total: 0 }; for (var i in more) e[i] = more[i]; if (typeof t['on' + k] === 'function') t['on' + k].call(t, e); (L[k] || []).slice().forEach(function (g) { g.call(t, e); }); };
    t.addEventListener = function (k, g) { (L[k] = L[k] || []).push(g); }; t.removeEventListener = function (k, g) { L[k] = (L[k] || []).filter(function (x) { return x !== g; }); };
    t.open = function (m, a) {
      u = String(a); f = null;
      if (/^(data|blob):/.test(u)) { real = new RealX(); real.open(m, u, true); } else f = find(u);
      t.readyState = 1; say('readystatechange');
    };
    t.setRequestHeader = function () { }; t.overrideMimeType = function () { }; t.getResponseHeader = function (h) { return /content-type/i.test(h) && f ? P.mime(f) : null; }; t.getAllResponseHeaders = function () { return ''; };
    t.abort = function () { f = null; u = null; if (real) real.abort(); };
    t.send = function () {
      if (real) { real.responseType = t.responseType; ['load', 'error', 'progress', 'loadend', 'timeout'].forEach(function (k) { real.addEventListener(k, function (e) { t.readyState = 4; t.status = real.status; t.response = real.response; try { t.responseText = real.responseText; } catch (x) { } if (k === 'load') say('readystatechange'); say(k, { loaded: e.loaded, total: e.total }); }); }); real.send(); return; }
      setTimeout(function () {
        if (u === null) return;
        if (!f) { P.note('xhr', u); t.readyState = 4; say('readystatechange'); say('error'); say('loadend'); return; }
        var b = P.bytes(f, W), n = b.byteLength; t.status = 200; t.statusText = 'OK'; t.responseURL = u;
        if (t.responseType === 'arraybuffer') t.response = b.buffer; else if (t.responseType === 'blob') t.response = new W.Blob([b], { type: P.mime(f) });
        else { t.responseText = P.text(f); t.response = t.responseType === 'json' ? JSON.parse(t.responseText) : t.responseText; }
        t.readyState = 4; say('progress', { loaded: n, total: n }); say('readystatechange'); say('load', { loaded: n, total: n }); say('loadend', { loaded: n, total: n });
      }, 0);
    };
  };
  ['UNSENT', 'OPENED', 'HEADERS_RECEIVED', 'LOADING', 'DONE'].forEach(function (k, i) { W.XMLHttpRequest[k] = i; W.XMLHttpRequest.prototype[k] = i; });

  // ── 그림·소리·코드를 붙이는 태그 ───────────────
  var hook = function (K, k, map) {
    var C = W[K] && W[K].prototype; if (!C) return; var d = Object.getOwnPropertyDescriptor(C, k); if (!d || !d.set) return;
    Object.defineProperty(C, k, { configurable: true, enumerable: d.enumerable, get: function () { return this['__' + k] !== undefined ? this['__' + k] : d.get.call(this); },
      set: function (v) { var s = String(v), f = /^(data|blob|javascript|about):/i.test(s) ? null : find(s); if (f) { this['__' + k] = new URL(s, cur.href).href; map.call(this, f, function (x) { d.set.call(this, x); }.bind(this)); } else { delete this['__' + k]; if (outside(s)) return dead(this, K, s); this.__dead = 0; d.set.call(this, v); } } });
  };
  // 바깥 주소는 부르지 않고, 못 받았다고 바로 알려 준다. 코드 태그는 문서에 붙을 때 알린다
  var dead = function (el, K, s) { P.note(K, s); if (K === 'HTMLScriptElement') el.__dead = 1; else setTimeout(function () { el.dispatchEvent(new Event('error')); }, 0); };
  var pic = function (f, set) { set(P.uri(f)); }, snd = function (f, set) { set(P.blob(f, W)); };
  hook('HTMLImageElement', 'src', pic); hook('HTMLInputElement', 'src', pic); hook('HTMLVideoElement', 'poster', pic);
  hook('HTMLMediaElement', 'src', snd); hook('HTMLSourceElement', 'src', snd);
  var set1 = function (v) { return String(v).split(/,\s+/).map(function (c) { var a = c.trim().split(/\s+/), f = /^(data|blob):/.test(a[0]) ? null : find(a[0]); if (f) a[0] = P.uri(f); return a.join(' '); }).join(', '); };
  ['HTMLImageElement', 'HTMLSourceElement'].forEach(function (K) { var C = W[K].prototype, d = Object.getOwnPropertyDescriptor(C, 'srcset'); if (d && d.set) Object.defineProperty(C, 'srcset', { configurable: true, enumerable: d.enumerable, get: d.get, set: function (v) { d.set.call(this, set1(v)); } }); });
  hook('HTMLIFrameElement', 'src', function (f) { P.frame(this, this.__src, W); });
  hook('HTMLScriptElement', 'src', function (f) { this.__pk = f; });
  // 미리 받기는 할 일이 없으니 받았다고 알리고, 글꼴 줄은 파일 안의 것으로 바꿔 붙인다
  var LD = Object.getOwnPropertyDescriptor(W.HTMLLinkElement.prototype, 'href');
  Object.defineProperty(W.HTMLLinkElement.prototype, 'href', { configurable: true, enumerable: true, get: function () { return this.__href !== undefined ? this.__href : LD.get.call(this); }, set: function (v) { var s = String(v); if (/^(data|blob):/.test(s)) { delete this.__href; LD.set.call(this, v); } else { try { this.__href = new URL(s, cur.href).href; } catch (e) { this.__href = s; } this.__lk = 1; } } });
  var link = function (l) {
    l.__lk = 0; var u = l.__href, rel = String(l.rel).toLowerCase(), k = P.sheets[u] || (/stylesheet/.test(rel) ? find(u) : null), good = true;
    if (/stylesheet/.test(rel)) { if (k) { var s = D.createElement('style'); s.textContent = P.sheet(k); setTimeout(function () { (l.parentNode || D.head).insertBefore(s, l.parentNode ? l : null); }, 0); } else { good = false; P.note('link', u); } }
    else if (/icon/.test(rel)) { var f = find(u); if (f) LD.set.call(l, P.uri(f)); return; }
    setTimeout(function () { l.dispatchEvent(new Event(good ? 'load' : 'error')); }, 0);
  };
  var TAGS = { IMG: 'src', INPUT: 'src', AUDIO: 'src', VIDEO: 'src', SOURCE: 'src', IFRAME: 'src', SCRIPT: 'src' }, setA = W.Element.prototype.setAttribute;
  W.Element.prototype.setAttribute = function (k, v) {
    if (typeof k === 'string' && k.toLowerCase() === 'src' && TAGS[this.tagName] && !/^(data|blob|about|javascript):/i.test(String(v)) && (find(v) || outside(String(v)))) { this.src = v; return; }
    if (typeof k === 'string' && k.toLowerCase() === 'srcset') v = set1(v);
    if (typeof k === 'string' && k.toLowerCase() === 'href' && this.tagName === 'LINK') { this.href = v; return; }
    if (this.namespaceURI === 'http://www.w3.org/2000/svg' && /^(xlink:)?href$/i.test(k) && this.tagName.toLowerCase() === 'image' && String(v).charAt(0) !== '#' && find(v)) v = P.uri(find(v));
    return setA.call(this, k, v);
  };
  // 코드 태그는 붙이는 순간 안에 든 코드를 돌리고 load 를 알린다
  var run = function (s) { if (s && s.tagName === 'LINK' && s.__lk) return link(s); if (s && s.tagName === 'SCRIPT' && s.__dead) { s.__dead = 0; setTimeout(function () { s.dispatchEvent(new Event('error')); }, 0); return; } if (s && s.tagName === 'SCRIPT' && s.__pk) { var f = s.__pk; s.__pk = null; setA.call(s, 'data-from', f); s.text = P.text(f); setTimeout(function () { s.dispatchEvent(new Event('load')); }, 0); } };
  [['Node', 'appendChild'], ['Node', 'insertBefore'], ['Element', 'append'], ['Element', 'prepend'], ['Element', 'after'], ['Element', 'before'], ['Node', 'replaceChild']].forEach(function (x) {
    var C = W[x[0]].prototype, o = C[x[1]]; if (!o) return;
    C[x[1]] = function () { for (var i = 0; i < arguments.length; i++) run(arguments[i]); return o.apply(this, arguments); };
  });
  // 글로 붙이는 태그 안의 파일 이름도 바꿔 준다
  var tagRe = /<(?:img|audio|video|source|iframe|image|input)\b[^>]*>/gi, atRe = /(\s)(src|poster|href|xlink:href)\s*=\s*("([^"]*)"|'([^']*)'|([^\s"'>]+))/gi;
  var fix = function (h) {
    if (typeof h !== 'string' || !/<(img|audio|video|source|iframe|image|input)\b/i.test(h)) return h;
    return h.replace(tagRe, function (t) { return t.replace(atRe, function (m, sp, k, q, a, b, c) { var v = a !== undefined ? a : b !== undefined ? b : c, f = !v || /^(data|blob|about|#)/i.test(v) ? null : find(v.replace(/&amp;/g, '&')); return !f ? m : sp + (/^<iframe/i.test(t) ? 'data-pk-src="' + v + '"' : k + '="' + (/^<(audio|video|source)/i.test(t) && k === 'src' ? P.blob(f, W) : P.uri(f)) + '"'); }); });
  };
  var frames = function (root) { if (root && root.querySelectorAll) [].forEach.call(root.querySelectorAll('iframe[data-pk-src]'), function (f) { var v = f.getAttribute('data-pk-src'); f.removeAttribute('data-pk-src'); f.src = v; }); };
  ['innerHTML', 'outerHTML'].forEach(function (k) { var C = W.Element.prototype, d = Object.getOwnPropertyDescriptor(C, k); if (!d) return; Object.defineProperty(C, k, { configurable: true, enumerable: d.enumerable, get: d.get, set: function (v) { var h = fix(v), p = k === 'innerHTML' ? this : this.parentNode; d.set.call(this, h); if (h !== v) frames(p); } }); });
  var ins = W.Element.prototype.insertAdjacentHTML; W.Element.prototype.insertAdjacentHTML = function (w, h) { var x = fix(h); ins.call(this, w, x); if (x !== h) frames(this.parentNode || this); };
  D.addEventListener('DOMContentLoaded', function () { frames(D); });
  // 따로 도는 일꾼(Worker). 일꾼 안에서는 파일을 부를 길이 없으므로, 불러오라는 코드를 그 자리에 펼쳐 넣어 만든다
  var alone = function (code) {
    code = code.replace(/importScripts\(\s*((?:"[^"\n]*"|'[^'\n]*'|\s|,)+)\)/g, function (m, l) { var q = l.match(/"[^"\n]*"|'[^'\n]*'/g) || [], g = q.map(function (x) { return find(x.slice(1, -1)); }); return q.length && g.every(Boolean) ? g.map(function (f) { return alone(P.text(f)); }).join('\n;\n') + '\n;' : m; });
    return code;
  }, shim = function (code) {
    code = alone(code); if (!/\b__(loc|pm|par|top|url|fe|open)\b/.test(code)) return code;
    var u = {}; ['href', 'protocol', 'host', 'hostname', 'pathname', 'search', 'hash', 'origin'].forEach(function (k) { u[k] = cur[k]; });
    return 'var __loc=' + JSON.stringify(u) + ',__url=__loc.href,__par=self,__top=self,__fe=null,__open=function(){return null},__pm=function(o,m,t){return typeof t==="string"?o.postMessage(m):o.postMessage(m,t)};\n' + code;
  };
  var RB = W.Blob, isJs = function (o) { return o && /javascript/.test(o.type || ''); };
  if (W.Worker) {
    W.Blob = function (parts, o) { return new RB(isJs(o) && parts && parts.length === 1 && typeof parts[0] === 'string' ? [shim(parts[0])] : parts || [], o); }; W.Blob.prototype = RB.prototype;
    var RW = W.Worker; W.Worker = function (u, o) { var s = String(u), f = /^(data|blob):/.test(s) ? null : find(s); return new RW(f ? W.URL.createObjectURL(new RB([shim(P.text(f))], { type: 'text/javascript' })) : u, o); }; W.Worker.prototype = RW.prototype;
  }

  // ── 눌러서 가는 링크 ───────────────────────────
  // 게임이 스스로 처리하는 링크는 그대로 두고, 나머지만 파일 안에서 옮겨 가거나 바깥으로 연다
  W.addEventListener('click', function (e) {
    var a = e.target && e.target.closest ? e.target.closest('a[href],area[href]') : null; if (!a || a.__out) return;
    var h = a.getAttribute('href') || a.getAttribute('xlink:href'); if (!h || /^(blob|data|javascript):/i.test(h) || a.hasAttribute('download')) return;
    var own = false, stop = e.preventDefault; stop.call(e); try { e.preventDefault = function () { own = true; }; Object.defineProperty(e, 'defaultPrevented', { configurable: true, get: function () { return own; } }); } catch (x) { }
    setTimeout(function () { if (own) return; if (h.charAt(0) === '#') { var t = h.length > 1 && D.getElementById(decodeURIComponent(h.slice(1))); toHash(new URL(h, cur.href)); if (t) t.scrollIntoView(); return; } if (/^(mailto|tel):/i.test(h)) return P.out(h, W); go(h); }, 0);
  }, true);

  // ── 도중에 멈췄을 때 까닭을 겉 화면에 알린다 ────
  W.addEventListener('error', function (e) { if (e.message) P.error(String(e.message), e.lineno, me.url); });
  W.addEventListener('unhandledrejection', function (e) { P.error('promise ' + String(e.reason && (e.reason.stack || e.reason.message) || e.reason).slice(0, 400), 0, me.url); });
  // 이 문서가 게임일 때는 구석 얼굴과 신고 창의 입력도 여기서 먼저 받는다.
  // 얼굴을 누르자마자 숨기면 뒤따르는 click이 밑의 게임으로 새어 나간다.
  var inMenu = function (e) {
    if (!me.whole) return false;
    var el = e.target; // 그림자 트리 바깥에서는 안쪽 버튼 대신 그 트리를 붙인 요소가 보인다
    if (el && el.shadowRoot && el.shadowRoot.querySelector('#pk-card')) return true;
    for (; el; el = el.parentNode) if (el.id === 'pk-face' || el.id === 'pk-card') return true;
    return false;
  };
  W.addEventListener('pointerdown', function (e) { if (!inMenu(e)) P.touched(1); }, true);
  ['pointerup', 'pointercancel'].forEach(function (k) { W.addEventListener(k, function (e) { if (!inMenu(e)) P.touched(-1); }, true); });
  W.addEventListener('keydown', function (e) {
    var menu = inMenu(e); if (!menu) P.touched(0);
    if (e.key === 'Escape') { P.esc = Date.now(); if (menu) P.card(false); }
  }, true);
  D.addEventListener('DOMContentLoaded', function () { P.ready(W, D); });
  // 옛날 엔진에 없는 함수
  var A = Array.prototype;
  if (!A.at) Object.defineProperty(A, 'at', { configurable: true, writable: true, value: function (i) { i = Math.trunc(i) || 0; return this[i < 0 ? i + this.length : i]; } });
  if (!String.prototype.at) Object.defineProperty(String.prototype, 'at', { configurable: true, writable: true, value: function (i) { i = Math.trunc(i) || 0; return this[i < 0 ? i + this.length : i]; } });
  if (!A.flat) Object.defineProperty(A, 'flat', { configurable: true, writable: true, value: function (d) { d = d === undefined ? 1 : d; return d < 1 ? this.slice() : this.reduce(function (o, v) { return o.concat(Array.isArray(v) ? v.flat(d - 1) : [v]); }, []); } });
  if (!A.flatMap) Object.defineProperty(A, 'flatMap', { configurable: true, writable: true, value: function (f, t) { return this.map(f, t).flat(); } });
  if (!A.findLast) Object.defineProperty(A, 'findLast', { configurable: true, writable: true, value: function (f, t) { for (var i = this.length; i--;) if (f.call(t, this[i], i, this)) return this[i]; } });
  if (!A.findLastIndex) Object.defineProperty(A, 'findLastIndex', { configurable: true, writable: true, value: function (f, t) { for (var i = this.length; i--;) if (f.call(t, this[i], i, this)) return i; return -1; } });
  if (!W.Element.prototype.replaceChildren) W.Element.prototype.replaceChildren = function () { while (this.lastChild) this.removeChild(this.lastChild); this.append.apply(this, arguments); };
  if (!String.prototype.replaceAll) Object.defineProperty(String.prototype, 'replaceAll', { configurable: true, writable: true, value: function (a, b) { return a instanceof RegExp ? this.replace(a, b) : typeof b === 'function' ? this.split(a).map(function (x, i, l) { return i < l.length - 1 ? x + b(a) : x; }).join('') : this.split(a).join(b); } });
  if (!W.globalThis) W.globalThis = W;
  if (!W.queueMicrotask) W.queueMicrotask = function (f) { Promise.resolve().then(f); };
  if (!W.structuredClone) W.structuredClone = function (o) {
    var seen = new Map(), c = function (v) {
      if (!v || typeof v !== 'object') return v; if (seen.has(v)) return seen.get(v);
      if (v instanceof Date) return new Date(+v); if (v instanceof RegExp) return new RegExp(v.source, v.flags); if (v instanceof ArrayBuffer) return v.slice(0); if (ArrayBuffer.isView(v)) return v instanceof DataView ? new DataView(v.buffer.slice(0), v.byteOffset, v.byteLength) : v.slice();
      var r = Array.isArray(v) ? [] : v instanceof Map ? new Map() : v instanceof Set ? new Set() : {}; seen.set(v, r);
      if (v instanceof Map) v.forEach(function (x, k) { r.set(c(k), c(x)); }); else if (v instanceof Set) v.forEach(function (x) { r.add(c(x)); }); else Object.keys(v).forEach(function (k) { r[k] = c(v[k]); }); return r;
    }; return c(o);
  };
  [W.CanvasRenderingContext2D, W.Path2D, W.OffscreenCanvasRenderingContext2D].forEach(function (K) {
    if (K && !K.prototype.roundRect) K.prototype.roundRect = function (x, y, w, h, r) {
      r = r === undefined ? [0] : typeof r === 'number' || !r.length ? [r] : [].slice.call(r); r = r.map(function (v) { return typeof v === 'object' ? v.x || 0 : +v || 0; });
      var a = r[0], b = r.length > 1 ? r[1] : a, c = r.length > 2 ? r[2] : a, d = r.length > 3 ? r[3] : b, k = Math.min(1, Math.abs(w) / Math.max(a + b, c + d, 1e-9), Math.abs(h) / Math.max(a + d, b + c, 1e-9)); a *= k; b *= k; c *= k; d *= k;
      var sx = w < 0 ? -1 : 1, sy = h < 0 ? -1 : 1, X = x + w, Y = y + h;
      this.moveTo(x + sx * a, y); this.lineTo(X - sx * b, y); this.quadraticCurveTo(X, y, X, y + sy * b); this.lineTo(X, Y - sy * c); this.quadraticCurveTo(X, Y, X - sx * c, Y); this.lineTo(x + sx * d, Y); this.quadraticCurveTo(x, Y, x, Y - sy * d); this.lineTo(x, y + sy * a); this.quadraticCurveTo(x, y, x + sx * a, y); this.closePath();
    };
  });
  if (!('inert' in W.HTMLElement.prototype)) {
    Object.defineProperty(W.HTMLElement.prototype, 'inert', { configurable: true, get: function () { return this.hasAttribute('inert'); }, set: function (v) { if (v) setA.call(this, 'inert', ''); else this.removeAttribute('inert'); } });
    var st = D.createElement('style'); st.textContent = '[inert],[inert] *{pointer-events:none!important;-webkit-user-select:none!important;user-select:none!important}'; D.head.appendChild(st);
  }
  if (!Object.fromEntries) Object.fromEntries = function (l) { var o = {}; for (var p of l) o[p[0]] = p[1]; return o; };
  if (!Object.hasOwn) Object.hasOwn = function (o, k) { return Object.prototype.hasOwnProperty.call(o, k); };
  if (!Promise.allSettled) Promise.allSettled = function (l) { return Promise.all([].slice.call(l).map(function (p) { return Promise.resolve(p).then(function (v) { return { status: 'fulfilled', value: v }; }, function (r) { return { status: 'rejected', reason: r }; }); })); };
  if (!Promise.any) Promise.any = function (l) { return new Promise(function (ok, no) { var n = l.length, es = []; if (!n) no(new Error('empty')); [].forEach.call(l, function (p, i) { Promise.resolve(p).then(ok, function (e) { es[i] = e; if (!--n) no(es[0]); }); }); }); };
  if (W.crypto && !W.crypto.randomUUID) try { W.crypto.randomUUID = function () { var h = [].map.call(W.crypto.getRandomValues(new Uint8Array(16)), function (b) { return ('0' + b.toString(16)).slice(-2); }).join(''); return h.slice(0, 8) + '-' + h.slice(8, 12) + '-4' + h.slice(13, 16) + '-a' + h.slice(17, 20) + '-' + h.slice(20); }; } catch (e) { }
})();
