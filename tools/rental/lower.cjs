// 표준 입력으로 받은 코드들을 옛날 엔진 문법으로 바꾼다. 이름과 순서는 그대로 두고 문법만 바꾼다
const es = require('esbuild');
let s = ''; process.stdin.on('data', d => s += d).on('end', () => {
  const out = JSON.parse(s).map((c, i) => { const r = es.transformSync(c, { loader: 'js', target: ['chrome61', 'safari11.1'], charset: 'utf8', legalComments: 'inline', logLevel: 'silent' });
    if (r.warnings.length) process.stderr.write(r.warnings.map(w => i + ' ' + w.text + ' ' + (w.location ? w.location.lineText.slice(0, 120) : '')).join('\n') + '\n');
    return '\n' + r.code.replace(/<\/script/gi, '<\\/script'); });
  process.stdout.write(JSON.stringify(out)); });
