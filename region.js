// 접속한 나라에 따라 페이지를 다르게 보여 주는 파일입니다. 모든 페이지가 <head> 맨 앞(charset 바로 다음)의 짧은 코드로 이 파일 하나를 부릅니다.
//
// 아래 BLOCK 이 false 이면 아무것도 하지 않고 전부 그대로 엽니다.
// BLOCK 이 true 이면 한국 IP 로 접속했을 때 이렇게 됩니다. 해외 IP 로 접속하면 전부 그대로입니다.
//   OPEN 에 적힌 게임 : 그대로 열립니다. 광고와 후원 없이 무료로 공개하는 게임입니다.
//   나머지 게임       : 샷다 내린 안내 화면이 뜨고 게임은 실행되지 않습니다.
//   오락실            : 열립니다. OPEN 에 없는 게임 카드에는 "한국에서 이용불가" 뱃지가 붙고, 후원 버튼이 보이지 않습니다.
//   홈과 만화         : 열립니다. 후원 버튼만 보이지 않습니다.
//
// 기준은 접속한 IP 의 나라 하나입니다. 기기 시간대가 서울이면 막는 게임은 세워 둔 채로 IP 부터 확인합니다. 시간대만 보고 막지는 않습니다.
//
// 새 게임을 올릴 때는 그 게임의 모든 HTML 에 아래 코드를 그대로 넣어야 합니다. <meta charset> 바로 다음 줄입니다.
//
// 한국에서도 열 게임이면 OPEN 에 저장소 이름을 더합니다. 적지 않으면 한국에서는 막힙니다.
//
// <script>/* 한국에서 열 게임과 막을 게임은 /arcade/region.js 에 있습니다. */
// (function(){var k=/[?&](me|region)=/.test(location.search);
// try{k=k||/^(Asia\/Seoul|ROK)$/.test(Intl.DateTimeFormat().resolvedOptions().timeZone)||/^KR/.test(localStorage.getItem('hg-country'))}catch(e){}
// document.write('<script src="/arcade/region.js"'+(k?'':' async')+'><\/script>')})();</script>

