// 게임이 구글·jsdelivr 에서 받아 쓰던 글꼴을 npm 꾸러미에서 가져와, 그 게임에 나오는 글자만 남겨 파일 안에 넣는다.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import subsetFont from 'subset-font';
import fontverter from 'fontverter';
import hbPromise from 'harfbuzzjs';

const NM = path.join(path.dirname(fileURLToPath(import.meta.url)), 'node_modules');
const hb = await hbPromise;
const covers = new Map(), sfnts = new Map();
async function sfnt(f) { if (!sfnts.has(f)) sfnts.set(f, Buffer.from(await fontverter.convert(fs.readFileSync(f), 'sfnt'))); return sfnts.get(f); }
async function cover(f) {
  if (covers.has(f)) return covers.get(f);
  const blob = hb.createBlob(await sfnt(f)), face = hb.createFace(blob, 0), set = new Set(face.collectUnicodes()); face.destroy(); blob.destroy(); covers.set(f, set); return set;
}
const ranges = list => { const a = [...new Set(list)].sort((x, y) => x - y), out = []; for (let i = 0; i < a.length; i++) { let j = i; while (a[j + 1] === a[j] + 1) j++; out.push(i === j ? 'U+' + a[i].toString(16) : 'U+' + a[i].toString(16) + '-' + a[j].toString(16)); i = j; } return out.join(','); };

// 주소에서 어떤 글꼴의 어떤 굵기인지 읽는다
export function wanted(url, opt = {}) {
  const out = [];
  if (/fonts\.googleapis\.com\/css2/.test(url)) for (const f of new URL(url.replace(/&amp;/g, '&')).searchParams.getAll('family')) {
    const [name, spec] = f.split(':'), w = spec ? spec.split('@')[1].split(';').map(x => +x.split(',').pop()) : [400];
    for (const weight of w) out.push({ family: name, weight, dir: `${NM}/@fontsource/${name.toLowerCase().replace(/ /g, '-')}/files`, base: name.toLowerCase().replace(/ /g, '-') });
  }
  else if (/pretendard/.test(url)) { const N = { 400: 'Regular', 500: 'Medium', 600: 'SemiBold', 700: 'Bold', 800: 'ExtraBold', 900: 'Black' }; for (const weight of opt.pretendard || [400, 500, 600, 700, 800]) out.push({ family: 'Pretendard', weight, file: `${NM}/pretendard/dist/web/static/woff2/Pretendard-${N[weight]}.woff2` }); }
  else if (/galmuri/.test(url)) for (const [family, weight, n] of [['Galmuri7', 400, 'Galmuri7'], ['Galmuri9', 400, 'Galmuri9'], ['Galmuri11', 400, 'Galmuri11'], ['Galmuri11', 700, 'Galmuri11-Bold'], ['Galmuri14', 400, 'Galmuri14']]) out.push({ family, weight, file: `${NM}/galmuri/dist/${n}.woff2`, onlyIfNamed: true });
  else return null;
  return out;
}

const ideo = c => (c >= 0x4e00 && c <= 0x9fff) || (c >= 0x3400 && c <= 0x4dbf) || (c >= 0xf900 && c <= 0xfaff);
// all: 게임에 나오는 모든 글, own: 번역 파일을 뺀 글. 한자는 own 에 나오는 것만 넣는다 (중국어 문장은 그 기기의 글꼴로 나온다)
export async function embed(urls, all, own, put, opt = {}) {
  // 중국어·일본어 문장부호는 한글 글꼴로 나오면 자리가 어긋난다. 그 말의 글자와 같은 글꼴로 나오게 둔다
  const MARK = new Set([...'，。、：；？！（）「」『』《》〈〉【】～…“”‘’・ー'].map(c => c.codePointAt(0)));
  const need = new Set(); for (let c = 32; c < 127; c++) need.add(c);
  for (const ch of all) { const c = ch.codePointAt(0); if (c > 126 && !ideo(c) && !MARK.has(c) && !(c >= 0x3040 && c <= 0x30ff)) need.add(c); }
  const han = new Set(); for (const ch of own) { const c = ch.codePointAt(0); if (ideo(c)) han.add(c); }
  let css = '', bytes = 0; const seen = new Set();
  for (const url of urls) for (const w of wanted(url, opt) || []) {
    const id = w.family + w.weight; if (seen.has(id)) continue; seen.add(id);
    if (w.onlyIfNamed && !all.includes(w.family)) continue;
    const files = w.file ? [w.file] : ['latin', 'korean', 'japanese', 'latin-ext'].map(s => `${w.dir}/${w.base}-${s}-${w.weight}-normal.woff2`).filter(f => fs.existsSync(f));
    if (!files.length) { console.log('   글꼴 없음', w.family, w.weight); continue; }
    const left = new Set([...need, ...han]); if (/ JP$/.test(w.family)) for (const ch of all) { const c = ch.codePointAt(0); if (c >= 0x3040 && c <= 0x30ff || MARK.has(c)) left.add(c); }
    if (!w.file) for (const f of fs.readdirSync(w.dir).filter(f => new RegExp(`^${w.base}-\\d+-${w.weight}-normal\\.woff2$`).test(f))) files.push(`${w.dir}/${f}`); // 큰 묶음에 없는 글자는 잘게 나뉜 것에서 찾는다
    for (const f of files) {
      if (!left.size) break;
      const has = await cover(f), take = [...left].filter(c => has.has(c)); if (!take.length || (take.length < 2 && take[0] < 128)) continue;
      take.forEach(c => left.delete(c));
      const out = await subsetFont(await sfnt(f), String.fromCodePoint(...take), { targetFormat: 'woff2' }), key = `pk-font/${path.basename(f, '.woff2')}.woff2`;
      put(key, out); bytes += out.length;
      css += `@font-face{font-family:'${w.family}';font-style:normal;font-weight:${w.weight};font-display:swap;src:url("@@F:${key}@@") format('woff2');unicode-range:${ranges(take)}}\n`;
    }
  }
  return { css, bytes };
}
