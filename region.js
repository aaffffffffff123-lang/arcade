// 한국에서는 게임을 제공하지 않습니다.
//
// 오락실과 모든 게임 페이지가 <head> 맨 앞(charset 바로 다음)의 짧은 코드로 이 파일 하나를 부릅니다.
// 해외에서는 이 파일을 기다리지 않고 게임이 바로 열립니다.
// 한국으로 보는 경우: 기기 시간대가 서울이거나, 접속한 IP 가 한국일 때. 하나라도 맞으면 막습니다.
// 만화(hyeomgyu)와 홈(aaffffffffff123)은 이 파일을 부르지 않습니다. 한국에서도 그대로 열립니다.
//
// 전부 다시 열려면 아래 BLOCK 을 false 로 바꾸면 됩니다.
//
// 새 게임을 올릴 때는 그 게임의 모든 HTML 에 아래 코드를 그대로 넣어야 합니다. <meta charset> 바로 다음 줄입니다.
//
// <script>/* 한국에는 게임을 제공하지 않습니다. 내용은 /arcade/region.js 에 있습니다. */
// (function(){var k=/[?&](me|region)=/.test(location.search);
// try{k=k||/^(Asia\/Seoul|ROK)$/.test(Intl.DateTimeFormat().resolvedOptions().timeZone)||/^KR/.test(localStorage.getItem('hg-country'))}catch(e){}
// document.write('<script src="/arcade/region.js"'+(k?'':' async')+'><\/script>')})();</script>

