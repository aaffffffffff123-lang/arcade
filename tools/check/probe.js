// 게임 화면 안에 들어가서 도는 검사. 지금 화면에 보이는 것만 본다. crawl.cjs 가 모든 페이지에 넣는다.
//   __qa.check(손가락으로 하는 화면인가) → 걸린 것 목록 [{ kind, what, more }]
//   __qa.list()   → 누를 수 있는 것 목록        __qa.reveal(이름) → 밀어야 나오는 단추를 화면에 불러온다
//   __qa.sig()    → 화면의 지문 (누르기 전과 후를 견줘 반응이 있었는지 본다)
//   __qa.mark()   → 지금 보이는 것을 기억해 둔다. 이 뒤에 눌러서 뜬 창이 뒤에 있던 것을 가리는 것은 걸지 않는다
//   __qa.hangul() → 다른 언어로 열었는데 남아 있는 한국어
window.__qa = (() => {
  const css = e => getComputedStyle(e);
  const vis = e => {
    if (!(e instanceof Element)) return false;
    const r = e.getBoundingClientRect();
    if (r.width < 1 || r.height < 1) return false;
    for (let p = e; p; p = p.parentElement) {
      const s = css(p);
      if (s.display === 'none' || s.visibility === 'hidden' || +s.opacity < 0.06) return false;
    }
    return true;
  };

  // 밀 수 있는 상자. 없으면 null
  const scroller = (e, axis) => {
    for (let p = e.parentElement; p; p = p.parentElement) {
      const s = css(p), o = axis === 'y' ? s.overflowY : s.overflowX;
      const more = axis === 'y' ? p.scrollHeight > p.clientHeight + 2 : p.scrollWidth > p.clientWidth + 2;
      const page = p === document.scrollingElement && s.overflowY !== 'hidden' && css(document.body).overflowY !== 'hidden';
      if (more && (o === 'auto' || o === 'scroll' || page)) return p;
    }
    return null;
  };

  // 스크롤 상자와 화면에 잘리고 남는 자리
  const clip = (e, r = e.getBoundingClientRect(), from = e.parentElement) => {
    let b = { l: r.left, t: r.top, r: r.right, b: r.bottom };
    for (let p = from; p; p = p.parentElement) {
      if (css(p).overflow === 'visible') continue;
      const q = p.getBoundingClientRect();
      b = { l: Math.max(b.l, q.left), t: Math.max(b.t, q.top), r: Math.min(b.r, q.right), b: Math.min(b.b, q.bottom) };
    }
    return { l: Math.max(b.l, 0), t: Math.max(b.t, 0), r: Math.min(b.r, innerWidth), b: Math.min(b.b, innerHeight) };
  };

  const name = e => (e.innerText || e.value || e.getAttribute('aria-label') || e.title || e.placeholder || '').trim().replace(/\s+/g, ' ').slice(0, 40)
    || ('#' + (e.id || (typeof e.className === 'string' && e.className) || e.tagName)).slice(0, 40);

  // 읽어 주는 기계만 보는 글 (1px 상자에 넣어 눈에는 안 보인다)
  const unseen = e => {
    for (let p = e; p && p !== document.body; p = p.parentElement) {
      const s = css(p), r = p.getBoundingClientRect();
      if ((s.overflow !== 'visible' && (r.width <= 2 || r.height <= 2)) || /^rect\(0px,? 0px,? 0px,? 0px\)|^rect\(1px,? 1px,? 1px,? 1px\)/.test(s.clip) || /^inset\((50|100)%/.test(s.clipPath)) return true;
    }
    return false;
  };

  const pressable = e => e.matches('button,a[href],input:not([type=hidden]):not([type=range]),select,[role=button],[onclick],summary,label[for]')
    || (css(e).cursor === 'pointer' && !(e.parentElement && css(e.parentElement).cursor === 'pointer') && e.children.length < 6 && e.tagName !== 'CANVAS' && e !== document.body);
  const buttons = () => [...document.querySelectorAll('body *')].filter(e => pressable(e) && vis(e) && css(e).pointerEvents !== 'none' && !e.disabled && !e.closest('[inert]'));

  // 창이 떠서 뒤가 가려진 것은 문제가 아니다. 화면을 거의 덮는 층을 그 창으로 본다
  const layer = e => {
    for (let p = e; p && p !== document.body; p = p.parentElement) {
      const s = css(p);
      if (!/fixed|absolute/.test(s.position) && p.tagName !== 'DIALOG') continue;
      const q = p.getBoundingClientRect();
      if (q.width * q.height > innerWidth * innerHeight * .45 && s.pointerEvents !== 'none') return p;
    }
    return null;
  };
  const behind = (e, over) => {
    if (e.closest('[inert]')) return true;
    const d = over.closest('dialog[open]');
    if (d && !d.contains(e)) return true;
    const l = layer(over);
    return !!l && !l.contains(e);
  };

  // 단추 한가운데를 눌렀을 때 무엇이 눌리는가
  const hit = e => {
    const c = clip(e);
    if (c.r - c.l < 3 || c.b - c.t < 3) return { out: true, c };
    const x = (c.l + c.r) / 2, y = (c.t + c.b) / 2, top = document.elementFromPoint(x, y);
    return { x, y, c, over: top && top !== e && !e.contains(top) && !top.contains(e) ? top : null };
  };

  // 누르기 전에 보이던 것이, 눌러서 새로 뜬 것에 가려졌는가
  let old = null;
  const mark = () => { old = new WeakSet([...document.querySelectorAll('body *')].filter(vis)); };
  const popup = (e, over) => !!old && old.has(e) && !old.has(over);

  // 밀면 드러나는가. 밀린 화면의 글이 위나 아래에 붙어 있는 단추 뒤로 지나가는 것
  const slides = (e, over) => {
    const q = scroller(e, 'y');
    if (!q || (q.contains(over) && !stuck(over, q))) return false;
    const o = over.getBoundingClientRect(), b = q === document.scrollingElement ? { top: 0, bottom: innerHeight } : q.getBoundingClientRect();
    return (o.top + o.bottom) / 2 < (b.top + b.bottom) / 2 ? q.scrollTop > 4 : q.scrollTop < q.scrollHeight - q.clientHeight - 4;
  };
  const stuck = (e, q) => { for (let p = e; p && p !== q; p = p.parentElement) if (/fixed|sticky/.test(css(p).position)) return true; return false; };

  const solid = e => { // 글을 덮으면 안 보이게 되는 것인가
    const s = css(e), m = /rgba?\(([^)]+)\)/.exec(s.backgroundColor), a = m ? +(m[1].split(',')[3] ?? 1) : 0;
    return a > .35 || /^(IMG|SVG|CANVAS|BUTTON|PATH|CIRCLE|G|A)$/i.test(e.tagName) || s.backgroundImage !== 'none';
  };

  const check = touch => {
    const bad = [], seen = new Set(), vw = innerWidth, vh = innerHeight;
    const add = (kind, what, more = '') => { const k = kind + '|' + what; if (!seen.has(k)) { seen.add(k); bad.push({ kind, what, more }); } };
    // 화면 가운데에 떠 있는 창. 게임 그림(캔버스)이 화면을 덮고 있는 것은 창이 아니다
    const mid = document.elementFromPoint(vw / 2, vh / 2), big = mid && !/^(CANVAS|IMG|VIDEO)$/.test(mid.tagName) ? layer(mid) : null;
    const modal = document.querySelector('dialog[open]') || (big && big.querySelector('button,a,input,select,h1,h2,p') ? big : null);
    const under = r => { // 창 뒤에 있는 것인가 (화면 밖이면 창이 떠 있는 동안은 보지 않는다)
      const x = r.left + r.width / 2, y = r.top + r.height / 2;
      if (x < 0 || y < 0 || x > vw || y > vh) return true;
      const o = document.elementFromPoint(x, y);
      return !!o && modal.contains(o);
    };

    // ── 글
    const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    while (w.nextNode()) {
      const n = w.currentNode, t = n.data.trim(), p = n.parentElement;
      if (!t || !p || /^(SCRIPT|STYLE|OPTION|NOSCRIPT|TITLE)$/.test(p.tagName) || !vis(p) || unseen(p)) continue;
      const R = document.createRange();
      R.selectNodeContents(n);
      const rs = [...R.getClientRects()].filter(r => r.width > 0 && r.height > 0);
      if (!rs.length) continue;
      if (modal && !modal.contains(p) && !p.contains(modal) && under(rs[0])) continue;
      const s = css(p), fs = parseFloat(s.fontSize), short = t.slice(0, 40);
      if (/vertical/.test(s.writingMode)) continue;
      const rows = new Set(rs.map(r => Math.round(r.top / 3))).size;
      const L = Math.min(...rs.map(r => r.left)), Rr = Math.max(...rs.map(r => r.right)), T = Math.min(...rs.map(r => r.top)), B = Math.max(...rs.map(r => r.bottom));

      if (rows >= 4 && t.replace(/\s/g, '').length / rows <= 2.3) add('글이 세로로 찌그러짐', short, rows + '줄');

      // 큰 글과 단추에서 낱말이 줄 끝에서 끊기는가. 본문은 흔해서 보지 않는다
      if (fs >= 22 || p.closest('button,[role=button]')) {
        const words = [...n.data.matchAll(/[가-힣A-Za-z]{2,}/g)].map(m => [m.index, m[0]]);
        // 일본어와 중국어는 문장이면 아무 데서나 줄을 바꾸는 것이 보통이라 짧은 제목과 단추 이름만 본다
        if (/[぀-ヿ一-鿿]/.test(t) && t.length <= 12 && window.Intl && Intl.Segmenter) for (const g of new Intl.Segmenter(document.documentElement.lang || 'ja', { granularity: 'word' }).segment(n.data)) if (g.isWordLike && g.segment.length > 1 && /[぀-ヿ一-鿿]/.test(g.segment)) words.push([g.index, g.segment]);
        for (const [i, word] of words) {
          R.setStart(n, i);
          R.setEnd(n, i + word.length);
          if (new Set([...R.getClientRects()].filter(r => r.width > 0).map(r => Math.round(r.top / 6))).size > 1) add('낱말이 두 줄로 끊김', word.slice(0, 40), short);
        }
        const last = rs[rs.length - 1]; // 커지면서 나타나는 글도 있어서 글자 크기가 아니라 줄 높이와 견준다
        if (fs >= 22 && rows > 1 && t.length > 4 && last.width < last.height * .95) add('제목 끝 한 글자만 다음 줄로 떨어짐', short);
      }

      const cut = (() => {
        for (let q = p; q; q = q.parentElement) {
          const z = css(q);
          if (z.overflowX === 'visible' || q === document.body || q === document.documentElement) continue;
          const b = q.getBoundingClientRect();
          if ((Rr > b.right + 3 || L < b.left - 3) && !/auto|scroll/.test(z.overflowX) && B > b.top && T < b.bottom) return q;
        }
        return null;
      })();
      if (cut && t.length > 1 && s.textOverflow !== 'ellipsis' && !/marquee|ticker/i.test(cut.className)) add('글이 옆으로 잘림', short, Math.round(Rr - cut.getBoundingClientRect().right) + 'px');
      if ((Rr > vw + 3 || L < -3) && B > 0 && T < vh && !scroller(p, 'x') && !cut) add('글이 화면 옆으로 나감', short, `${Math.round(L)}~${Math.round(Rr)} / ${vw}`);
      if (T < vh - 2 && B > vh + 4 && !scroller(p, 'y') && s.position !== 'absolute') add('글이 화면 아래로 잘림', short, `${Math.round(T)}~${Math.round(B)} / ${vh}`);
      if (T > vh && !scroller(p, 'y') && t.length > 3) add('화면 아래라 볼 수 없는 글', short, `${Math.round(T)} / ${vh}`);

      { // 글 위를 다른 것이 덮고 있는가 (첫 줄의 몇 자리를 찍어 본다)
        const through = s.pointerEvents === 'none', own = [p.style.getPropertyValue('pointer-events'), p.style.getPropertyPriority('pointer-events')]; // 누르면 뒤로 통과하는 글은 잠깐 눌리게 해 놓고 잰다
        if (through) p.style.setProperty('pointer-events', 'auto', 'important');
        const q = rs[0], c = clip(p, q, p); // 글이 제 칸 밖으로 넘친 것까지 본다
        const spots = fs >= 22 ? [.03, .15, .5, .85, .97].flatMap(k => [[k, .5], [k, .3], [k, .7]]) : [[.15, .5], [.5, .5], [.85, .5]]; // 제목은 양 끝과 위아래까지
        for (const [k, m] of spots) {
          const x = q.left + q.width * k, y = q.top + q.height * m;
          if (x <= c.l || x >= c.r || y <= c.t || y >= c.b) continue;
          const o = document.elementFromPoint(x, y);
          if (!o || o === p || p.contains(o) || o.contains(p) || behind(p, o) || popup(p, o) || slides(p, o) || !solid(o)) continue;
          if (!vis(o)) continue; // 글 위에 투명한 고르기 칸을 덮어 둔 언어 단추
          add('글이 다른 것에 가려짐', short, '위에 ' + name(o) + ' <' + o.tagName + '>');
          break;
        }
        if (through) p.style.removeProperty('pointer-events');
        if (through && own[0]) p.style.setProperty('pointer-events', ...own);
      }
      if (touch && fs < 9 && t.length > 2 && T < vh && B > 0) add('글자가 너무 작음', short, fs.toFixed(1) + 'px');
    }

    // ── 그림으로 그린 제목 (svg 의 글)
    for (const u of document.querySelectorAll('svg use, svg text')) {
      if (u.closest('defs,clipPath,mask,symbol') || !vis(u.ownerSVGElement)) continue;
      const src = u.tagName === 'use' ? document.querySelector(u.getAttribute('href') || u.getAttribute('xlink:href') || 'nothing') : u, t = src && src.tagName === 'text' ? src.textContent.trim() : '';
      const r = u.getBoundingClientRect();
      if (t && r.width > 0 && r.bottom > 0 && r.top < vh && (r.right > vw + 4 || r.left < -4) && !scroller(u, 'x')) add('글이 화면 옆으로 나감', t.slice(0, 40), `${Math.round(r.left)}~${Math.round(r.right)} / ${vw}`);
    }

    // ── 화면
    const root = document.documentElement;
    if (document.scrollingElement.scrollWidth > vw + 3 && css(document.body).overflowX !== 'hidden' && css(root).overflowX !== 'hidden') add('화면이 옆으로 밀림', document.scrollingElement.scrollWidth + ' > ' + vw);

    // ── 단추
    for (const e of buttons()) {
      const h = hit(e), r = e.getBoundingClientRect(), at = `${Math.round(r.left)},${Math.round(r.top)} ${Math.round(r.width)}x${Math.round(r.height)}`;
      const canScroll = scroller(e, 'y') || scroller(e, 'x');
      if (h.out) { if (!canScroll && r.width > 6 && !(modal && !modal.contains(e) && under(r))) add('누를 수 없는 단추(화면 밖)', name(e), at); continue; }
      if (h.over && (behind(e, h.over) || popup(e, h.over))) continue;
      if (!canScroll && (h.c.r - h.c.l) * (h.c.b - h.c.t) < r.width * r.height * .6) add('단추가 화면에 잘림', name(e), at);
      if (h.over && !scroller(e, 'y')) add('단추가 다른 것에 가려짐', name(e), '위에 ' + name(h.over) + ' <' + h.over.tagName + '>');
      if (touch && Math.min(r.width, r.height) < 24 && !/^(INPUT|LABEL)$/.test(e.tagName) && css(e).display !== 'inline') add('단추가 너무 작음', name(e), `${Math.round(r.width)}x${Math.round(r.height)}`);
    }
    return bad;
  };

  const sig = () => {
    const o = [];
    for (const e of document.querySelectorAll('body *')) {
      if (/^(SCRIPT|STYLE)$/.test(e.tagName)) continue;
      const r = e.getBoundingClientRect();
      if (r.width < 1 || r.height < 1 || r.bottom < 0 || r.top > innerHeight || r.right < 0 || r.left > innerWidth || !vis(e)) continue;
      const s = css(e), svg = e.closest('svg') && e.tagName !== 'svg'; // 그림 안쪽은 모양과 색만 (스피커 단추는 그림만 바뀐다)
      if (svg) { o.push([e.tagName, e.getAttribute('d') || '', s.fill, s.stroke].join('~')); continue; }
      const own = [...e.childNodes].filter(n => n.nodeType === 3).map(n => n.data.trim()).join('|');
      o.push([e.tagName, own, Math.round(r.left / 6), Math.round(r.top / 6), Math.round(r.width / 6), Math.round(r.height / 6), s.backgroundColor, s.color, s.borderColor, e.value ?? '', e.checked ?? '',
        e.className, e.getAttribute('aria-label') || '', e.getAttribute('aria-pressed') || '', e.getAttribute('src') || '', s.backgroundImage.slice(0, 60)].join('~'));
    }
    return o.join('\n');
  };

  // 밀어야 나오는 단추: 그 스크롤 상자가 다른 창에 덮여 있지 않은가
  const covered = e => {
    const q = scroller(e, 'y');
    if (!q || q === document.scrollingElement) return false;
    const r = q.getBoundingClientRect(), k = (v, m) => Math.min(m - 2, Math.max(1, v));
    const o = document.elementFromPoint(k(r.left + r.width / 2, innerWidth), k((Math.max(r.top, 0) + Math.min(r.bottom, innerHeight)) / 2, innerHeight));
    return !(o && (q.contains(o) || o.contains(q)));
  };
  const list = () => buttons().map(e => {
    const h = hit(e), r = e.getBoundingClientRect();
    return { name: name(e), tag: e.tagName, href: e.getAttribute('href') || '', x: h.x, y: h.y, ok: !h.out && !h.over, far: !!h.out && !!scroller(e, 'y') && !covered(e), half: (h.c.r - h.c.l) * (h.c.b - h.c.t) < r.width * r.height * .7, area: (r.width * r.height) | 0 };
  });
  const reveal = n => {
    const e = buttons().find(e => name(e) === n && !!scroller(e, 'y'));
    if (!e) return null;
    e.scrollIntoView({ block: 'center' });
    const h = hit(e);
    return h.out || h.over ? null : { name: n, x: h.x, y: h.y };
  };

  const hangul = () => {
    const o = new Set(), w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    while (w.nextNode()) {
      const p = w.currentNode.parentElement;
      if (p && !/^(SCRIPT|STYLE|OPTION|NOSCRIPT)$/.test(p.tagName) && !p.closest('[translate=no],[lang=ko],select') && vis(p) && /[가-힣]/.test(w.currentNode.data)) o.add(w.currentNode.data.trim().slice(0, 40));
    }
    return [...o];
  };

  return { check, sig, mark, list, reveal, hangul };
})();
