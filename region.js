// 한국 IP 로 접속하면 게임을 제공하지 않습니다.
//
// 오락실과 모든 게임 페이지가 <head> 맨 앞(charset 바로 다음)의 짧은 코드로 이 파일 하나를 부릅니다.
// 막는 기준은 접속한 IP 의 나라 하나입니다. 해외 IP 로 접속하면 열립니다.
// 기기 시간대가 서울이면 게임을 세워 둔 채로 IP 부터 확인합니다. 시간대만 보고 막지는 않습니다.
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
  var ME = '1066e3641f1a110aff9dc6829f5f40f567542ef10b42d2b87b22d4caf69eaae8'; // 제작자 확인용 주소의 열쇠를 되돌릴 수 없게 바꾼 값
  var KEEP = 12 * 60 * 60 * 1000; // 해외 IP 로 한 번 확인된 기기에 다시 물어보는 간격

  // 접속한 IP 의 나라를 알려 주는 곳. 둘째는 IPv4 로만 접속되는 곳이라, IPv6 만 다른 나라로 잡히는 경우까지 가려냅니다.
  var ASK = [
    ['https://www.cloudflare.com/cdn-cgi/trace', /^loc=([A-Z0-9]{2})\s*$/m],
    ['https://ipv4.icanhazip.com/cdn-cgi/trace', /^loc=([A-Z0-9]{2})\s*$/m],
    ['https://api.country.is/', /"country"\s*:\s*"([A-Z]{2})"/],
    ['https://get.geojs.io/v1/ip/country.json', /"country"\s*:\s*"([A-Z]{2})"/]
  ];

  var here = document.currentScript;
  var inHead = !!here && !here.async; // 뒤따르는 게임 코드보다 먼저 실행되고 있는지
  var params = query();
  var card = null;

  if (!BLOCK) { if (params.me || params.region) clean(); return; }
  if (isMe()) return;
  if (params.region === 'kr') { if (inHead) { hold(); showKorea(); } return; }

  var known = String(load('hg-country') || nameTag() || '').split(' ');
  var test = /^ask([1-4]?)$/.exec(params.region || ''); // ?region=ask : 한국 기기처럼 먼저 확인시켜 보는 시험용
  if (!test && known[0] && known[0] !== 'KR' && Date.now() - known[1] < KEEP) return;
  if (test && test[1]) ASK = [ASK[test[1] - 1]];

  // 한국에 있을 것 같은 기기는 게임을 세워 두고 먼저 확인하고, 나머지는 게임을 바로 열고 뒤에서 확인합니다.
  var stopped = inHead && (!!test || known[0] === 'KR' || seoul());
  var asked = 0, waiting = 0, saidKorea = false, finished = false, left = false;
  if (stopped) {
    hold();
    setTimeout(function () { if (!finished) { if (saidKorea) korea(); else ask(2); } }, 3000);
    setTimeout(function () { if (!finished) { if (saidKorea) korea(); else unknown(); } }, 10000);
  }
  ask(!stopped ? 1 : known[0] === 'KR' ? ASK.length : 2); // 전에 한국으로 잡혔던 기기는 처음부터 네 곳 모두 확인합니다

  // 안내 화면을 띄워 둔 채 다른 앱에 갔다 오거나 연결이 바뀌면, 새로고침하지 않아도 접속 위치를 다시 확인합니다.
  var last = 0;
  if (stopped) {
    document.addEventListener('visibilitychange', again);
    window.addEventListener('online', again);
    if (navigator.connection && navigator.connection.addEventListener) navigator.connection.addEventListener('change', again);
  }

  /* ── 접속한 나라 ──────────────────────────────────────── */

  // 한 곳이라도 해외라고 하면 엽니다. 늦게 온 대답도 받습니다.
  function ask(n) {
    if (window.fetch) while (n-- > 0 && asked < ASK.length) send(ASK[asked++]);
    if (!waiting) settle();
  }

  function send(place) {
    var open = true;
    waiting++;
    function done(country) {
      if (!open) return;
      open = false; waiting--;
      if (country && country !== 'KR') { away(country); return; }
      if (country) { saidKorea = true; if (finished) korea(); }
      if (!waiting) settle();
    }
    fetch(place[0], { cache: 'no-store', credentials: 'omit', referrerPolicy: 'no-referrer' })
      .then(function (r) { return r.text(); })
      .then(function (t) { var m = place[1].exec(t); done(m && m[1] !== 'XX' ? m[1] : ''); })
      .catch(function () { done(''); });
  }

  function again() {
    if (Date.now() - last < 5000 || document.hidden || !finished || left) return;
    last = Date.now();
    recheck();
    setTimeout(recheck, 3000);
  }

  function recheck() {
    if (window.fetch && !document.hidden && !left) ASK.forEach(send);
  }

  function settle() {
    if (finished || left) return;
    if (saidKorea && asked >= Math.min(2, ASK.length)) korea();
    else if (window.fetch && asked < ASK.length) ask(1);
    else if (saidKorea) korea();
    else unknown();
  }

  function away(country) {
    var tag = country + ' ' + Date.now(), kept = save('hg-country', tag);
    if (left) return;
    finished = true;
    if (!stopped) return;
    left = true;
    if (!kept) window.name = 'hg-country=' + tag; // 저장이 막힌 브라우저에서는 이 탭에만 적어 둡니다
    if (params.region) location.replace(location.pathname + rest() + location.hash);
    else location.reload();
  }

  function korea() {
    if (left) return;
    finished = true;
    var kept = save('hg-country', 'KR ' + Date.now());
    if (stopped) showKorea();
    else if (kept) { left = true; location.reload(); }
    else { left = true; location.replace(location.pathname + '?region=kr'); }
  }

  function unknown() {
    if (left) return;
    finished = true;
    if (stopped) draw('접속 위치 확인', '접속 위치를<br>확인하지 못했습니다.', '잠시 뒤에 다시 확인해 주세요.', 'Your location could not be checked.', location.pathname + location.search, '다시 확인');
  }

  function nameTag() {
    var m = /^hg-country=(.+)$/.exec(window.name || '');
    return m ? m[1] : '';
  }

  function seoul() {
    var zone = '';
    try { zone = Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch (e) {}
    return zone === 'Asia/Seoul' || zone === 'ROK';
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

  // 이 뒤에 오는 게임 코드는 전부 글자로만 취급되어 하나도 실행되지 않습니다.
  function hold() {
    document.write('<plaintext id="hg-rest" style="display:none">');
    var head = document.head, box = document.createElement('div'), css = document.createElement('style');
    [['viewport', 'width=device-width,initial-scale=1,viewport-fit=cover'], ['color-scheme', 'only light'],
      ['theme-color', '#E7EAE6'], ['robots', 'noindex']].forEach(function (p) {
      var m = document.createElement('meta');
      m.name = p[0]; m.content = p[1]; head.appendChild(m);
    });
    document.title = '접속 위치 확인';
    css.textContent =
      'html,body{margin:0;padding:0;height:100%;color-scheme:only light}' +
      '#hg-notice{position:fixed;top:0;right:0;bottom:0;left:0;overflow:auto;display:flex;box-sizing:border-box;' +
      'padding:24px 18px calc(24px + env(safe-area-inset-bottom));color:#1B2430;text-align:center;word-break:keep-all;' +
      'font-family:"Pretendard Variable",Pretendard,-apple-system,BlinkMacSystemFont,"Apple SD Gothic Neo","Malgun Gothic","Noto Sans KR",sans-serif;' +
      'background-color:#E7EAE6;background-image:linear-gradient(#D3D8D2 1px,transparent 1px),linear-gradient(90deg,#D3D8D2 1px,transparent 1px);background-size:72px 72px}' +
      '#hg-notice>div{margin:auto;width:100%;max-width:400px;box-sizing:border-box;padding:34px 22px 30px;background:#fff;border:3px solid #1B2430;box-shadow:6px 6px 0 #1B2430}' +
      '#hg-notice>.wait{animation:hg-in 1ms .6s both}@keyframes hg-in{from{opacity:0}to{opacity:1}}' +
      '#hg-notice h1{margin:0;font-size:24px;line-height:1.45;font-weight:800;letter-spacing:-.03em}' +
      '#hg-notice p{margin:12px 0 0;font-size:14px;line-height:1.5;color:#5A6470}' +
      '#hg-notice p+p{margin-top:4px}' +
      '#hg-notice .why{margin-top:14px;font-size:16px;line-height:1.65;color:#1B2430;text-wrap:balance}' +
      '#hg-notice .why+p{margin-top:16px}' +
      // 샷다 내린 가게 앞에 안내를 띄워 둔 모습. --u 는 배경 그림의 1픽셀이 화면에서 차지하는 길이
      '#hg-notice.shut{--u:calc(100vw/1080);padding-top:calc(var(--u)*452);background:#8f4636 url(/arcade/shutter-m.webp) top center/100% auto no-repeat local}' +
      '#hg-notice.shut>div{width:min(79vw,306px);max-width:none;padding:28px 14px 26px;box-shadow:6px 6px 0 #1B2430,0 18px 36px rgba(0,0,0,.42)}#hg-notice.shut p[lang]{font-size:13px}' +
      '@media (min-aspect-ratio:1/1){#hg-notice.shut{--u:max(calc(100vw/1920),calc(100vh/1200));padding-top:calc(var(--u)*452);background-image:url(/arcade/shutter-w.webp);background-size:calc(var(--u)*1920) auto}}' +
      '@media (min-aspect-ratio:1/1) and (max-height:520px){#hg-notice.shut{padding-top:18px}#hg-notice.shut>div{margin:auto 3.4vw auto auto}}' +
      '#hg-notice a{display:inline-block;margin-top:26px;padding:13px 20px;border:3px solid #1B2430;background:#1A3E8C;color:#fff;font-size:16px;font-weight:800;letter-spacing:-.02em;text-decoration:none;box-shadow:4px 4px 0 #1B2430}' +
      '#hg-notice a:active{transform:translate(4px,4px);box-shadow:0 0 0 #1B2430}' +
      '#hg-notice a:focus-visible{outline:4px solid #F26B1D;outline-offset:3px}';
    head.appendChild(css);
    box.id = 'hg-notice';
    box.innerHTML = '<div class="wait"><h1>접속 위치를<br>확인하고 있습니다.</h1><p lang="en">Checking your location.</p></div>';
    card = box.firstChild;
    document.body.insertBefore(box, document.body.firstChild);
    document.addEventListener('DOMContentLoaded', function () {
      var left = document.getElementById('hg-rest');
      if (left) left.parentNode.removeChild(left);
    });
  }

  function showKorea() {
    card.parentNode.className = 'shut';
    draw('한국에서는 게임을 제공하지 않습니다', '게임물관리위원회에서<br>공문이 날아와서<br>한국 접속을 막았습니다.',
      '한국에서는 게임을 제공하지 않습니다.</p><p>지금 접속 위치: 대한민국', 'Games are not available in South Korea.', '/aaffffffffff123/', '메인 페이지로 가기');
  }

  function draw(title, head, line, english, href, label) {
    if (!card.className && document.title === title) return; // 이미 같은 안내가 떠 있음
    document.title = title;
    card.className = '';
    card.innerHTML = '<h1>' + head + '</h1><p class="why">' + line + '</p><p lang="en">' + english + '</p><a target="_top">' + label + '</a>';
    card.lastChild.setAttribute('href', href);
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

  function rest() {
    var keep = location.search.replace(/^\?/, '').split('&').filter(function (p) { return p && !/^(me|region)=/.test(p); });
    return keep.length ? '?' + keep.join('&') : '';
  }

  // 열쇠가 주소창에 남아 다른 사람에게 같이 공유되지 않게 지웁니다.
  function clean() {
    try { history.replaceState(history.state, '', location.pathname + rest() + location.hash); } catch (e) {}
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