(function () {
  'use strict';

  var BLOCK = true;
  var ME = '1066e3641f1a110aff9dc6829f5f40f567542ef10b42d2b87b22d4caf69eaae8'; // 본인용 주소의 열쇠를 되돌릴 수 없게 바꾼 값
  var KEEP = 12 * 60 * 60 * 1000; // 해외로 확인된 기기의 접속 국가를 다시 물어보는 간격

  var here = document.currentScript;
  var inHead = !!here && !here.async; // 뒤따르는 게임 코드보다 먼저 실행되고 있는지
  var params = query();

  if (!BLOCK) { if (params.me || params.region) clean(); return; }
  if (isMe()) return;

  if (params.region === 'kr' || seoul()) {
    if (inHead) notice(); else reopen('KR');
    return;
  }

  var known = String(load('hg-country') || '').split(' ');
  if (known[0] === 'KR') {
    if (inHead) notice();
    ask(true); // 그사이 해외로 나갔으면 다시 엽니다
  } else if (!known[0] || !(Date.now() - known[1] < KEEP)) {
    ask(false);
  }

  /* ── 한국인지 ─────────────────────────────────────────── */

  function seoul() {
    var zone = '';
    try { zone = Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch (e) {}
    if (zone) return zone === 'Asia/Seoul' || zone === 'ROK';
    return new Date().getTimezoneOffset() === -540 && /^ko/i.test(navigator.language || '');
  }

  function ask(blocked) {
    if (!window.fetch) return;
    fetch('https://www.cloudflare.com/cdn-cgi/trace', { cache: 'no-store', credentials: 'omit', referrerPolicy: 'no-referrer' })
      .then(function (r) { return r.text(); })
      .then(function (t) {
        var m = /^loc=([A-Z0-9]{2})\s*$/m.exec(t);
        if (!m) return;
        var kr = m[1] === 'KR';
        if (kr !== blocked) reopen(m[1]); else save('hg-country', m[1] + ' ' + Date.now());
      })
      .catch(function () {}); // 확인이 안 되면 그냥 둡니다
  }

  function reopen(country) {
    if (save('hg-country', country + ' ' + Date.now())) location.reload();
    else if (country === 'KR') location.replace(location.pathname + '?region=kr');
  }

  /* ── 본인 기기 ────────────────────────────────────────── */

  function isMe() {
    if (params.me) {
      clean();
      if (sha256(params.me) === ME) { save('hg-me', params.me); return true; }
    }
    var kept = load('hg-me');
    return !!kept && sha256(kept) === ME;
  }

  /* ── 안내 화면 ────────────────────────────────────────── */

  function notice() {
    // 이 뒤에 오는 게임 코드는 전부 글자로만 취급되어 하나도 실행되지 않습니다.
    document.write('<plaintext id="hg-rest" style="display:none">');
    var head = document.head, box = document.createElement('div');
    meta('viewport', 'width=device-width,initial-scale=1,viewport-fit=cover');
    meta('color-scheme', 'only light');
    meta('theme-color', '#E7EAE6');
    meta('robots', 'noindex');
    document.title = '한국에서는 게임을 제공하지 않습니다';
    var css = document.createElement('style');
    css.textContent =
      'html,body{margin:0;padding:0;height:100%;color-scheme:only light}' +
      '#hg-notice{position:fixed;inset:0;top:0;right:0;bottom:0;left:0;overflow:auto;display:flex;box-sizing:border-box;' +
      'padding:24px 18px calc(24px + env(safe-area-inset-bottom));color:#1B2430;text-align:center;word-break:keep-all;' +
      'font-family:"Pretendard Variable",Pretendard,-apple-system,BlinkMacSystemFont,"Apple SD Gothic Neo","Malgun Gothic","Noto Sans KR",sans-serif;' +
      'background-color:#E7EAE6;background-image:linear-gradient(#D3D8D2 1px,transparent 1px),linear-gradient(90deg,#D3D8D2 1px,transparent 1px);background-size:72px 72px}' +
      '#hg-notice>div{margin:auto;width:100%;max-width:400px;box-sizing:border-box;padding:34px 22px 30px;background:#fff;border:3px solid #1B2430;box-shadow:6px 6px 0 #1B2430}' +
      '#hg-notice h1{margin:0;font-size:24px;line-height:1.45;font-weight:800;letter-spacing:-.03em}' +
      '#hg-notice p{margin:12px 0 0;font-size:14px;line-height:1.5;color:#5A6470}' +
      '#hg-notice a{display:inline-block;margin-top:26px;padding:13px 20px;border:3px solid #1B2430;background:#1A3E8C;color:#fff;font-size:16px;font-weight:800;letter-spacing:-.02em;text-decoration:none;box-shadow:4px 4px 0 #1B2430}' +
      '#hg-notice a:active{transform:translate(4px,4px);box-shadow:0 0 0 #1B2430}' +
      '#hg-notice a:focus-visible{outline:4px solid #F26B1D;outline-offset:3px}';
    head.appendChild(css);
    box.id = 'hg-notice';
    box.innerHTML = '<div><h1>한국에서는 게임을<br>제공하지 않습니다.</h1>' +
      '<p lang="en">Games are not available in South Korea.</p>' +
      '<a href="/hyeomgyu/" target="_top">혐규만화 보러 가기</a></div>';
    document.body.insertBefore(box, document.body.firstChild);
    document.addEventListener('DOMContentLoaded', function () {
      var rest = document.getElementById('hg-rest');
      if (rest) rest.parentNode.removeChild(rest);
    });
    function meta(name, content) {
      var m = document.createElement('meta');
      m.name = name; m.content = content; head.appendChild(m);
    }
  }

  /* ── 자잘한 것 ────────────────────────────────────────── */

  function query() {
    var out = {};
    location.search.replace(/^\?/, '').split('&').forEach(function (p) {
      var i = p.indexOf('=');
      if (i > 0) { try { out[p.slice(0, i)] = decodeURIComponent(p.slice(i + 1)); } catch (e) {} }
    });
    return out;
  }

  // 열쇠가 주소창에 남아 다른 사람에게 같이 공유되지 않게 지웁니다.
  function clean() {
    var rest = location.search.replace(/^\?/, '').split('&').filter(function (p) { return p && !/^(me|region)=/.test(p); });
    try { history.replaceState(history.state, '', location.pathname + (rest.length ? '?' + rest.join('&') : '') + location.hash); } catch (e) {}
  }

  function load(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function save(k, v) { try { localStorage.setItem(k, v); return localStorage.getItem(k) === v; } catch (e) { return false; } }

  function sha256(text) {
    var K = [], H = [], n = 2, i, j;
    function frac(x) { return ((x - Math.floor(x)) * 4294967296) | 0; }
    for (; K.length < 64; n++) {
      for (i = 2; i * i <= n && n % i; i++);
      if (i * i > n) { if (H.length < 8) H.push(frac(Math.pow(n, 1 / 2))); K.push(frac(Math.pow(n, 1 / 3))); }
    }
    var bytes = unescape(encodeURIComponent(text)), len = bytes.length, words = [];
    for (i = 0; i < len; i++) words[i >> 2] |= bytes.charCodeAt(i) << (24 - (i % 4) * 8);
    words[len >> 2] |= 0x80 << (24 - (len % 4) * 8);
    var size = (((len + 8) >> 6) + 1) * 16;
    for (i = 0; i < size; i++) words[i] |= 0;
    words[size - 1] = len * 8;
    function rot(x, c) { return (x >>> c) | (x << (32 - c)); }
    for (i = 0; i < size; i += 16) {
      var w = words.slice(i, i + 16), a = H.slice();
      for (j = 0; j < 64; j++) {
        if (j > 15) {
          var x = w[j - 15], y = w[j - 2];
          w[j] = (w[j - 16] + (rot(x, 7) ^ rot(x, 18) ^ (x >>> 3)) + w[j - 7] + (rot(y, 17) ^ rot(y, 19) ^ (y >>> 10))) | 0;
        }
        var t1 = (a[7] + (rot(a[4], 6) ^ rot(a[4], 11) ^ rot(a[4], 25)) + ((a[4] & a[5]) ^ (~a[4] & a[6])) + K[j] + w[j]) | 0;
        var t2 = ((rot(a[0], 2) ^ rot(a[0], 13) ^ rot(a[0], 22)) + ((a[0] & a[1]) ^ (a[0] & a[2]) ^ (a[1] & a[2]))) | 0;
        a = [(t1 + t2) | 0, a[0], a[1], a[2], (a[3] + t1) | 0, a[4], a[5], a[6]];
      }
      for (j = 0; j < 8; j++) H[j] = (H[j] + a[j]) | 0;
    }
    return H.map(function (v) { return ('0000000' + (v >>> 0).toString(16)).slice(-8); }).join('');
  }
})();
