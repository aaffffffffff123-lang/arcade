// 접속한 나라에 따라 페이지를 다르게 보여 주는 파일입니다. 모든 페이지가 <head> 맨 앞(charset 바로 다음)의 짧은 코드로 이 파일 하나를 부릅니다. 맨 아래에는 게임을 방문자 기기에 저장해 두는 코드(STORE)도 있으니, 파일을 통째로 바꿀 때는 같이 옮겨 주세요.
//
// 스위치는 넷입니다. 넷 다 false 이면 아무것도 하지 않고 전부 원본 그대로 엽니다. 해외 IP 로 접속하면 스위치와 상관없이 전부 원본 그대로입니다.
//
// MILD_ON 이 true 이면 한국 IP 로 접속했을 때 MILD 에 적힌 게임만 한국판으로 엽니다. 다른 게임은 원본 그대로이고, 오락실에서는 한국판으로 열리는 게임 카드에만 뱃지가 붙습니다. 오락실 후원 버튼은 그대로 보이지만, 누르면 한국에서는 게임에 대한 후원을 받지 않는다는 안내가 뜹니다.
//
// BLOCK 이 true 이면 MILD_ON 과 상관없이, 한국 IP 로 접속했을 때 이렇게 됩니다. "막아" 하면 켜는 스위치입니다.
//   OPEN 에 적힌 게임 : 원본 그대로 열립니다.
//   MILD 에 적힌 게임 : 안내를 먼저 띄우고 한국판으로 엽니다. 게임 코드가 window.HG_MILD 를 보고 바꾸고, 화면 위쪽에는 "한국 전용 좁밥 버전" 글상자가 내내 떠 있습니다.
//   나머지 게임       : 샷다 내린 안내 화면이 뜨고 게임은 실행되지 않습니다.
//   홈과 만화         : 언제나 그대로 열립니다.
//   오락실            : 열립니다. 샷다가 뜨는 게임 카드에는 "한국에서 이용불가" 뱃지와 "좁밥버전 준비중" 팻말, 한국판으로 열리는 게임 카드에는 "한국 전용 좁밥 버전" 뱃지가 붙고, 후원 버튼을 누르면 한국에서는 게임에 대한 후원을 받지 않는다는 안내가 뜹니다.
//   대여점            : 열립니다. OPEN 에 적힌 게임만 파일을 받을 수 있고, 나머지는 진열장에 그대로 보이면서 다운로드만 안 됩니다.
//
// SHUT_FILES 가 true 이면 게임은 건드리지 않고, 한국 IP 로 접속했을 때 대여점에서 OPEN 에 없는 게임의 다운로드만 막습니다. "다운로드만 막아" 하면 켜는 스위치입니다.
//
// SHUT_MILD 가 true 이면 게임은 건드리지 않고, 한국 IP 로 접속했을 때 대여점에서 MILD 에 적힌 게임과, 그 원본들이 같이 들어 있는 대여점 파일의 다운로드만 막습니다. 나머지 게임은 그대로 받을 수 있습니다. 이미 받은 파일 안에서는 전부 그대로 열립니다.
//
// 기준은 접속한 IP 의 나라 하나입니다. 기기 시간대가 서울이면 막는 게임은 세워 둔 채로 IP 부터 확인합니다. 시간대만 보고 막지는 않습니다.
//
// 어디에서 접속하든 한국 화면을 미리 볼 수 있습니다. 지금 켜 둔 스위치대로 보이고, BLOCK 과 MILD_ON 을 둘 다 꺼 두었으면 BLOCK 을 켰을 때의 모습으로 보입니다.
//   ?region=preview : 그 탭에서는 계속 한국 화면으로 보입니다. ?region=off 로 끝냅니다.
//   ?region=block   : 위와 같은데 언제나 BLOCK 을 켰을 때의 모습으로 보입니다.
//   ?region=kr      : 그 페이지만 한 번 한국 화면으로 봅니다.
//
// 새 게임을 올릴 때는 그 게임의 모든 HTML 에 아래 코드를 그대로 넣어야 합니다. <meta charset> 바로 다음 줄입니다.
// 한국에서도 열 게임이면 OPEN 이나 MILD 에 저장소 이름을 더합니다. 적지 않으면 BLOCK 을 켰을 때 한국에서는 막힙니다.
//
// <script>/* 한국에서 열 게임과 막을 게임은 /arcade/region.js 에 있습니다. */
// (function(){var k=/[?&](me|region)=/.test(location.search);
// try{k=k||/^(Asia\/Seoul|ROK)$/.test(Intl.DateTimeFormat().resolvedOptions().timeZone)||/^KR/.test(localStorage.getItem('hg-country'))}catch(e){}
// document.write('<script src="/arcade/region.js"'+(k?'':' async')+'><\/script>')})();</script>
//
// 이 코드는 한국 기기에서 이 파일이 올 때까지 게임을 세워 둡니다. HTML 이 큰 게임은 그동안 빈 화면이 길어지므로 셋째 줄(try)을 아래처럼 바꿔 둡니다. (belittle, jine, selflove, whale)
// 그러면 게임이 먼저 뜹니다. 막아야 하는 게임이면 처음 온 기기에서는 게임이 잠깐 보였다가 막히고, 그 게임 이름으로 표시(hg-gate-이름)를 남겨 다음부터는 먼저 확인합니다.
//
// try{k=k||!!localStorage.getItem('hg-gate-'+location.pathname.split('/')[1])}catch(e){}