(function () {
  'use strict';

  var BLOCK = false;

  // 한국에서도 여는 게임 (주소의 저장소 이름)
  var OPEN = [
    'belittle',          // 나 깎아내리기
    'crying-bowl',       // CRYING BOWL
    'deep-down',         // 침잠하기
    'egotrip',           // 인정욕구 채우기
    'floor3',            // 심야물류센터 3층
    'forklift',          // 지게차 연수원
    'jine',              // 지네 못 걷기
    'jockey-rider',      // 자키 라이더
    'lean-on-me',        // 기대기
    'pigeon',            // 비둘기 게임
    'pull-together',     // 아슬아슬 인간 탑 쌓기
    'room-of-thought',   // 사유의 방
    'self-esteem-meter', // 에스팀랩
    'selflove',          // 스스로를 사랑하기
    'spider',            // 거미살이
    'split'              // 나에게서 도망치기
  ];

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

  // 막지 않고 한국에서 볼 모습만 바꾸는 페이지: 오락실 목록, 홈, 만화
  var place = location.pathname.split('/')[1] || '';
  var arcade = /^\/arcade\/(index\.html)?$/.test(location.pathname);
  var soft = arcade || place === 'aaffffffffff123' || place === 'hyeomgyu';

  if (!BLOCK) { if (params.me || params.region) clean(); return; }
  if (isMe()) return;
  if (!soft && OPEN.indexOf(place) >= 0) return;
  if (params.region === 'kr') { if (soft) mark(true); else if (inHead) { hold(); showKorea(); } return; }

  var known = String(load('hg-country') || nameTag() || '').split(' ');
  var test = /^ask([1-4]?)$/.exec(params.region || ''); // ?region=ask : 한국 기기처럼 먼저 확인시켜 보는 시험용
  if (!test && known[0] && known[0] !== 'KR' && Date.now() - known[1] < KEEP) return;
  if (test && test[1]) ASK = [ASK[test[1] - 1]];

  // 한국에 있을 것 같은 기기는 게임을 세워 두고 먼저 확인하고, 나머지는 게임을 바로 열고 뒤에서 확인합니다.
  // 오락실, 홈, 만화는 세워 두지 않습니다. 한국 화면으로 먼저 보여 주고, 해외로 확인되면 그 자리에서 되돌립니다.
  var guess = !!test || known[0] === 'KR' || seoul();
  var stopped = !soft && inHead && guess;
  var asked = 0, waiting = 0, saidKorea = false, finished = false, left = false;
  if (stopped) {
    hold();
    setTimeout(function () { if (!finished) { if (saidKorea) korea(); else ask(2); } }, 3000);
    setTimeout(function () { if (!finished) { if (saidKorea) korea(); else unknown(); } }, 10000);
  }
  if (soft && guess) mark(true);
  if (soft && !arcade && !test && known[0] === 'KR' && Date.now() - known[1] < KEEP) return; // 홈과 만화는 후원 버튼만 다르므로 매번 묻지 않습니다
  ask(!stopped && !(soft && guess) ? 1 : known[0] === 'KR' ? ASK.length : 2); // 전에 한국으로 잡혔던 기기는 처음부터 네 곳 모두 확인합니다

  // 안내 화면을 띄워 둔 채 다른 앱에 갔다 오거나 연결이 바뀌면, 새로고침하지 않아도 접속 위치를 다시 확인합니다.
  var last = 0;
  if (stopped || soft) {
    document.addEventListener('visibilitychange', again);
    window.addEventListener('online', again);
    window.addEventListener('pageshow', function (e) { if (e.persisted) again(); });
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
    if (Date.now() - last < 5000 || document.hidden || !finished || left || (soft && !marked())) return;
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
    if (soft) { mark(false); if (params.region) clean(); return; }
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
    if (soft) mark(true);
    else if (stopped) showKorea();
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

  /* ── 오락실, 홈, 만화의 한국 화면 ─────────────────────── */

  function marked() { return document.documentElement.classList.contains('hg-kr'); }

  function mark(on) {
    if (on && !document.getElementById('hg-kr-css')) {
      var css = document.createElement('style'), shut = '.game[href]' + OPEN.map(function (id) { return ':not([href$="/' + id + '/"])'; }).join('');
      css.id = 'hg-kr-css';
      css.textContent =
        '.hg-kr #coinBtn,.hg-kr #supportOvl,.hg-kr #supportCoin,.hg-kr #supportModal{display:none!important}' +
        '.hg-kr ' + shut + '{background:#EEF0EC;color:#7C868D}' +
        '.hg-kr ' + shut + '::before{background:#AEB6AF}' +
        '.hg-kr ' + shut + ' .ico{filter:grayscale(1);opacity:.5}' +
        '.hg-kr ' + shut + '::after{content:"한국에서 이용불가";position:absolute;top:-13px;right:-9px;z-index:2;padding:6px 8px 7px;border:3px solid #1B2430;' +
        'background:#E0301E;color:#fff;font-size:12.5px;font-weight:800;letter-spacing:-.045em;line-height:1;white-space:nowrap;box-shadow:2px 2px 0 #1B2430}' +
        [['en', 'Not available in Korea'], ['ja', '韓国では利用不可'], ['zh-Hans', '韩国不可用'], ['zh-Hant', '韓國無法使用']].map(function (p) {
          return '.hg-kr:lang(' + p[0] + ') ' + shut + '::after{content:"' + p[1] + '"}';
        }).join('');
      document.head.appendChild(css);
    }
    document.documentElement.classList.toggle('hg-kr', on);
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
    draw('한국에서는 이 게임을 제공하지 않습니다', '게임물관리위원회에서<br>공문이 날아와서<br>한국 접속을 막았습니다.',
      '한국에서는 이 게임을 제공하지 않습니다.</p><p>지금 접속 위치: 대한민국', 'This game is not available in South Korea.', '/arcade/', '오락실로 가기');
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

/* ── 한 번 열린 게임을 방문자 기기에 저장해 두기 ───────────── */

// 깃허브 연결이 자주 끊기는 곳(중국 등)에서도 한 번 열어 본 게임은 다시 열리게 합니다. 저장하고 꺼내는 일은 /keep.js 가 합니다.
// 한국 시간대 기기에는 저장하지 않습니다. 위에서 BLOCK 을 켰을 때 저장해 둔 것으로 열리는 일이 없게 하려는 것입니다.
// 끄려면 STORE 를 false 로 바꿉니다. 방문자가 다음에 들어올 때 저장해 둔 것도 지워집니다.
(function () {
  'use strict';

  var STORE = true;

  var place = location.pathname.split('/')[1] || '', sw = null, zone = '', sent = false;
  try { sw = window.caches && navigator.serviceWorker; } catch (e) {}
  if (!sw || !place || place === 'aaffffffffff123' || place === 'hyeomgyu') return;
  try { zone = Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch (e) {}
  var use = STORE && zone !== 'Asia/Seoul' && zone !== 'ROK' ? start : forget;

  if (document.readyState === 'complete') setTimeout(use, 1500);
  else {
    window.addEventListener('load', function () { setTimeout(use, 1500); });
    setTimeout(use, 12000); // 글꼴 하나가 늦어 load 가 안 끝나는 때
  }

  function start() {
    if (sent || document.getElementById('hg-notice')) return;
    sent = true;
    try { localStorage.setItem('hg-keep', '1'); } catch (e) {}
    sw.register('/keep.js', { scope: '/' }).then(function () { return sw.ready; }).then(function (reg) {
      [0, 20, 60, 180].forEach(function (s) { setTimeout(tell, s * 1000, reg); }); // 하다가 새로 받은 소리나 그림도 같이 저장
    }).catch(function () {});
  }

  function tell(reg) {
    if (!reg.active || document.getElementById('hg-notice')) return;
    var list = window.performance && performance.getEntriesByType ? performance.getEntriesByType('resource') : [];
    reg.active.postMessage({
      keep: place, path: location.pathname, url: location.href.split('#')[0], made: Date.parse(document.lastModified) || 0,
      seen: list.map(function (r) { return r.name; }).filter(function (n) { return /^https?:/.test(n); })
    });
  }

  // 다른 나라에서 저장한 기기가 한국 시간대로 바뀌었거나 STORE 를 껐을 때
  function forget() {
    var had = !!sw.controller;
    if (sent) return;
    sent = true;
    try { had = had || !!localStorage.getItem('hg-keep'); localStorage.removeItem('hg-keep'); } catch (e) {}
    if (!had) return;
    sw.getRegistrations().then(function (list) {
      var on = false;
      list.forEach(function (reg) {
        var w = reg.active || reg.waiting || reg.installing;
        if (!w || w.scriptURL !== location.origin + '/keep.js') return;
        on = true;
        w.postMessage({ forget: 1 });
      });
      if (!on) caches.keys().then(function (names) { names.forEach(function (n) { if (/^keep\d/.test(n)) caches.delete(n); }); });
    }).catch(function () {});
  }
})();