(function () {
  'use strict';

  var BLOCK = false;
  var MILD_ON = true;
  var SHUT_FILES = false;
  var SHUT_MILD = true;

  // 막을 때도 한국에서 원본 그대로 여는 게임 (주소의 저장소 이름). 여기 없는 게임이 막힙니다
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
    'not-on-my-bridge',  // 생명의 다리
    'pigeon',            // 비둘기 게임
    'pull-together',     // 아슬아슬 인간 탑 쌓기
    'roach',             // 바퀴벌레
    'room-of-thought',   // 사유의 방
    'self-esteem-meter', // 에스팀랩
    'self-pity-defense', // 자기연민 디펜스
    'selflove',          // 스스로를 사랑하기
    'spider',            // 거미살이
    'split',             // 나에게서 도망치기
    'whale'              // 고래 칭찬하기
  ];

  // 한국에서는 한국판으로 여는 게임
  var MILD = [
    'block-puzzle',      // 블록 퍼즐
    'kcwf',              // 한국창작인복지재단
    'friendhazard',      // 친구하자드
    'meaning-of-life',   // 삶의 의미
    'self-cultivation',  // 나 기르기
    'kings-orbit',       // FIRST CONTACTS
    'ironfist',          // 鉄拳
    'sajudosa',          // 사주도사
    'plucking-negative-energy' // 부정적인 생각 뽑기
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
  var note = null; // 한국판에 들어가기 전에 띄우는 안내

  // 막지 않고 한국에서 볼 모습만 바꾸는 페이지: 오락실 목록과 한국판이 있는 게임
  var place = location.pathname.split('/')[1] || '';
  var rental = /^\/arcade\/rental\/(index\.html)?$/.test(location.pathname); // 대여점: 언제나 열리고, 막을 때는 다운로드만 막습니다 (closedPacks)
  var arcade = rental || /^\/arcade\/(index\.html)?$/.test(location.pathname);
  var mild = MILD.indexOf(place) >= 0;
  var free = OPEN.indexOf(place) >= 0 || place === 'aaffffffffff123' || place === 'hyeomgyu'; // 홈과 만화는 게임이 아니므로 언제나 그대로 엽니다

  // 미리보기는 스위치와 상관없이 봅니다.
  if (/^(preview|block|off)$/.test(params.region)) { keepPreview(params.region); clean(); }
  var view = params.region === 'off' ? '' : previewing() || (params.region === 'kr' ? 'preview' : '');
  var shutting = BLOCK || view === 'block' || !!view && !MILD_ON; // 한국판이 없는 게임은 막을 때
  if (view) { preview(); return; }

  var gate = 'hg-gate-' + place; // 이 게임은 먼저 확인하고 열라는 표시
  if (!BLOCK && !(rental ? SHUT_FILES || SHUT_MILD : MILD_ON && (mild || arcade))) { drop(gate); if (params.me || params.region) clean(); return; }
  if (isMe() || free) { drop(gate); return; }

  var known = String(load('hg-country') || nameTag() || '').split(' ');
  var test = /^ask([1-4]?)$/.exec(params.region || ''); // ?region=ask : 한국 기기처럼 먼저 확인시켜 보는 시험용
  var since = known[0] && known[0] !== 'KR' ? Date.now() - known[1] : KEEP, abroad = since < KEEP; // 얼마 전에 해외로 확인된 기기
  if (!test && abroad && !((arcade || mild) && seoul() && since > 60000)) return; // 한국 화면이 따로 있는 페이지는 원본으로 열어 두고 뒤에서 다시 확인합니다
  if (test && test[1]) ASK = [ASK[test[1] - 1]];

  // 한국에 있을 것 같은 기기에서 막는 게임은 세워 두고 먼저 확인하고, 나머지는 바로 열고 뒤에서 확인합니다.
  // 오락실과 한국판은 세워 두지 않습니다. 한국 화면으로 먼저 보여 주고, 해외로 확인되면 되돌립니다.
  var guess = !!test || known[0] === 'KR' || !abroad && seoul();
  var stopped = !arcade && !mild && inHead && guess;
  var asked = 0, waiting = 0, saidKorea = false, saidAbroad = false, finished = false, left = false, began = Date.now();
  if (stopped) {
    hold();
    setTimeout(function () { if (!finished) { if (saidKorea) korea(); else ask(2); } }, 3000);
    setTimeout(function () { if (!finished) { if (saidKorea) korea(); else unknown(); } }, 10000);
  } else if (guess && !arcade && !mild) {
    setTimeout(function () { if (!finished) { if (saidKorea) korea(); else unknown(); } }, 10000); // 먼저 뜬 게임
  }
  if (arcade && guess) mark(true);
  if (mild && guess && inHead) dress();
  ask(abroad || known[0] === 'KR' ? ASK.length : guess ? 2 : 1); // 전에 확인한 적 있는 기기는 처음부터 네 곳 모두 확인합니다

  // 안내 화면을 띄워 둔 채 다른 앱에 갔다 오거나 연결이 바뀌면, 새로고침하지 않아도 접속 위치를 다시 확인합니다.
  var last = 0;
  if (stopped || arcade) {
    document.addEventListener('visibilitychange', again);
    window.addEventListener('online', again);
    window.addEventListener('pageshow', function (e) { if (e.persisted) again(); });
    if (navigator.connection && navigator.connection.addEventListener) navigator.connection.addEventListener('change', again);
  }

  /* ── 접속한 나라 ──────────────────────────────────────── */

  // 한 곳이라도 해외라고 하면 해외로 봅니다. 늦게 온 대답도 받습니다.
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
      if (country) { saidKorea = true; if (finished && !saidAbroad) korea(); }
      if (!waiting) settle();
    }
    fetch(place[0], { cache: 'no-store', credentials: 'omit', referrerPolicy: 'no-referrer' })
      .then(function (r) { return r.text(); })
      .then(function (t) { var m = place[1].exec(t); done(m && m[1] !== 'XX' ? m[1] : ''); })
      .catch(function () { done(''); });
  }

  function again() {
    if (Date.now() - last < 5000 || document.hidden || !finished || left || (arcade && !marked())) return;
    last = Date.now();
    recheck();
    setTimeout(recheck, 3000);
  }

  function recheck() {
    if (window.fetch && !document.hidden && !left) { saidAbroad = false; ASK.forEach(send); }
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
    drop(gate);
    if (left) return;
    finished = saidAbroad = true;
    if (arcade) { mark(false); if (params.region) clean(); return; }
    if (!stopped && !(window.HG_MILD && (note || Date.now() - began < 6000))) return; // 한국판으로 한참 하고 있었으면 끊지 않고, 다음에 열 때부터 원본이 나옵니다
    left = true;
    if (!kept) window.name = 'hg-country=' + tag; // 저장이 막힌 브라우저에서는 이 탭에만 적어 둡니다
    if (params.region) location.replace(location.pathname + rest() + location.hash);
    else location.reload();
  }

  function korea() {
    if (left) return;
    finished = true;
    var kept = save('hg-country', 'KR ' + Date.now()) && (arcade || save(gate, '1'));
    if (arcade) mark(true);
    else if (stopped) showKorea();
    else if (window.HG_MILD) return;
    else if (kept) { left = true; location.reload(); }
    else { left = true; location.replace(location.pathname + '?region=kr'); }
  }

  function unknown() {
    if (left) return;
    finished = true;
    if (stopped) draw('접속 위치 확인', '접속 위치를<br>확인하지 못했습니다.', '잠시 뒤에 다시 확인해 주세요.', 'Your location could not be checked.', location.pathname + location.search, '다시 확인');
    else if (guess && !arcade && !mild && save(gate, '1')) { left = true; location.reload(); } // 먼저 뜬 게임은 세워 두고 다시 확인합니다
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

  /* ── 미리보기 ─────────────────────────────────────────── */

  function keepPreview(to) { try { if (to === 'off') sessionStorage.removeItem('hg-preview'); else sessionStorage.setItem('hg-preview', to); } catch (e) {} }
  function previewing() {
    var to = params.region;
    try { to = sessionStorage.getItem('hg-preview'); } catch (e) {}
    return to === 'block' ? 'block' : to === 'preview' || to === '1' ? 'preview' : '';
  }

  function preview() {
    if (free) return;
    if (arcade) mark(true);
    else if (!mild && !shutting) clean(); // 한국에서도 원본 그대로 열리고 있는 게임
    else if (!inHead) location.replace(location.pathname + '?region=' + (view === 'block' ? 'block' : 'kr') + rest().replace('?', '&') + location.hash); // 게임이 이미 시작된 뒤라서 처음부터 다시 엽니다
    else if (mild) dress();
    else { hold(); showKorea(); }
  }

  /* ── 본인 기기 ────────────────────────────────────────── */

  // 본인 확인 주소로 들어온 창에서는 전부 원본으로 엽니다. 그 기기로 나중에 그냥 들어오면 막은 게임은 열리고, 한국판이 있는 게임과 오락실은 다른 사람과 똑같이 보입니다.
  function isMe() {
    var right = function (key) { return !!key && sha256(key) === ME; }, tab = null;
    if (params.me) {
      clean();
      if (right(params.me)) {
        save('hg-me', params.me);
        try { sessionStorage.setItem('hg-me', params.me); } catch (e) {}
        return true;
      }
    }
    try { tab = sessionStorage.getItem('hg-me'); } catch (e) {}
    return right(tab) || !mild && (!arcade || BLOCK) && right(load('hg-me'));
  }

  /* ── 오락실의 한국 화면 ───────────────────────────────── */

  function marked() { return document.documentElement.classList.contains('hg-kr'); }

  function mark(on) {
    if (on && !document.getElementById('hg-kr-css')) {
      var css = document.createElement('style'), shut = '.game[href]' + OPEN.concat(MILD).map(function (id) { return ':not([href$="/' + id + '/"])'; }).join('');
      var mine = MILD.map(function (id) { return '.hg-kr .game[href$="/' + id + '/"]'; }).join(',');
      var HAND = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='61' height='54' shape-rendering='crispEdges'%3E%3Cpath fill='%230b0b0b' d='M40 0h21v6h-21zm-1 1h1v1h-1zm-2 1h3v1h-3zm-4 1h7v2h-7zm-14 1h11v1h-11zm-11 1h32v1h-32zm-4 1h1v1h-1zm1 0h56v29h-56zm-2 1h2v3h-2zm1 3h1v2h-1zm-2 3h3v1h-3zm-1 1h4v20h-4zm-1 2h1v3h-1zm0 5h1v6h-1zm2 13h3v1h-3zm1 1h1v1h-1zm1 0h10v2h-10zm10 0h2v1h-2zm2 0h11v16h-11zm11 0h1v13h-1zm1 0h3v2h-3zm3 0h1v1h-1zm8 0h1v1h-1zm1 0h1v3h-1zm1 0h20v4h-20zm-13 2h1v3h-1zm1 0h1v1h-1zm19 2h13v1h-13zm8 1h5v1h-5zm-41 1h1v9h-1zm45 0h1v1h-1zm-43 10h8v2h-8zm8 0h1v1h-1zm-7 2h3v1h-3z'/%3E%3Cpath fill='%23ffcf9e' d='M22 6h2v1h-2zm-11 1h9v1h-9zm12 0h1v1h-1zm1 0h2v7h-2zm2 0h8v25h-8zm-20 1h1v3h-1zm1 0h13v4h-13zm13 0h1v3h-1zm1 1h1v1h-1zm1 3h2v1h-2zm1 1h1v1h-1zm-17 1h4v1h-4zm9 0h5v1h-5zm10 0h1v1h-1zm-21 1h17v4h-17zm17 0h1v3h-1zm-18 1h1v2h-1zm19 0h1v1h-1zm3 1h1v2h-1zm-15 2h10v1h-10zm14 0h2v3h-2zm-1 1h1v1h-1zm-18 1h4v1h-4zm-2 1h17v5h-17zm17 0h2v4h-2zm-18 1h1v3h-1zm20 0h1v2h-1zm3 2h1v1h-1zm-1 1h2v4h-2zm-1 1h1v2h-1zm-20 2h1v3h-1zm1 0h11v5h-11zm13 0h3v1h-3zm-2 1h5v3h-5zm5 0h2v1h-2zm5 0h1v2h-1zm-5 1h1v1h-1zm5 1h6v2h-6zm6 0h1v1h-1zm-16 1h2v1h-2zm8 0h2v1h-2zm-17 1h7v1h-7zm15 0h8v1h-8zm-2 1h7v7h-7zm7 0h2v2h-2zm-8 1h1v6h-1zm8 1h1v2h-1zm-9 5h1v1h-1zm4 0h1v2h-1zm1 0h3v4h-3zm-5 1h4v2h-4zm0 2h1v1h-1zm4 0h1v1h-1zm4 0h1v1h-1zm-8 1h2v2h-2zm2 0h5v5h-5zm5 0h1v3h-1zm-6 2h1v2h-1z'/%3E%3Cpath fill='%2325408f' d='M58 0h3v1h-3zm-7 1h10v1h-10zm-9 1h19v7h-19zm-1 1h1v6h-1zm1 6h5v4h-5zm10 0h2v2h-2zm2 0h7v4h-7zm-7 2h2v2h-2zm-5 2h19v13h-19zm0 13h8v4h-8zm8 0h2v2h-2zm7 0h4v2h-4zm-7 2h11v10h-11zm-8 2h3v2h-3zm0 2h8v4h-8zm2 4h6v1h-6zm5 1h1v1h-1zm8 1h4v1h-4z'/%3E%3Cpath fill='%23fff' d='M38 4h1v1h-1zm-1 1h2v2h-2zm-1 2h3v26h-3zm11 2h2v2h-2zm2 0h3v4h-3zm-10 2h1v1h-1zm13 0h2v2h-2zm-13 12h1v10h-1zm13 3h5v2h-5zm-7 4h5v2h-5z'/%3E%3C/svg%3E";
      var SOON = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='94' height='40' viewBox='0 0 94 40' shape-rendering='crispEdges'%3E%3Cpath fill='%230b0b0b' d='M3 1h67v8h-67zm-2 1h2v7h-2zm85 4h8v3h-8zm-4 1h4v2h-4zm-81 2h93v27h-93zm0 27h69v2h-69zm69 0h8v1h-8zm11 0h6v1h-6zm6 0h7v2h-7zm4 2h2v1h-2z'/%3E%3Cpath fill='%23ffcf9e' d='M70 11h6v1h-6zm0 1h8v7h-8zm8 1h1v8h-1zm-8 6h4v2h-4zm4 0h1v1h-1zm3 0h1v2h-1zm2 1h1v1h-1zm-9 1h2v1h-2zm6 0h4v5h-4zm-6 1h1v1h-1zm5 0h1v1h-1zm-1 1h2v3h-2zm-1 1h1v1h-1zm-14 1h4v5h-4zm5 0h3v1h-3zm6 0h4v1h-4zm-12 1h1v3h-1zm6 0h1v1h-1zm1 0h15v7h-15zm-2 2h1v1h-1zm1 1h1v4h-1zm-4 1h3v1h-3zm2 1h2v1h-2zm6 2h12v1h-12z'/%3E%3Cpath fill='%23ffe8ce' d='M59 26h1v2h-1zm1 0h3v4h-3zm3 2h1v1h-1z'/%3E%3Cpath fill='%2325408f' d='M88 8h6v1h-6zm-3 1h9v3h-9zm0 3h2v2h-2zm6 0h3v2h-3zm-6 2h5v2h-5zm0 2h9v12h-9zm0 12h2v2h-2zm6 0h3v2h-3zm-6 2h9v5h-9zm3 5h6v1h-6z'/%3E%3Cpath fill='%23fff' d='M4 3h51v33h-51zm51 0h12v1h-12zm-52 1h1v32h-1zm52 0h13v19h-13zm26 7h2v20h-2zm6 1h4v2h-4zm3 2h4v2h-4zm-35 9h2v2h-2zm0 2h1v2h-1zm32 3h4v2h-4zm-32 1h1v1h-1zm0 1h2v2h-2zm26 1h1v3h-1zm-26 1h4v4h-4zm4 1h1v1h-1zm23 0h1v2h-1zm-23 1h3v1h-3zm0 1h7v1h-7z'/%3E%3Cpath fill='%230b0b0b' d='M10 5h10v1h-10zm13 0h1v2h-1zm6 0h1v2h-1zm4 0h1v13h-1zm14 0h1v13h-1zm4 0h7v1h-7zm10 0h1v9h-1zm-46 1h1v1h-1zm22 0h1v8h-1zm5 0h1v9h-1zm12 0h1v3h-1zm-40 1h1v1h-1zm2 0h1v1h-1zm7 0h7v1h-7zm-11 1h2v1h-2zm5 0h1v1h-1zm6 0h1v2h-1zm6 0h1v2h-1zm5 0h2v1h-2zm21 0h1v2h-1zm4 0h2v1h-2zm-49 1h2v1h-2zm5 0h1v2h-1zm3 0h2v1h-2zm20 0h4v1h-4zm15 0h1v2h-1zm-29 1h6v1h-6zm21 0h2v1h-2zm11 0h1v1h-1zm-47 1h12v1h-12zm43 0h1v1h-1zm5 0h1v1h-1zm-6 1h1v1h-1zm-27 1h1v2h-1zm-14 1h1v1h-1zm9 0h1v1h-1zm19 0h4v1h-4zm14 0h1v3h-1zm-42 1h10v1h-10zm14 0h9v1h-9zm-14 1h1v1h-1zm9 0h1v1h-1zm5 0h1v1h-1zm-13 1h9v1h-9zm14 0h8v1h-8zm28 0h9v1h-9zm-42 4h10v1h-10zm23 0h1v13h-1zm5 0h10v1h-10zm-23 1h1v1h-1zm8 0h1v8h-1zm5 0h1v9h-1zm15 0h1v1h-1zm-29 1h1v1h-1zm2 0h1v1h-1zm26 0h1v1h-1zm2 0h1v1h-1zm-32 1h2v1h-2zm5 0h1v1h-1zm23 0h2v1h-2zm5 0h1v1h-1zm-35 1h2v1h-2zm8 0h2v1h-2zm6 0h4v1h-4zm14 0h2v1h-2zm8 0h2v1h-2zm-37 2h12v1h-12zm28 0h12v1h-12zm-22 1h1v3h-1zm28 0h1v2h-1zm-33 2h1v3h-1zm14 0h4v1h-4zm15 0h8v1h-8zm-1 1h1v2h-1zm9 0h1v2h-1zm-36 2h9v1h-9zm28 0h8v1h-8z'/%3E%3C/svg%3E";
      css.id = 'hg-kr-css';
      css.textContent = '.hg-kr #supportOvl{display:none!important}' + closedPacks(shutting || SHUT_FILES || SHUT_MILD && 'mild') + (!shutting ? '' :
        '.hg-kr ' + shut + '{background:#EEF0EC;color:#7C868D}' +
        '.hg-kr ' + shut + '::before{background:#AEB6AF}' +
        '.hg-kr ' + shut + ' .ico{filter:grayscale(1);opacity:.5}' +
        '.hg-kr ' + shut + '::after{content:"한국에서 이용불가";position:absolute;top:-13px;right:-9px;z-index:2;padding:6px 8px 7px;border:3px solid #1B2430;' +
        'background:#E0301E;color:#fff;font-size:12.5px;font-weight:800;letter-spacing:-.045em;line-height:1;white-space:nowrap;box-shadow:2px 2px 0 #1B2430}' +
        [['en', 'Not available in Korea'], ['ja', '韓国では利用不可'], ['zh-Hans', '韩国不可用'], ['zh-Hant', '韓國無法使用']].map(function (p) {
          return '.hg-kr:lang(' + p[0] + ') ' + shut + '::after{content:"' + p[1] + '"}';
        }).join('') +
        // 그 뱃지 밑으로 내민 "좁밥버전 준비중" 팻말. 아래 엄지와 같은 때에 두 번 들썩입니다
        '.hg-kr ' + shut + '{background-image:url("' + SOON + '");background-repeat:no-repeat;background-size:94px 40px;background-position:right 0 top 21px;animation:hg-up 3s step-end infinite}' +
        '@keyframes hg-up{0%,79%,93%{background-position:right 0 top 21px}72%,86%{background-position:right 0 top 17px}}' +
        '@media (max-width:350px){.hg-kr ' + shut + '{background-size:70px auto}}' +
        '@media (prefers-reduced-motion:reduce){.hg-kr ' + shut + '{animation:none}}') +
        // 한국판으로 열리는 게임에 다는 뱃지. 카드 색은 그대로 둡니다
        [['', '한국 전용 좁밥 버전'], ['en', 'Wimpy Korean edition'], ['ja', '韓国限定ザコ版'], ['zh-Hans', '韩国限定弱鸡版'], ['zh-Hant', '韓國限定弱雞版']].map(function (p) {
          var to = MILD.map(function (id) { return '.hg-kr' + (p[0] && ':lang(' + p[0] + ')') + ' .game[href$="/' + id + '/"]::after'; }).join(',');
          return to + (p[0] ? '{content:"' + p[1] + '"}' : '{content:"' + p[1] + '";position:absolute;top:-13px;right:-9px;z-index:2;padding:6px 8px 7px;border:3px solid #1B2430;' +
            'background:#FFD02E;color:#1B2430;font-size:12.5px;font-weight:800;letter-spacing:-.045em;line-height:1;white-space:nowrap;box-shadow:2px 2px 0 #1B2430}');
        }).join('') +
        // 그 뱃지 밑으로 내민 손. 가만히 있다가 엄지를 두 번 쿡쿡 내립니다
        mine + '{background-image:url("' + HAND + '");background-repeat:no-repeat;background-size:61px 54px;background-position:right 0 top 17px;animation:hg-down 3s step-end infinite}' +
        '@keyframes hg-down{0%,79%,93%{background-position:right 0 top 17px}72%,86%{background-position:right 0 top 22px}}' +
        '@media (prefers-reduced-motion:reduce){' + mine + '{animation:none}}';
      document.head.appendChild(css);
      guard();
    }
    document.documentElement.classList.toggle('hg-kr', on);
    var ovl = on && document.getElementById('supportOvl');
    if (ovl && ovl.open) { ovl.close(); refuse(); } // 나라를 확인하기 전에 후원 창부터 연 경우
  }

  // 대여점에서 다운로드를 막을 때의 모양. 막은 게임은 다운로드 자리에 빨간 판이 대신 나옵니다. 다운로드 자리마다 data-pack="저장소 이름" 이 적혀 있고, 대여점 파일은 "rental-shop" 입니다.
  //   on 이 true : OPEN 에 없는 것을 전부 막습니다   'mild' : MILD 에 적힌 게임과 대여점 파일만 막습니다   false : 막지 않습니다
  // 대여점을 파일로 묶는 tools/rental/shop.mjs 도 이 함수와 BLOCK, SHUT_FILES, OPEN 을 그대로 읽어 갑니다. 그래서 SHUT_MILD 만 켜면 파일 안에서는 아무것도 막히지 않습니다.
  function closedPacks(on) {
    var packs = on === 'mild' ? MILD.concat('rental-shop').map(function (id) { return '.hg-kr [data-pack="' + id + '"]'; }) :
      ['.hg-kr [data-pack]' + OPEN.map(function (id) { return ':not([data-pack="' + id + '"])'; }).join('')];
    var each = function (part) { return packs.map(function (pack) { return pack + part; }).join(','); };
    return on ? each(' .get') + ',' + each(' .copy') + '{display:none}' + each(' .no') + '{display:grid}' : '';
  }

  /* ── 한국판에 덧대는 것 ───────────────────────────────── */

  // 들어가기 전에 샷다에 안내문을 붙여 먼저 보여 줍니다. 게임하는 내내 위쪽에는 작은 글상자가 떠 있습니다.
  // 글상자 자리는 게임마다 --hg-sign-top 과 --hg-sign-left 로 옮길 수 있습니다.
  function dress() {
    window.HG_MILD = true;
    try { if (window.parent !== window && window.parent.HG_MILD) return; } catch (e) {} // 게임 안에 들어 있는 페이지에는 바깥 것이 이미 떠 있습니다
    shop({
      sign: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAIIAAAANAQMAAABfKySzAAAABlBMVEX///8AAABVwtN+AAAAAXRSTlMAQObYZgAAAL5JREFUeNotzsFJQ0EYReEz/4w4guC8XdzIEFJGkDEFiCXYhTsziyx0aQdpIhAXwhAsQBtQO8hbBFR4cl0kp4CP46d+6z5XL+9POvnY0u02kKkWciLGMbOUi4lDp8cNADsfgRvpjevfqwpdZZIdRyEW9/gw5j7dFLtAqILm88br7Q+GVwvtbu2/nzMspzDJkRT2JrOOYjug56xBAAQUpxpJ2bEwLlPFkANSj/zABrD9Xp9wfwdNX6BBS0kDoPYPqsU8fBD042UAAAAASUVORK5CYII=',
      text: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAARwAAADgAQMAAADrHUt1AAAABlBMVEX///8AAABVwtN+AAAAAXRSTlMAQObYZgAABMpJREFUeNrtmU2LHFUUhp9z62b6Roapm10vGrpGXbgQyXLA0FMjs8jKfyBG3LgMWakk9u0okpXkF0gC/gGXLiQ1oyRBJARx4UZSLVnMLjVhwO6kqo6L6p5Mh/loMAgx/W6q7+2Xc+5Hnc+Cg5CiA8DtmVnMzGjpbYCWyHGk1mMOg2EOzJJWxi9KEkTZHKQqPZFkWnMoX1npAC3R4ySNV5rn3eNI5e9z7K7yL+qcogDA1ydIegiUn86hrjIv4u7mgGgNIHdmp+3MSIUFFlhggZcL19e85mWC7/ie73nO4+lnmuMJCQkJ3hQsM0iXKFkiYpuzeBhcGKTnANZYw2Pa9JpAThfQ0N6P7ADLLD/zvknjwJFw7qAnbffoTUmaNdzt0APaOSSarQOfALRzE7HNIKnaJUM0REgggWyQABpob7dJTMWe6O6fO1d5wukcNHTg6a4WwAB29nY6GMfdR6di08SepAJ6IPEpD5DDH/QwHniaNSuDX0D6zaK3oJ8B0scmrH8vSZrDadcu4GcUuh/Zy8Dg5pugikkZJpqRK0Dxd9gB2MhLnkA/25NHAeB64gMpeOcTaK4lTQJ4UpprsYfeZ5I8H+8011xzAC0ms7cSzYFmdoFXCa3tuASJBBvEHpEajdPdJeKRhIij8/FuAexes/ckHJ1kDX0zemyzo0mtrVBOk61vVA9PsuTDSkWy8v07bR5XcrgkvTHcAPQSOybjyN0BkleAzWMNR+V0jbmDK3aPUGeJS0wR1WVaFEeduAWDO41Ez5/48xY8Eqjsv0xrm2x1OtDFG/8KoevWC2rfz0S3XUDi4fRFs9B9iMUBDof3IcEZF9yqCEVcYq3fFLz1dv0apr9vPe9M67fO7tIBVcMAODy+6Gey9dMod6sSW4PBWr9pQvzQ28RBdwV4y59hos4MrIlrXjvnN20q1tvEYeTzfkln3x/cMxmMDdyNg82nWUTXCVw9o0WkwyK4VbcaLTs4Y/2m9+t7jTqcANOq1a0iFK2a5Cu/mTho1MHELoQNGvv3Y0OSQT5yVnPNMJ71gqRYn/oHo0BKNjmZ3WSYYhhttYFBjgZFbzyzvBRaoxnjzDIkSON+JjICjN0MKX32b6zdWwD0J97xAvEIR7dYD2hQkGkbwGKhNcLiLizMYIEFFljgpcHKya3KuAZoaXl8dt9I6ryAzmgxB0n9HCQ3j7qVeUidefZR1CcfQeu+P0zeLMmlc6xpd67D7P8FwLF3J/k5gM7asZ8Ibvw2R4lH6+TdzVcshhiIj68iJgs/Af1iYeYLLPC/Qzzk9PT3F0BKGo1SL0UghWBSwDxO4iwuSd6o/WoUuEZKdZ62+qgmGhFQMJO+U6GnHP19+d+2yup11INIwOxHihoG09L0y3c/O9g2MXIJ4hISSq0CEj4OfHAlDgfjiDEZS2PDCGqugoYqyEUg5ywg3wEYm/NkUilGmoFcREatR1tnLzQFmWrAjB40bZeNJ1pJKr/KiHr0g2yMbqwBN3METFRrNjaUahFF7pkSwnMhxlTROCUF0L4E0y1LIFKQy4ApeA9MVB/4Nkl5C6B/RfpOarQoi6ZYbVpWGiCbNugGAb1f16g7EBEmNeZMtyyZHuyPtzGqMBSqmuLBtFmmBxZeSfpfv3P/APSuooo2D0dpAAAAAElFTkSuQmCC',
      alt: '안내. 게임물관리위원회에서 공문이 날아와서 한국 지역에서는 한국 전용 좁밥 버전으로 서비스됩니다. 경고. 절대로 VPN을 써서 접속하지 마세요.',
      tall: 224,
      caret: 99.30,
      open: passed(),
      done: function () { try { sessionStorage.setItem('hg-kr-' + place, '1'); } catch (e) {} }
    });
  }

  // 오락실의 한국 화면에서 후원 버튼을 누르면, 후원 창이 열리는 대신 샷다가 내려오면서 안내가 뜹니다.
  // 대여점의 한국 화면에서 다운로드 자리를 눌렀을 때도 같은 샷다가 내려옵니다. from 은 누른 자리입니다.
  function refuse(from) {
    if (note) return;
    if (from) return void shop({
      text: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAARwAAAB8AQMAAACBuZ1NAAAABlBMVEX///8AAABVwtN+AAAC2klEQVR42u2WsY7bRhCGvyVpiQcIpylZCLgtXLpIeYWh46VylVdI3LkMUqWwzVWKwJVxj+A8gp/AlGDERoogRQo3AVaAC3WmDgKiO5MeF9Q5lkzKAnJAEFh/Q+zg58zu7MzODx/DFAMAfl2zEqytOrcAusZsI3XPaULADlgnHV5clycI8x1IVfpZUtDdIfjh4QDoGt3m6eKw/r7cRir/3OF0lVxXnkIHwM+f8fQaKH/cIVwVXMfd7QCj7wDMi3VztLZSwx577LHH/wtnx6K+tMhAhjIU7iBkuXoEZ7FYJCjoMUo7lHQImfAVAqPvRultgGOOEYKEYT3IOQLUJR8mO0CP3j+vr60fcIy7/fFLmgwZXpE0r7kTNwQSD1bzE+AeQOKDkAkjWyUlU9SFGIeFfGQBdSSTBBtULIzO/5r9xCUHHtQN4O1cC2AEs8VsQBDz8s2NflDPHlsBQzD9GwLg4RVDAgHe5vXO4DcwWb3pMWQ5YDIiy8lTY1MPB3FSwHMUju5G94HRLzdBlSBlajXHK0Dxt5sBnPqSS8jyhXnjAM6sOFKQWCzU15JaB0JKfS1R431auznv1KtXD6DFyvrMqgdq6x5fErqTfgkmNETORC3S6CKdd+gvjQtp1+NHBTB/FP1uXLvImkq9Oo/ydlJ37MorsfVYtVlkmW8rNSYvv3mRcF6ZZk/6ZHoK6A/MgpzW0wHGV0Dk++raNF3d7hAX85ZwEf2SoAjflWlRtGU8goD4ABNuZnyzg5cGquhfytparV4tdF/xXyLkqK7+VJBBTIx8WioZp99n/mQJPKSDJWtwlEoqiIWsMHIa2ziVpqJbTZ2x3VaZz84yD+gfW0i9aTqWladpLRw+JS10WVf3kt4lwKIpXBhroUvC2CxeL5vDqYOxTGMe+ACJNVfXlMyvV39IItKSzA/I/B36RVsKVr05lifMpb3Nq2VWbj5Em21emHgUoQXo7L8stfczYu/Qvlp54wAAAABJRU5ErkJggg==',
      alt: '안내. 게임물관리위원회에서 공문이 날아와서 한국 지역에서는 다운로드 불가입니다.',
      caret: 77.82,
      fall: true,
      done: function () { from.focus({ preventScroll: true }); }
    });
    shop({
      text: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAARwAAAB8AQMAAACBuZ1NAAAABlBMVEX///8AAABVwtN+AAAAAXRSTlMAQObYZgAAAyJJREFUeNrtl7+KI0cQxn/d2tXOgtC1swELVMYOHDjYcAMxms32MeTsQocOBNMysnG4j2A/gp/gRmKxF0cXOHBy0IIL5OjmjOD2dJLLQWv/6FjpFCwYc/qS6W4+qrur5quqhvswVQuAX9dWsWuz+lcAR8ZsIx39zUOw7IB1UvPtY1mCWrkDaZl/kGSPdti82WwBR0a3WXrbjN+rbaTFHzvcbukey081D8APH7D0Elh8u8N2S/sYsdsBRv8BML+tLx+szdSwxx577PH/wsWp07AQXMtlLnOc4yhKDTi8IAjOVjQY5HUW1Kkx5gQHg94g7wCccorDpmSxkNMG1Ke3lR2gQeMu+0pM4BjfuZ9J04zshqRl5I59BqQBRMsu8BQgDbbGmIEs0wUT1NcwHoFyIIB60nGK2CUzo69fTL9jznEA9S1491orYADT2bSFTbh6dfjExtojSyAD8+TQAQT4kwzrgHdlPBn8DqaIhx5BUQKm4EDo/mIkD3CcpBVcotD++qAPDH7+AlSxORPRkqAA1Rs/BTgLC+ZQlDPzygNciPPk4BInEMOSiwdHTgzLwYPxFHm/3mnQoAFAq9XqM9EAxNU9PgL0RUtwJ45zXB51zzlc9IU2mWt7LENMD/VpFDhUNDiBBUOYUOMsYGPjeew7YSXwlIwUhkYxWkEosWpWIpfO3RE6sU1S45ZIjqWfctM5p+H23wT6KV0/9s8ES/0vrWhwGYxHRo4aY4yHXn2KKdVPPJa5HjpgKupbMbXMUA8/zQGOg1ZYhgBNngMZek3CVdxzCJojxmGBBfHqpsAkrNrfBcDIQ1FiydGSNt1wqRrzWbe6hCE5RquUQQ8LwfTo+tHJFMghZyJTAIIeOqqivEmH3sPz1ZDbYcwusmtbu6Zlre7UHZVe7bX+ceHMkdByFm5/4odeQEVJnRpCseWZ9H1Om1oJo42krAHQ+PKb989xv0qNZwCzl8jWV1kdJnHU2ERaAswproHZRh+4TxIIIEm+2QUVICJOS/WbDHUr+ZHPr8Vtc+bESckyaW8VmkDCZ9V2S/HZucqv5QaSVsCn0/9c1/8C8o4Td86IfSgAAAAASUVORK5CYII=',
      alt: '안내. 게임물관리위원회에서 공문이 날아와서 한국 지역에서는 게임에 대한 후원을 받지 않습니다.',
      caret: 69.37,
      fall: true,
      quiet: window.__arcadeSoundEnabled === false,
      done: function () {
        var coin = document.getElementById('coinBtn');
        if (coin) { coin.setAttribute('aria-expanded', 'false'); coin.focus({ preventScroll: true }); }
      }
    });
  }

  function guard() {
    if (rental) document.addEventListener('click', function (e) { var b = marked() && e.target.closest('[data-hg-no]'); if (b) refuse(b); });
    var dialog = window.HTMLDialogElement && HTMLDialogElement.prototype, open = dialog && dialog.showModal;
    if (!open) return;
    dialog.showModal = function () { if (this.id === 'supportOvl' && marked()) refuse(); else return open.apply(this, arguments); };
    setTimeout(function ready(n) { // 버튼을 눌렀을 때 바로 나오게 미리 받아 둡니다. 대문 얼굴이 먼저 뜬 다음에 받습니다
      if (!marked()) return;
      if (!rental && !window.__arcadeCharacterReady && !(n >= 20)) return void setTimeout(ready, 1000, (n || 0) + 1);
      new Image().src = '/arcade/shutter-' + (innerWidth >= innerHeight ? 'w' : 'm') + '.webp';
      ['shutter-down', 'shutter'].forEach(function (n) { try { new Audio('/arcade/' + n + '.mp3').preload = 'auto'; } catch (e) {} });
    }, 4000);
  }

  // 샷다 내린 가게 앞에 안내문을 붙여 띄우고, 확인을 누르면 샷다를 올립니다.
  //   sign : 위쪽에 내내 띄워 둘 글상자 그림   text, alt, caret : 안내문 그림, 읽어 줄 글, 깜빡이는 커서의 왼쪽 위치(%)
  //   open : 안내 없이 바로 엽니다   fall : 샷다가 내려오는 것부터 보여 줍니다   quiet : 소리를 내지 않습니다   done : 다 열린 뒤에 할 일
  function shop(o) {
    var OK = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABkAAAANAQMAAABmYFetAAAABlBMVEX///8AAABVwtN+AAAAAXRSTlMAQObYZgAAAEhJREFUeNoFwTEKgCAYhuH3/3RwlJaWIMULeEPpZs1NXiEIGhtriXoeNw096rCKvuXBF0AzoHcMaDs7uteEtwS0HSCDABzxsh/mdA0QUrr3TwAAAABJRU5ErkJggg=='; // 글자 그림은 모두 굴림으로 찍은 것입니다. 글꼴: 백묵 굴림, Copyright (c) 1986-2002 Kim Jeong-Hwan
    var layer = document.createElement('div'), root = layer.attachShadow ? layer.attachShadow({ mode: 'open' }) : layer;
    layer.id = 'hg-layer';
    // .999 는 가려진 부분을 브라우저가 건너뛰지 않게 하려는 값입니다. 1 이면 샷다가 움직이는 동안 뒤의 3D 화면이 잘려 보일 때가 있습니다.
    root.innerHTML = '<style>:host{all:initial}*{box-sizing:border-box}img{display:block;image-rendering:crisp-edges;image-rendering:pixelated}' +
      '.sign{position:fixed;z-index:2147483646;top:var(--hg-sign-top,calc(6px + env(safe-area-inset-top)));left:var(--hg-sign-left,calc(50% - 75px));width:150px;padding:5px 0 5px 6px;background:#fff;border:1px solid #000;pointer-events:none}' +
      '.shop{position:fixed;z-index:2147483647;top:0;right:0;bottom:0;left:0;overflow:hidden;touch-action:none;user-select:none;-webkit-user-select:none}' +
      '.door,.curtain,.wall,.shade,.bar,.paper{position:absolute}.door{overflow:hidden}.curtain{background-color:#cfd4d8;will-change:transform}.wall{background-color:#8f4636}.curtain,.wall{opacity:.999}.still .curtain,.still .wall{opacity:1}' +
      '.bar{left:0;right:0;height:15px;background:linear-gradient(#f4f6f7,#b9c0c5 22%,#868e94 62%,#3f464b 88%,#14181b)}' +
      '.shade{left:0;right:0;top:0;height:46px;background:linear-gradient(rgba(10,6,4,.62),rgba(10,6,4,0));pointer-events:none}' +
      '.paper{width:min(100%,312px);padding:26px 0 24px;background:#fff;border:1px solid #000}' +
      '.text{position:relative;width:284px;max-width:calc(100% - 12px);margin:0 auto}.text img{width:100%;height:auto}.text i{position:absolute;top:84.68%;width:2px;height:15.4%;background:#000;animation:on 1.06s steps(1) infinite}@keyframes on{50%{opacity:0}}' +
      'button{display:block;margin:28px auto 0;padding:15px 48px;background:#c3c3c3;border:2px solid;border-color:#fff #404040 #404040 #fff;outline:1px solid #000;border-radius:0;cursor:pointer;-webkit-tap-highlight-color:transparent}' +
      '.tight{padding:12px 0}.tight button{margin-top:12px;padding:10px 40px}' +
      'button:active,.on button{border-color:#404040 #fff #fff #404040}button:active img,.on button img{transform:translate(1px,1px)}</style>' +
      (o.sign ? '<div class="sign"><img alt="한국 전용 좁밥 버전" width="130" height="13" src="' + o.sign + '"></div>' : '') +
      '<div class="shop' + (o.fall ? '' : ' still') + '" role="dialog" aria-modal="true" aria-label="안내"><div class="door"><div class="curtain"><div class="paper">' +
      '<div class="text"><img alt="' + o.alt + '" width="284" height="' + (o.tall || 124) + '" src="' + o.text + '"><i style="left:' + o.caret + '%' + (o.tall ? ';top:' + (100 - 1900 / o.tall) + '%;height:' + 1900 / o.tall + '%' : '') + '"></i></div>' +
      '<button type="button"><img alt="확인" width="25" height="13" src="' + OK + '"></button></div><div class="bar"></div></div><div class="shade"></div></div>' +
      '<div class="wall"></div><div class="wall"></div><div class="wall"></div></div>';
    var part = function (s) { return root.querySelector(s); };
    var button = part('button'), door = part('.door'), curtain = part('.curtain'), paper = part('.paper'), wall = root.querySelectorAll('.wall');
    var types = 'pointerdown pointermove pointerup pointercancel mousedown mousemove mouseup click dblclick contextmenu touchstart touchmove touchend touchcancel wheel keydown keyup keypress'.split(' ');
    var sound = null, slam = null, rise = 0, went = false, down = !o.fall, back = null, early = false;
    var box = note = part('.shop');
    if (o.open) shut();
    else {
      types.forEach(function (t) { window.addEventListener(t, first, { capture: true, passive: false }); });
      if (!o.quiet) {
        sound = noise('shutter');
        if (o.fall) slam = noise('shutter-down');
      }
    }
    document.documentElement.appendChild(layer);
    if (o.sign) document.addEventListener('fullscreenchange', function () { (document.fullscreenElement || document.documentElement).appendChild(layer); });
    if (note) {
      fit();
      window.addEventListener('resize', fit);
      document.addEventListener('DOMContentLoaded', fit);
      document.addEventListener('visibilitychange', hush);
      if (o.fall) fall();
    }

    function noise(name) {
      try { var a = new Audio('/arcade/' + name + '.mp3'); a.preload = 'auto'; a.volume = .8; return a; } catch (e) { return null; }
    }

    function play(a) {
      try { var p = a && !document.hidden && a.play(); if (p && p.catch) p.catch(function () {}); } catch (e) {}
    }

    function hush() { // 다른 앱으로 가면 소리를 멈춥니다
      if (document.hidden) [sound, slam].forEach(function (a) { if (a) a.pause(); });
    }

    // 샷다 그림에서 움직이는 부분과 벽돌 벽을 나눠서 화면에 맞춥니다.
    function fit() {
      if (note !== box || went) return;
      var W = box.clientWidth, H = box.clientHeight, wide = W >= H, w = wide ? 1920 : 1080, h = wide ? 1200 : 2600;
      var u = Math.max(W / w, H / h), x = (W - w * u) / 2, a = Math.round(Math.max(0, x + (wide ? 184 : 76) * u)), b = W - a, t = Math.round((wide ? 112 : 92) * u);
      var pic = 'url(/arcade/shutter-' + (wide ? 'w' : 'm') + '.webp)';
      function lay(e, l, y, r, z) {
        var s = e.style;
        s.left = l + 'px'; s.top = y + 'px'; s.width = r + 'px'; s.height = z + 'px';
        return function (px, py) { s.backgroundImage = pic; s.backgroundSize = w * u + 'px ' + h * u + 'px'; s.backgroundPosition = px + 'px ' + py + 'px'; };
      }
      lay(door, a, t, b - a, H - t);
      lay(curtain, 0, 0, b - a, H - t + 15)(x - a, -t);
      lay(wall[0], 0, 0, W, t + 1)(x, 0); // 벽을 1픽셀씩 겹쳐서 틈으로 뒤가 비치지 않게 합니다
      lay(wall[1], 0, t, a && a + 1, H - t)(x, -t);
      lay(wall[2], a ? b - 1 : b, t, a && a + 1, H - t)(x - b + 1, -t);
      part('.bar').style.top = H - t + 'px';
      rise = H - t + 40;
      var side = wide && H < 520, room = b - x - 1056 * u; // 눕힌 폰에서는 그림 오른쪽 빈자리에 놓습니다
      paper.style.width = side ? Math.min(312, Math.max(250, room)) + 'px' : '';
    paper.classList.remove('tight');
    if (paper.offsetHeight > H - t - 16) paper.classList.add('tight');
      var pw = paper.offsetWidth, ph = paper.offsetHeight, y = side ? (H - t - ph) / 2 : 452 * u - t + 6;
      paper.style.left = Math.round(side ? b - a - pw - Math.max(0, room - pw) / 2 : (b - a - pw) / 2) + 'px';
      paper.style.top = Math.round(Math.max(6, Math.min(y, H - t - ph - 10))) + 'px';
    }

    // 안내가 떠 있는 동안에는 누르는 것이 뒤에 있는 페이지까지 가지 않습니다.
    function first(e) {
      if (note !== box) return;
      e.stopImmediatePropagation();
      if (e.type === 'touchmove' || e.type === 'wheel') { if (e.cancelable) e.preventDefault(); return; }
      var path = e.composedPath ? e.composedPath() : [e.target], key = e.type === 'keydown' ? e.key : '';
      if (/^(Arrow|Page|Home|End)/.test(key)) e.preventDefault();
      if (e.type === 'click' && path.indexOf(button) >= 0 || /^(Enter| )$/.test(key) || o.fall && key === 'Escape') { e.preventDefault(); if (!e.repeat) lift(); }
    }

    // 열려 있던 가게의 샷다가 내려와 바닥을 치고 튕깁니다. 시간은 shutter-down.mp3 에 맞춰져 있습니다.
    function fall() {
      var began = 0;
      try { back = new CloseWatcher(); back.onclose = function () { back = null; if (down) lift(); else early = true; }; } catch (e) {} // 안드로이드의 뒤로 가기로도 닫힙니다
      if (window.matchMedia && matchMedia('(prefers-reduced-motion:reduce)').matches) { landed(); return; }
      play(slam);
      box.style.opacity = 0;
      requestAnimationFrame(function step(now) {
        if (note !== box || went) return;
        began = began || now;
        var t = (now - began) / 1000, k = Math.min(1, t / .2), s = Math.min(1, Math.max(0, (t - .12) / .48)), b = t - .6, y = 0;
        if (s < 1) y = rise * (1 - s * s);
        else if (b < .2) y = b < .12 ? 24 * Math.sin(b / .12 * Math.PI) : 8 * Math.sin((b - .12) / .08 * Math.PI);
        curtain.style.transform = 'translate3d(' + (s > 0 && s < 1 ? Math.sin(t * 110) * .8 : 0).toFixed(2) + 'px,' + -y.toFixed(1) + 'px,0)';
        box.style.opacity = Math.min(1, k / .5);
        box.style.transform = 'scale(' + (k < 1 ? 1 + .42 * (1 - k) * (1 - k) : b > 0 ? 1 + .016 * Math.exp(-b * 9) * Math.abs(Math.cos(b * 48)) : 1).toFixed(4) + ')';
        if (b >= 0) down = true;
        if (b < .45) requestAnimationFrame(step); else landed();
      });
      setTimeout(landed, 3000); // 화면이 멈춰 있던 때
    }

    function landed() {
      if (note !== box || went) return;
      down = true;
      box.className = 'shop still';
      curtain.style.transform = box.style.transform = box.style.opacity = '';
      if (early) lift();
    }

    // 덜컹하고 들썩인 다음 말려 올라가고, 문 안으로 걸어 들어갑니다. 시간은 shutter.mp3 에 맞춰져 있습니다.
    function lift() {
      if (went || !down) return;
      went = true; box.className = 'shop on';
      play(sound);
      var began = 0;
      requestAnimationFrame(function step(now) {
        if (note !== box) return;
        began = began || now;
        var t = (now - began) / 1000, y = 0, s = Math.min(1, Math.max(0, (t - .24) / 1.05)), k = Math.min(1, Math.max(0, (t - 1.2) / .5));
        if (t < .24) y = t < .09 ? 16 * Math.sin(t / .09 * 1.5708) : t < .165 ? 16 - 11 * (t - .09) / .075 : 5;
        else y = 5 + (rise - 5) * Math.pow(s, 1.9);
        curtain.style.transform = 'translate3d(' + (s > 0 && s < 1 ? Math.sin(t * 95) * .8 : 0).toFixed(2) + 'px,' + -y.toFixed(1) + 'px,0)';
        box.style.transform = k ? 'scale(' + (1 + .42 * k * k).toFixed(4) + ')' : '';
        box.style.opacity = 1 - Math.max(0, k - .35) / .65;
        if (k < 1) requestAnimationFrame(step); else shut();
      });
      setTimeout(shut, 4000); // 화면이 멈춰 있던 때
    }

    function shut() {
      if (note !== box) return;
      box.parentNode.removeChild(box); note = null;
      types.forEach(function (t) { window.removeEventListener(t, first, true); });
      window.removeEventListener('resize', fit);
      document.removeEventListener('visibilitychange', hush);
      if (back) { back.onclose = null; back.destroy(); back = null; }
      if (!o.sign) layer.parentNode.removeChild(layer);
      if (o.done) o.done();
    }
  }

  // 같은 게임 안에서 다른 페이지로 옮겨 간 것일 때만 안내를 다시 띄우지 않습니다. 새로고침하거나 같은 주소로 다시 들어오면 처음처럼 띄웁니다.
  function passed() {
    var type = 'navigate', page = function (url) { return url.split(/[?#]/)[0].replace(/index\.html$/, ''); };
    try { if (sessionStorage.getItem('hg-kr-' + place) !== '1') return false; } catch (e) { return false; }
    try { type = performance.getEntriesByType('navigation')[0].type; } catch (e) {}
    return type === 'navigate' && document.referrer.indexOf(location.origin + '/' + place + '/') === 0 && page(document.referrer) !== page(location.href);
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
      '한국에서는 이 게임을 제공하지 않습니다.</p><p>지금 접속 위치: 대한민국</p><p class="why">경고: 절대로<br>VPN을 써서 접속하지 마세요.', 'This game is not available in South Korea.', '/arcade/', '오락실로 가기');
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
  function drop(k) { try { localStorage.removeItem(k); } catch (e) {} }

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
// 한국 기기에도 저장합니다. 저장해 둔 게임도 열 때마다 이 파일부터 새로 받아 실행하므로, 위의 BLOCK 은 저장해 둔 기기에서도 똑같이 적용됩니다.
// 인터넷이 끊긴 채로 열면 마지막으로 받아 둔 이 파일대로 열립니다.
// 끄려면 STORE 를 false 로 바꿉니다. 방문자가 다음에 들어올 때 저장해 둔 것도 지워집니다.
(function () {
  'use strict';

  var STORE = true;

  var place = location.pathname.split('/')[1] || '', sw = null, sent = false;
  try { sw = window.caches && navigator.serviceWorker; } catch (e) {}
  if (!sw || !place || place === 'aaffffffffff123' || place === 'hyeomgyu') return;
  var use = STORE ? start : forget;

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

  // STORE 를 껐을 때: 전에 저장해 둔 것을 지웁니다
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
