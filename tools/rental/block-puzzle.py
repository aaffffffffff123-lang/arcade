r"""블록 퍼즐(본편·쓰레기통·유토피아·음악)을 파일 하나로 묶는다. 다른 게임은 pack.mjs 가 묶는데, 블록 퍼즐만 따로 하는 것이 있어서 나눠 두었다.
   python3 block-puzzle.py <block-puzzle 폴더> <만들 파일> ['2026-12-25 13:59']   마지막은 게임이 마지막으로 바뀐 한국 시각

   - 사이트에서 하던 기록은 파일로 넘어오지 않으므로 1~100판을 골라서 시작할 수 있다
   - 주소를 전혀 바꾸지 않고 방문 기록도 쌓지 않는다. 받은 파일을 연 창은 주소가 조금만 달라져도 다시 열지 못하는 브라우저가 있다
   - 창 이름에는 판을 깼을 때와 다른 앱으로 넘어갈 때만 기록을 적는다. 폰의 뒤로 가기는 CloseWatcher 로 받는다
   - 바깥 주소를 하나도 걸어 두지 않는다. 소개 칸(og)의 사이트 주소, 구석 얼굴과 메일·사이트 링크까지 전부 글자로만 둔다
   - 게임이 준비될 때까지 시작 단추를 잠그고, 안 되면 까닭을 보여 준다
   - 옛날 브라우저 엔진(크롬 61, 사파리 11 부터)이 읽을 수 있는 문법으로 바꿔 넣는다

   게임 코드의 정해진 자리를 찾아 바꾸므로, 그 자리가 바뀌면 멈추고 어디인지 알려 준다"""
import re, sys, os, json, base64, subprocess

S, O = sys.argv[1], sys.argv[2]
MAIL = 'aaffffffffff123@gmail.com'
SITE = 'https://aaffffffffff123-lang.github.io/arcade/'
rd = lambda n: open(S + '/' + n, encoding='utf-8').read()
raw = lambda n: base64.b64encode(open(S + '/' + n, 'rb').read()).decode()
safe = lambda s: re.sub(r'</(script)', r'<\\/\1', s, flags=re.I)


class Page:
    def __init__(self, text): self.t = text
    def sub(self, a, b, n=1):
        assert self.t.count(a) == n, (self.t.count(a), a[:90])
        self.t = self.t.replace(a, b)
    def ver(self, a, b):
        # 게임을 고치면 ?v= 뒤의 숫자가 올라간다. 그 숫자는 보지 않고 찾는다
        how = re.escape(a).replace(r'\?v=0', r'\?v=\d+'); n = len(re.findall(how, self.t))
        assert n == 1, (n, a[:90])
        self.t = re.sub(how, lambda m: b, self.t)


# ── 기록 ─────────────────────────────────────────
# 저장이 되는 브라우저(PC 등)는 원래 게임이 하던 대로 저장한다.
# 안드로이드에서 받은 파일을 바로 열면 브라우저가 저장을 막는다. 그때는 창 이름에 기록을 적어 두어
# 다른 앱에 갔다 와서 창이 새로 불려도 이어지게 하고, 「기록 저장」을 누르면 기록을 담은 이 게임을 새 파일로 받게 한다.
# 주소 뒤에는 적지 않는다. 받은 파일을 연 창은 주소가 한 글자만 달라져도 다시 열 수 없다.
# 새 파일의 bp-record 칸에 기록이 들어 있고, 그 파일을 열면 거기서 이어진다.
KEEP = r'''(function(){
  var inner=false; try{inner=window.parent!==window&&!!window.parent.bpFile}catch(e){}
  var parse=function(t){try{var d=JSON.parse(t);return d&&d.bp===1&&d.d&&typeof d.d==='object'?d.d:null}catch(e){return null}};
  var far=function(get){var n=0;['bp.level','bp.pick','bp.clock','bp.utopia.level','bp.utopia.pick','bp.utopia.clock'].forEach(function(k){n+=parseInt(get(k),10)||0});return n};
  var shop=null; try{shop=inner?window.parent.bpShop:window.__shop}catch(e){} window.bpShop=shop=shop||null; // 게임이 전부 든 대여점 파일(shop.js)에서 고른 것이면 그 진열장
  var kept=null; if(!inner){var tag=document.getElementById('bp-record');kept=tag&&parse(tag.textContent)}
  window.bpFile=true; window.BP_NOSAVE=false;
  try{history.pushState=history.replaceState=function(){}}catch(e){}
  try{
    localStorage.setItem('bp.probe','1');localStorage.removeItem('bp.probe');
    if(kept&&far(function(k){return kept[k]})>far(function(k){return localStorage.getItem(k)}))
      for(var k in kept)localStorage.setItem(k,kept[k]);
    return;
  }catch(e){}
  window.BP_NOSAVE=true;
  var box=null; if(inner)box=window.parent.bpBox;
  if(!box){
    var data={}, has=function(k){return Object.prototype.hasOwnProperty.call(data,k)};
    data=parse(window.name)||kept||{};
    var put=function(){if(shop)return shop.note(data);try{window.name=JSON.stringify({bp:1,d:data})}catch(e){}};
    box=window.bpBox={
      getItem:function(k){k=String(k);return has(k)?data[k]:null},
      setItem:function(k,v){k=String(k);var up=/\.(level|pick)$/.test(k)&&data[k]!==String(v);data[k]=String(v);if(up)setTimeout(put,0)},
      removeItem:function(k){delete data[String(k)]},
      all:function(){return JSON.stringify({bp:1,d:data})}
    };
    addEventListener('beforeunload',put);
    addEventListener('pagehide',put);
    document.addEventListener('visibilitychange',function(){if(document.hidden)put()});
  }
  try{Object.defineProperty(window,'localStorage',{configurable:true,value:box})}catch(e){}
})();'''

# 게임이 화면을 건드리기 직전의 뼈대를 떠 둔다. 저장할 때 뼈대에 스크립트와 기록을 도로 끼워 새 파일을 만든다.
SNAP = r'''(function(){
  if(!window.BP_NOSAVE)return;
  var live=[].slice.call(document.scripts), root=document.documentElement.cloneNode(true), copy=[].slice.call(root.getElementsByTagName('script'));
  copy.forEach(function(s,i){s.textContent='';s.setAttribute('data-bp',i)});
  var frame=root.outerHTML.replace(/<\/body>\s*<\/html>\s*$/i,'');
  root=copy=null;
  window.bpSaveCopy=function(){
    var num=function(k){return parseInt(bpBox.getItem(k),10)||0};
    var at=Math.max(1,num('bp.level'),num('bp.pick')), up=Math.max(num('bp.utopia.level'),num('bp.utopia.pick'));
    var name='block-puzzle-'+at+(up>1?'-'+up:'')+'.html', rec=bpBox.all().replace(/</g,'\\u003c');
    var html='<!doctype html>\n'+frame.replace(/<script([^>]*?) data-bp="(\d+)"([^>]*)><\/script>/g,function(m,a,i,b){
      var s=live[+i];return '<script'+a+b+'>'+(s.id==='bp-record'?rec:s.textContent)+'<\/script>'});
    html+='<script id="bp-main">'+document.getElementById('bp-main').textContent+'<\/script>\n<i id="bp-end" hidden></i>\n</body>\n</html>\n';
    var a=document.createElement('a'), url=URL.createObjectURL(new Blob([html],{type:'text/html'}));
    a.href=url;a.download=name;a.style.display='none';document.body.appendChild(a);a.click();a.remove();
    setTimeout(function(){URL.revokeObjectURL(url)},120000);
    return name;
  };
})();'''

WORDS = {
    'ko': ('판 고르기', '기록 저장', '새로 받은 {file} 파일을 열면 여기서 이어집니다.', '다른 게임 받기', '중국 본토에서는 안 열립니다'),
    'ja': ('レベルを選ぶ', '記録を保存', '新しく保存した {file} を開くと、ここから続けられます。', 'ほかのゲームをダウンロード', '中国本土からは開けません'),
    'en': ('Choose a level', 'Save progress', 'Open the new file {file} to continue from here.', 'Download more games', 'Not reachable from mainland China'),
    'zh-Hans': ('选择关卡', '保存进度', '下次打开新保存的 {file}，就能从这里继续。', '下载其他游戏', '中国大陆打不开'),
    'zh-Hant': ('選擇關卡', '儲存進度', '下次打開新儲存的 {file}，就能從這裡繼續。', '下載其他遊戲', '中國大陸打不開'),
}
PACKWORDS = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'words.json'), encoding='utf-8'))  # 다른 게임 파일들과 같이 쓰는 말
# 안 해 본 판도 고를 수 있으니 '지난 판 다시 하기' 가 맞지 않아 이름을 바꾼다
ADD_WORDS = 'for(const [l,w] of Object.entries(' + json.dumps(
    {k: {'replay': a, 'saveCopy': b, 'savedCopy': c, 'moreGames': d, 'farAway': e, 'reportBug': PACKWORDS[k]['report'], 'otherGames': PACKWORDS[k]['other']} for k, (a, b, c, d, e) in WORDS.items()}, ensure_ascii=False) + '))Object.assign(blockPuzzleMessages[l],w);\n'

# ── 구석 얼굴: 게임을 떠나지 않고 메일과 사이트 주소를 보여 준다 ─────────
CSS = '''
#contactDlg{z-index:30}
#contactDlg svg{display:block;width:66px;height:66px;margin:0 auto 8px}
#contactDlg h2{margin-bottom:16px;font-size:22px}
#contactDlg a{display:block;margin-top:10px;padding:13px 10px;border:1.5px solid #ead2b0;border-radius:14px;background:#fff;color:#8a4a2a;
  font-size:15px;font-weight:800;line-height:1.35;text-decoration:none;overflow-wrap:anywhere;box-shadow:0 3px 0 #ead2b0;
  -webkit-user-select:text;user-select:text;-webkit-touch-callout:default}
#contactDlg .more{background:#ff7550;border-color:#d9562f;color:#fff;font-size:17px;box-shadow:0 3px 0 #c94a2f}
#contactDlg a+a+a{font-size:clamp(10.5px,3.2vw,12.5px);padding-block:14px}
#contactDlg .far{display:block;margin-top:7px;font-size:12px;font-weight:700;color:#b5321c}
#contactDlg .far[hidden]{display:none}
#contactDlg a:active{transform:translateY(2px);box-shadow:0 1px 0 #ead2b0}
#contactDlg button{margin-top:16px}
#contactDlg .card{max-height:94vh;overflow:auto;overscroll-behavior:contain}
#contactDlg .card[hidden]{display:none}
#contactDlg .bug{margin-top:16px}#contactDlg .bug+button{margin-top:10px}
#contactDlg .bpAt{margin:12px 0 0;font-size:12px;font-weight:700;color:#a98d72}
#contactDlg .rp-title{margin-bottom:12px}
#contactDlg textarea{display:block;box-sizing:border-box;width:100%;min-height:96px;margin:0;padding:11px 13px;border:1.5px solid #ead2b0;border-radius:14px;background:#fff;color:#4a3326;font:inherit;font-size:16px;font-weight:600;line-height:1.45;resize:vertical;-webkit-user-select:text;user-select:text;touch-action:auto}
#contactDlg textarea::placeholder{color:#b9a48e}
#contactDlg .rp-with{margin:12px 0 5px;font-size:12.5px;font-weight:800;text-align:left;color:#d9562f}
#contactDlg .rp-info{margin:0;max-height:84px;overflow:auto;padding:8px 11px;border-radius:12px;background:#f7ead6;font:inherit;font-size:11.5px;font-weight:600;line-height:1.45;text-align:left;color:#7a5a40;white-space:pre-wrap;overflow-wrap:anywhere;touch-action:pan-y}
#contactDlg .rp-send{margin-top:14px}#contactDlg .rp-help{margin:12px 0 2px;font-size:13.5px;font-weight:700;line-height:1.5;color:#b5321c}#contactDlg .rp-help[hidden]{display:none}#contactDlg .rp-copy,#contactDlg .rp-back{margin-top:10px}
#contactDlg .rp-to{margin:12px 0 0;font-size:13.5px;font-weight:700;color:#8a4a2a;overflow-wrap:anywhere;-webkit-user-select:text;user-select:text}
@media(max-height:520px){#contactDlg svg{display:none}#contactDlg .card{padding-block:16px}#contactDlg h2{margin-bottom:8px}#contactDlg button{margin-top:12px}}
.bpSaved{margin:9px 2px 0;font-size:13px;font-weight:700;line-height:1.45;color:#7a5a40;overflow-wrap:anywhere}
.bpSaved[hidden]{display:none}
@media(max-height:435px) and (min-width:520px){html.bpNoSave #pauseDlg #replayBtn{grid-column:auto!important}#pauseDlg .bpSaved{grid-column:1/-1;margin-top:4px}}
'''
JS = '''
/* 파일판: 구석 얼굴을 누르면 메일과 사이트 주소 */
(function(){
  var dlg=document.getElementById('contactDlg'), face=document.getElementById('arcadeFace');
  dlg.querySelector('svg').innerHTML=face.querySelector('svg').innerHTML;
  try{ dlg.querySelector('.far').hidden=!/^Asia[/](Shanghai|Urumqi|Chongqing|Harbin|Kashgar)$|^PRC$/.test(Intl.DateTimeFormat().resolvedOptions().timeZone); }catch(e){}
  var inner=false; try{inner=window.parent!==window&&!!window.parent.bpFile}catch(e){}
  var leave=function(){bpShop.leave(window.BP_NOSAVE?JSON.parse((window.bpBox||window.parent.bpBox).all()).d:null)};
  dlg.querySelector('[data-go=shop]').setAttribute('data-i18n',window.bpShop?'otherGames':'moreGames');
  var main=dlg.querySelector('.card'), form=dlg.querySelector('.bpForm'), RW=REPORTWORDS, AT='WHEN';
  function word(){ var l=document.documentElement.lang; return RW[l]||RW[String(l).slice(0,2)]||RW.ko; }
  function view(on){ main.hidden=!!on; form.hidden=!on; if(!on){ form.textContent=''; return; }
    hgReport(form,{words:word(),to:dlg.querySelector('[data-go=mail]').textContent,name:document.title,id:'block-puzzle',at:AT,more:(window.bpShop?['in rental-shop file']:[]).concat(window.BP_NOSAVE?['storage blocked']:[]).concat((window.bpErr||[]).slice(-3)),back:function(){view(false)}});
    form.querySelector('.rp-send').classList.add('primary'); form.querySelector('.rp-copy').classList.add('secondary'); form.querySelector('.rp-back').classList.add('secondary'); }
  function shut(){ if(!dlg.classList.contains('open'))return false; dlg.classList.remove('open'); view(false); return true; }
  window.shutContact=shut;
  face.addEventListener('click',function(e){ e.preventDefault(); e.stopImmediatePropagation(); dlg.querySelector('.bpAt').textContent=AT?document.title+' \u00b7 '+word().at.replace('{at}',hgReportDate(AT,'day')):''; dlg.classList.add('open'); },true);
  dlg.addEventListener('click',function(e){
    var go=e.target.closest('[data-go]');
    if(go){ var l=document.createElement('a'); var k=go.getAttribute('data-go'); if(k==='shop'&&window.bpShop)return leave(); l.href=k==='shop'?'SHOP':(k==='mail'?'mailto:':'https://')+go.textContent; l.target='_blank'; l.rel='noopener'; document.body.appendChild(l); l.click(); l.remove(); return; }
    if(!e.target.isConnected)return;
    if(e.target.closest('.bug'))return view(true);
    if(e.target===dlg||(e.target.closest('button')&&!form.contains(e.target)))shut();
  });
  document.addEventListener('keydown',function(e){ var t=e.target; if(e.key==='Enter'&&t&&t.closest&&t.closest('#arcadeFace,[data-go]')){ e.preventDefault(); t.closest('#arcadeFace,[data-go]').dispatchEvent(new MouseEvent('click',{bubbles:true,cancelable:true})); } });
  window.addEventListener('keydown',function(e){ if(e.key==='Escape'&&shut())e.stopImmediatePropagation(); },true);
  if(!inner)window.addEventListener('popstate',function(e){
    var f=document.querySelector('#otherWorld iframe'), w=f&&f.contentWindow, hit=shut();
    try{ hit=(w&&w.shutContact&&w.shutContact())||hit; }catch(x){}
    if(hit){ e.stopImmediatePropagation(); try{history.pushState({bp:1},'')}catch(x){} return; }
    // 첫 화면에서 더 돌아갈 데가 없으면 진열장으로
    if(window.bpShop&&document.querySelector('#titleDlg.open')&&!document.querySelector('#pickDlg.open')){ e.stopImmediatePropagation(); leave(); }
  });
  if(window.bpShop&&!inner)addEventListener('message',function(e){if(e.data&&e.data.__shop==='back'&&e.source===window.parent)dispatchEvent(new PopStateEvent('popstate',{state:null}))});
})();
'''
# 시작 단추. 게임 코드는 파일 맨 뒤에 있어서, 준비되기 전이나 실패했을 때도 단추는 멀쩡해 보였다.
#   wait 준비 중   gl 3D 를 못 씀   old 코드가 도중에 멈춤(대개 옛날 브라우저)   cut 파일이 끝까지 안 옴
WAIT_WORDS = {
    'ko': {'wait': '불러오는 중…', 'gl': '여기서는 3D 화면이 나오지 않습니다. 이 파일을 다른 브라우저로 열어 주세요.', 'old': '이 브라우저에서는 게임이 돌아가지 않습니다. 이 파일을 다른 브라우저로 열어 주세요.', 'cut': '파일이 끝까지 받아지지 않았습니다. 다시 받아 주세요.'},
    'ja': {'wait': '読み込み中…', 'gl': 'ここでは3D画面を表示できません。このファイルを別のブラウザで開いてください。', 'old': 'このブラウザではゲームが動きません。このファイルを別のブラウザで開いてください。', 'cut': 'ファイルが最後までダウンロードされていません。もう一度ダウンロードしてください。'},
    'en': {'wait': 'Loading…', 'gl': '3D graphics do not work here. Please open this file in another browser.', 'old': 'The game cannot run in this browser. Please open this file in another browser.', 'cut': 'The file was not downloaded completely. Please download it again.'},
    'zh-Hans': {'wait': '加载中…', 'gl': '这里显示不了 3D 画面。请用别的浏览器打开这个文件。', 'old': '这个浏览器运行不了游戏。请用别的浏览器打开这个文件。在微信里打开的话，先点右上角「···」→「用其他应用打开」，再选浏览器。', 'cut': '文件没有下载完整，请重新下载。'},
    'zh-Hant': {'wait': '載入中…', 'gl': '這裡顯示不了 3D 畫面。請用別的瀏覽器打開這個檔案。', 'old': '這個瀏覽器無法執行遊戲。請用別的瀏覽器打開這個檔案。', 'cut': '檔案沒有下載完整，請重新下載。'},
}
WAIT_CSS = '#startBtn:disabled{opacity:.45;filter:grayscale(1);box-shadow:none;transform:none;cursor:default}.bpWait{margin:10px 2px 0;font-size:14px;font-weight:700;line-height:1.5;color:#7a5a40;overflow-wrap:anywhere}.bpWait.bad{color:#b5321c}\n'
WAIT_JS = """
/* 파일판: 게임이 준비될 때까지 시작 단추를 잠그고, 안 되면 까닭을 보여 준다 */
(function(){
  var p=document.getElementById('bpWait'), W=WORDS, why='wait', done=false, lang='';
  var tag=function(l){l=String(l||'').toLowerCase();return /^zh/.test(l)?(/hant|tw|hk|mo/.test(l)?'zh-Hant':'zh-Hans'):W[l.slice(0,2)]?l.slice(0,2):''};
  var list=navigator.languages&&navigator.languages.length?navigator.languages:[navigator.language];
  for(var i=0;i<list.length&&!lang;i++)lang=tag(list[i]);
  lang=lang||'ko';
  var show=function(k){if(done)return;why=k;p.textContent=W[lang][k];p.className='bpWait'+(k==='wait'?'':' bad')};
  show('wait');
  window.bpFail=show;
  window.bpReady=function(){done=true;p.textContent='';p.hidden=true};
  if(window.MutationObserver)new MutationObserver(function(){lang=tag(document.documentElement.lang)||lang;show(why)}).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
  addEventListener('error',function(e){if(e.message&&why==='wait')show('old')});
  addEventListener('unhandledrejection',function(){if(why==='wait')show('old')});
  document.addEventListener('DOMContentLoaded',function(){if(!window.bpRan&&why==='wait')show(document.getElementById('bp-end')?'old':'cut')});
})();
""".replace('WORDS', json.dumps(WAIT_WORDS, ensure_ascii=False))
# 폰의 뒤로 가기. 방문 기록을 쓰지 않으니 CloseWatcher 로 받아서 게임이 듣던 신호로 바꿔 준다. 손을 한 번 댄 뒤부터 듣고, 두 번 잇달아 누르면 창이 닫힌다
BACK_JS = """
(function(){
  if(!window.CloseWatcher||!window.matchMedia||!matchMedia('(pointer:coarse)').matches)return;
  var w=null, top=window; try{if(window.parent!==window&&window.parent.bpFile)top=window.parent}catch(e){}
  var esc=0; addEventListener('keydown',function(e){if(e.key==='Escape')esc=Date.now()},true); // 글자판의 Esc 도 같은 신호를 보낸다. 그것은 게임이 알아서 한다
  var arm=function(){
    if(w)return;
    try{w=new CloseWatcher();w.onclose=function(){w=null;if(window.bpShop)setTimeout(arm,0);if(Date.now()-esc<300)return;top.dispatchEvent(new top.PopStateEvent('popstate',{state:null}))}}catch(e){w=null}
  };
  addEventListener('pointerup',arm,true); if(window.bpShop)arm();
})();
"""
# 옛날 엔진에 없는 함수
OLD_JS = """(function(){
  var A=Array.prototype;
  if(!A.at)Object.defineProperty(A,'at',{configurable:true,writable:true,value:function(i){i=Math.trunc(i)||0;return this[i<0?i+this.length:i]}});
  if(!A.flat)Object.defineProperty(A,'flat',{configurable:true,writable:true,value:function(d){d=d===undefined?1:d;return d<1?this.slice():this.reduce(function(o,v){return o.concat(Array.isArray(v)?v.flat(d-1):[v])},[])}});
  if(!Element.prototype.replaceChildren)Element.prototype.replaceChildren=function(){while(this.lastChild)this.removeChild(this.lastChild);this.append.apply(this,arguments)};
  if(!window.globalThis)window.globalThis=window;
  if(!window.queueMicrotask)window.queueMicrotask=function(f){Promise.resolve().then(f)};
  if(!Object.fromEntries)Object.fromEntries=function(l){var o={};for(var p of l)o[p[0]]=p[1];return o};
})();"""


# 저장이 막힌 브라우저에서만 보이는 「기록 저장」
SAVE_HTML = '<button class="secondary bpSave" type="button" hidden data-i18n="saveCopy">기록 저장</button><p class="bpSaved" role="status" hidden></p>'
SAVE_JS = '''
/* 파일판: 저장이 막힌 브라우저에서는 기록을 담은 새 파일을 받게 한다 */
document.documentElement.classList.toggle('bpNoSave',!!window.BP_NOSAVE);
for(const b of document.querySelectorAll('.bpSave')){
  b.hidden=!window.BP_NOSAVE;
  b.addEventListener('click',()=>{
    let file=''; try{file=(window.bpSaveCopy||window.parent.bpSaveCopy)()}catch(e){console.warn('save',e)}
    if(!file)return;
    const p=b.nextElementSibling; gameText.bind(p,'savedCopy',{file}); p.hidden=false;
  });
}
'''


# 아이폰의 파일 미리보기나 안드로이드의 'HTML 뷰어'는 스크립트를 돌리지 않아서, 눌러도 반응 없는 시작 화면만 뜬다.
# 그런 데서 열렸을 때만 보이는 안내. 말을 가려 보여 줄 수 없으니 다섯 가지를 한꺼번에 적는다.
# noscript 를 안 보여 주는 미리보기도 있을 수 있어서 보통 글로 두고, 스크립트가 도는 곳에서 치운다. 기록을 저장한 새 파일에도 남도록 noscript 로 바꿔 놓는다.
OFF_CSS = '''<style>
html,body{height:auto!important;min-height:100%;overflow:auto!important;position:static!important;background:#fdf1dc!important}
body>*:not(.bpOff):not(noscript){display:none!important}
.bpOff{box-sizing:border-box;width:min(430px,calc(100% - 28px));margin:22px auto;padding:22px 22px 24px;background:#fffaf1;border:2px solid #f6dcb6;border-radius:22px;box-shadow:0 3px 0 #f0cf9f;color:#4a3326;font-family:system-ui,-apple-system,"PingFang SC","Noto Sans CJK SC","Apple SD Gothic Neo","Noto Sans CJK KR",sans-serif}
.bpOff svg{display:block;width:120px;height:96px;margin:0 auto 10px}
.bpOff p{margin:0;padding:12px 0;font-size:16px;line-height:1.6;font-weight:600;overflow-wrap:break-word;border-top:1px solid #f0dfc4}
.bpOff p:first-of-type{border-top:0;padding-top:4px;font-size:17px}
.bpOff p[lang=ko]{word-break:keep-all}
.bpOff a{display:block;margin:2px 0 16px;padding:14px;border-radius:14px;background:#ff7550;color:#fff;font-size:17px;font-weight:800;text-align:center;text-decoration:none;box-shadow:0 4px 0 #c94a2f}
</style>'''
OFF = [
    ('zh-Hans', '这里只是预览，游戏不会动。<br>微信：先点右上角「···」→「用其他应用打开」。<br>安卓：用浏览器打开这个文件。<br>iPhone · iPad：先装免费的 Documents，再用它打开。'),
    ('ko', '지금은 미리보기라 게임이 움직이지 않습니다.<br>안드로이드: 이 파일을 브라우저로 여세요.<br>아이폰 · 아이패드: 무료 앱 Documents를 깔고 그 앱으로 여세요.'),
    ('en', "This is only a preview, so the game won't run.<br>Android: open this file in a browser.<br>iPhone · iPad: get the free app Documents and open it there."),
    ('ja', 'これはプレビューなので、ゲームは動きません。<br>Android：このファイルをブラウザで開いてください。<br>iPhone・iPad：無料アプリの Documents を入れて、それで開いてください。'),
    ('zh-Hant', '這裡只是預覽，遊戲不會動。<br>Android：請用瀏覽器打開這個檔案。<br>iPhone · iPad：先安裝免費的 Documents，再用它打開。'),
]


def off(logo):
    say = [f'<p lang="{l}">{x}</p>' for l, x in OFF]
    return ('<div class="bpOff" id="bpOff">' + OFF_CSS + logo + say[0] + '<a href="https://apps.apple.com/app/id364901807">Documents (App Store)</a>'
            + ''.join(say[1:]) + "</div>\n<script>(function(){var d=document.getElementById('bpOff'),n;if(!d)return;n=document.createElement('noscript');n.textContent=d.outerHTML;d.parentNode.replaceChild(n,d)})()</script>\n")


# 오류 신고 창(arcade/rental/report.js)과 거기에 쓰는 말. 말은 words.json 것을 다른 게임과 같이 쓴다
HERE = os.path.dirname(os.path.abspath(__file__))
SAID = json.load(open(os.path.join(HERE, 'words.json'), encoding='utf-8'))
REPORT = open(os.path.join(HERE, '../../rental/report.js'), encoding='utf-8').read().strip()
AT = sys.argv[3] if len(sys.argv) > 3 else subprocess.run(['git', '-C', sys.argv[1], 'log', '-1', '--format=%cd', '--date=format-local:%Y-%m-%d %H:%M'], capture_output=True, text=True, env={**os.environ, 'TZ': 'Asia/Seoul'}).stdout.strip()
JS = JS.replace('REPORTWORDS', json.dumps({l: dict(report=w['report'], ask=w['ask'], info=w['info'], send=w['mail'], copy=w['copy'], copied=w['copied'], back=w['back'], help=w['help'], at=w['at']) for l, w in SAID.items()}, ensure_ascii=False)).replace('WHEN', AT)
JS = JS.replace('SHOP', 'https://github.com/aaffffffffff123-lang/arcade/releases/tag/rental')


def card():
    return ('<div class="dialog" id="contactDlg" role="dialog" aria-modal="true"><div class="card">'
            '<svg viewBox="0 0 48 48" aria-hidden="true"></svg><h2 data-i18n="arcade">혐규오락실</h2>'
            # 링크를 걸어 두지 않고 글자로만 둔다. 눌렀을 때만 새 창으로 연다
            '<a class="more" role="link" tabindex="0" data-go="shop" data-i18n="moreGames">다른 게임 받기</a>'
            f'<a role="link" tabindex="0" data-go="mail">{MAIL}</a>'
            f'<a role="link" tabindex="0" data-go="site">{SITE.split("//")[1].rstrip("/")}</a>'
            '<small class="far" data-i18n="farAway" hidden>중국 본토에서는 안 열립니다</small>'
            '<button class="secondary bug" type="button" data-i18n="reportBug">오류 신고</button>'
            '<button class="secondary" type="button" data-i18n="back">돌아가기</button><p class="bpAt"></p></div><div class="card bpForm" hidden></div></div>\n')


def common(p, key):
    t = p.t
    a = t.index('<script>/* 한국에는 게임을 제공하지 않습니다.')           # 나라를 가려 한국판을 켜던 코드. 파일에는 넣지 않는다
    z = t.index("})();</script>", a) + len("})();</script>")
    assert z - a < 700, z - a
    t = t[:a] + ('<script type="application/json" id="bp-record"></script>\n' if key == 'bp' else '') + '<script>window.bpErr=[];addEventListener("error",function(e){if(e.message&&bpErr.length<6)bpErr.push(e.message+" @"+e.lineno)});\n' + OLD_JS + KEEP + '</script>' + t[z:]
    a = t.find('<script>/* 시작에 필요한 파일을 하나라도 못 받으면')       # 따로 받는 파일이 없어 필요 없다
    if a >= 0:
        z = t.index("})();</script>", a) + len("})();</script>")
        assert z - a < 2500, z - a
        t = t[:a] + t[z:]
    # 링크를 보낼 때 뜨는 소개 칸. 여기에 사이트 주소가 들어 있어서, 받은 파일을 연 앱이 막힌 사이트를 찾아갈 수 있다
    t, k = re.subn(r'<meta (?:property|name)="(?:og|twitter):[^>]*>\n?', '', t); print(key, '소개 칸', k, '개 뺌')
    for n in ('favicon.png', 'apple-touch-icon.png'):
        t, k = re.subn(re.escape(n) + r'\?v=\d+', 'data:image/png;base64,' + raw(n), t)
        assert k == 1, (n, k)
    p.t = t
    i = p.t.index('</style>', p.t.index('#arcadeFace{'))
    p.t = p.t[:i] + CSS + p.t[i:]
    a = p.t.index('<a id="arcadeFace"'); z = p.t.index('</a>', a) + 4
    face = re.sub(r' (?:href|target)="[^"]*"', '', p.t[a:z]).replace('<a id="arcadeFace"', '<a id="arcadeFace" role="button" tabindex="0"')
    assert 'http' not in re.sub(r'xmlns="[^"]*"', '', face), face[:200]
    p.t = p.t[:a] + face + '\n' + card() + '<script>' + REPORT + '\n' + JS + BACK_JS + '</script>' + p.t[z:]

    t, k = re.subn(r"(clearDb = await new Promise\(\(resolve, reject\) => \{\n)(\s*)(const req = indexedDB\.open\()", r"\1\2if (window.BP_NOSAVE) return reject(); setTimeout(reject, 1500);\n\2\3", p.t); assert k == 1, k
    t, k = re.subn(r"(const record = await new Promise\(\(resolve, reject\) => \{\n)(\s*)", r"\1\2setTimeout(reject, 1500);\n\2", t); assert k == 1, k
    p.t = t

    # 낱말과 저장 단추
    p.sub('const gameText = createGameI18n({', ADD_WORDS + 'const gameText = createGameI18n({')
    p.sub('data-i18n="replay">지난 판 다시 하기<', 'data-i18n="replay">판 고르기<', 3)
    p.sub('<button class="primary" id="nextBtn" data-i18n="nextLevel">다음 레벨</button>', '<button class="primary" id="nextBtn" data-i18n="nextLevel">다음 레벨</button>\n  ' + SAVE_HTML)
    p.sub('<button class="secondary" id="replayBtn" hidden data-i18n="replay">판 고르기</button>', '<button class="secondary" id="replayBtn" hidden data-i18n="replay">판 고르기</button>\n  ' + SAVE_HTML)
    p.sub("function closeModals() {", "function closeModals() { for (const p of document.querySelectorAll('.bpSaved')) p.hidden = true;")
    # 저장이 막힌 브라우저에서는 매번 뜨던 '저장을 확인할 수 없습니다' 대신 단추가 그 일을 한다
    p.sub("if (!G.picture.saved) gameText.bind($('#clearSub'), 'saveUnconfirmed'", "for (const p of document.querySelectorAll('.bpSaved')) p.hidden = true;\n  if (!G.picture.saved && !window.BP_NOSAVE) gameText.bind($('#clearSub'), 'saveUnconfirmed'")

    # 판 고르기. 사이트에서 하던 기록은 파일로 넘어오지 않으므로 어디서 열든 1~100판 가운데서 고르게 한다.
    # reached 는 실제로 깨서 도달한 판, pick 은 마지막으로 골라 둔 판이다. 앞선 판을 골라 봐도 깬 기록은 바뀌지 않는다.
    p.sub('let pickFrom = null;', 'let reached = 1;\nconst PICKABLE = () => Math.max(100, G.frontier) + 1;\n'
          'function pickedLevel() { try { return parseInt(localStorage.getItem(\'' + key + '.pick\'), 10) || 0; } catch (e) { return 0; } }\n'
          'function pickLevel(L) {\n  G.frontier = Math.max(reached, L);\n'
          '  try { if (L > reached) localStorage.setItem(\'' + key + '.pick\', L); else localStorage.removeItem(\'' + key + '.pick\'); } catch (e) { }\n  playLevel(L);\n}\nlet pickFrom = null;')
    p.sub('if (G.frontier <= 1) return;', 'if (PICKABLE() <= 1) return;')
    p.sub("SND.unlock(); SND.ui(); playLevel(+b.dataset.level); });", "SND.unlock(); SND.ui(); pickLevel(+b.dataset.level); });")
    p.sub('function replayButtons() { const on = G.frontier > 1;', 'function replayButtons() { const on = PICKABLE() > 1;')


# ── 옛날 엔진이 읽을 수 있게 ─────────────────────
def lower(codes):
    r = subprocess.run(['node', os.path.join(os.path.dirname(os.path.abspath(__file__)), 'lower.cjs')], input=json.dumps(codes), capture_output=True, text=True)
    assert r.returncode == 0, r.stderr[:2000]
    return json.loads(r.stdout)


def lower_page(html):
    hits = [m for m in re.finditer(r'<script(?P<a>[^>]*)>(?P<c>.*?)</script>', html, flags=re.S)
            if 'type=' not in m['a'] and 'bp-three' not in m['a'] and re.search(r'\?\.|\?\?|\|\|=|&&=|catch ?\{|=>|class ', m['c']) and not m['c'].lstrip().startswith('window.__P')]
    out, at = [], 0
    for m, c in zip(hits, lower([m['c'].replace('<\\/script', '</script') if False else m['c'] for m in hits])):
        out += [html[at:m.start('c')], c]; at = m.end('c')
    html = ''.join(out) + html[at:]
    # inset 은 크롬 87 부터. 그 전 엔진에서는 화면을 덮는 것들이 제자리를 못 찾는다
    return re.sub(r'(?<![\w-])inset\s*:\s*(-?[\w.]+)(?=\s*[;}\'])', r'top:\1;right:\1;bottom:\1;left:\1', html)


# 빈 창에 유토피아의 글을 써 넣는 코드. 한꺼번에 쓰면 그동안 화면이 멈추므로 스크립트가 끝나는 자리마다 나눠 쓴다
FILL = r'''  function fill(frame){
    const text=JSON.parse(document.getElementById('bp-utopia').textContent);
    if(broken%2){frame.bpFull=true;frame.srcdoc=text;return;}
    let at=0;
    const next=()=>{
      if(film!==frame)return;
      try{
        const page=frame.contentDocument;
        if(!at){page.open();frame.bpWrote=true;}
        const cut=text.indexOf('<\/script>',at+60000),end=cut<0?text.length:cut+9;
        page.write(text.slice(at,end));at=end;
        if(at<text.length){setTimeout(next,0);return;}
        frame.bpFull=true;page.close();
      }catch(e){console.warn('utopia',e);dropped(frame);}
    };
    next();
  }
  // 유토피아 안의 「화면을 다시 불러오기」. 써 넣은 창은 스스로 다시 불러올 주소가 없으므로 새 창으로 바꿔 준다.
  // 없어지는 창이 부른 채로 새 창에 쓰면 글이 새 창으로 안 들어가므로, 한 박자 쉬고 이쪽에서 연다
  window.bpAgain=()=>{const old=film;film=null;arrived=false;broken=0;setTimeout(()=>{old?.remove();if(!film && inside && !closing)bring();},0);};
'''

# ── 유토피아 ─────────────────────────────────────
u = Page(rd('utopia.html'))
common(u, 'bp.utopia')
u.sub('const total=G.frontier-1,', 'const total=PICKABLE()-1,')
u.sub("grid.append(levels(1,total));const here=grid.querySelector('.here');",
      "grid.append(levels(1,total));const here=grid.querySelector('.here')||grid.querySelector('[data-level=\"'+Math.max(reached,pickedLevel())+'\"]');")
u.sub('if(!G.replay)G.frontier=Math.max(G.frontier,G.level+1);', 'if(!G.replay)G.frontier=Math.max(G.frontier,G.level+1);reached=Math.max(reached,G.frontier);')
u.sub('const L=H.frontier;G.frontier=L;', 'reached=H.frontier;const L=Math.max(reached,pickedLevel());G.frontier=L;')
u.ver("""    script.src = 'bin.js?v=0';
    script.onload = resolve; script.onerror = reject;
    document.head.appendChild(script);
""", """    script.textContent = window.parent.document.getElementById('bp-bin').textContent;
    document.head.appendChild(script); script.remove();
    typeof createBinStage === 'function' ? resolve() : reject(new Error('Incomplete bin.js'));
""")
u.sub("""fetch('joy-78-a4414d.mp3',{credentials:'same-origin'}).then(r=>{
        if(!r.ok)throw new Error('Music '+r.status);
        return r.arrayBuffer();
      })""", """Promise.resolve().then(()=>{
        const s=atob(window.parent.document.getElementById('bp-joy').textContent),b=new Uint8Array(s.length);
        for(let i=0;i<s.length;i++)b[i]=s.charCodeAt(i);
        return b.buffer;
      })""")
u.sub("const viaPaper=window.parent!==window && new URLSearchParams(location.search).get('via')==='corner';", "const viaPaper=window.parent!==window;")
u.sub("$('#reload').addEventListener('click', () => location.reload());", "$('#reload').addEventListener('click', () => window.parent.bpAgain());")
i = u.t.rindex('</body>')
u.t = lower_page(u.t[:i] + '<script>' + SAVE_JS + '</script>\n' + u.t[i:])

# ── 본편 ─────────────────────────────────────────
t = Page(rd('index.html'))
common(t, 'bp')
a = t.t.index('<svg class="big-logo"'); logo = t.t[a:t.t.index('</svg>', a) + 6]
m = re.search(r'<body[^>]*>', t.t); t.t = t.t[:m.end()] + '\n' + off(logo) + t.t[m.end():]
t.sub('<button class="primary" id="startBtn" data-i18n="start">시작하기</button>', '<button class="primary" id="startBtn" data-i18n="start" disabled>시작하기</button>\n  <p class="bpWait" id="bpWait" role="status"></p><script>' + WAIT_JS + '</script>')
t.sub("/* =========================================================\n   블록 퍼즐 — game script", "window.bpRan=true;\n/* =========================================================\n   블록 퍼즐 — game script")
t.sub("$('#startBtn').disabled = false;\n", "$('#startBtn').disabled = false; bpReady();\n")
t.sub("try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); } catch (e) { renderer = null; }",
      "for (const o of [{ antialias: true, powerPreference: 'high-performance' }, { antialias: false }, { antialias: false, precision: 'mediump', powerPreference: 'low-power' }]) {\n"
      "  try { renderer = new THREE.WebGLRenderer(Object.assign({ canvas }, o)); break; } catch (e) { renderer = null; }\n}")
t.sub("if (!renderer) { gameText.bind($('#hint'), 'no3d'); return; }", "if (!renderer) { gameText.bind($('#hint'), 'no3d'); bpFail('gl'); return; }")
i = t.t.index('</style>', t.t.index('#arcadeFace{')); t.t = t.t[:i] + WAIT_CSS + t.t[i:]
t.sub('for (let L = 1; L < G.frontier; L++) {', 'for (let L = 1; L < PICKABLE(); L++) {')
t.sub("const here = grid.querySelector('.here'); grid.scrollTop =",
      "const here = grid.querySelector('.here') || grid.querySelector('[data-level=\"' + Math.max(reached, pickedLevel()) + '\"]'); grid.scrollTop =")
t.sub('G.frontier = drop.checkpoint.frontier;', 'G.frontier = drop.checkpoint.frontier; reached = Math.max(reached, G.frontier);')
t.sub('  G.frontier = L; G.clock = Math.max(clearClock, loadClock(L));', '  reached = L; L = Math.max(L, pickedLevel()); G.frontier = L; G.clock = Math.max(clearClock, loadClock(L));')
t.ver('<script src="game-i18n.js?v=0"></script>', '<script>' + safe(rd('game-i18n.js')) + '</script>')
t.ver('<script src="messages.js?v=0"></script>', '<script>' + safe(rd('messages.js')) + '</script>')
# 유토피아 열기. 주소로 옮겨 가는 방식(srcdoc)은 앱 안의 브라우저가 막는 일이 있다(아이폰 앱은 about: 로 시작하는 주소를 막아 두곤 한다).
# 그러면 「유토피아로」만 떠 있다가 되돌아온다. 그래서 빈 창에 글을 바로 써 넣는다. 옮겨 가지 않으니 막힐 것이 없다.
# 그래도 안 열리면 다음 번에는 srcdoc 으로 해 보고, 그다음에는 다시 써 넣는다.
t.sub('    frame.src=destination;\n', '')
t.sub("    frame.addEventListener('load',()=>{\n      if(film!==frame)return;", "    frame.addEventListener('load',()=>{\n      if(film!==frame || !frame.bpFull)return; // 아직 글을 다 안 쓴 빈 창")
t.sub('    world.append(frame);\n', '    world.append(frame);\n    fill(frame);\n')
t.sub("if(page && page.URL!=='about:blank')", "if(page && (frame.bpWrote || page.URL!=='about:blank'))")
t.sub('  function discard(){film?.remove();film=null;arrived=missed=false;}\n', FILL + '  function discard(){film?.remove();film=null;arrived=missed=false;}\n')
t.ver("const destination='utopia.html?v=0&via=corner';\n", '')
i = t.t.rindex('<script>', 0, t.t.index('블록 퍼즐 — game script'))
t.t = (t.t[:i] + '<script>' + SAVE_JS + '</script>\n<script id="bp-bin">' + safe(rd('bin.js')) + '</script>\n'
       + '<script type="application/json" id="bp-utopia">' + json.dumps(u.t, ensure_ascii=False).replace('<', '\\u003c') + '</script>\n'
       + '<script type="text/plain" id="bp-joy">' + raw('joy-78-a4414d.mp3') + '</script>\n'
       + '<script>' + SNAP + '</script>\n<script id="bp-main">' + t.t[i + len('<script>'):])
i = t.t.rindex('</body>'); t.t = t.t[:i] + '<i id="bp-end" hidden></i>\n' + t.t[i:]  # 파일이 끝까지 왔는지 보는 표시

t.t = lower_page(t.t)
left = re.sub(r'data:[a-z/+-]+;base64,[A-Za-z0-9+/=]+', '', t.t + u.t)
print('파일 밖을 가리키는 것:', sorted(set(re.findall(r'(?:src|href|content|action|poster|data)=\\?["\'](?!#|data:)((?:https?:|mailto:|//)[^"\'\\]+)', left))))
print('한국판을 켜는 코드:', len(re.findall(r'HG_MILD\s*=[^=]', t.t + u.t)), '곳 | 나라·시간대를 보는 코드:', len(re.findall(r'Asia/Seoul|Asia\\/Seoul|resolvedOptions\(\)\.timeZone|region\.js"', t.t + u.t)), '곳')
open(O, 'w', encoding='utf-8').write(t.t)
print(O, round(len(t.t.encode()) / 1048576, 2), 'MB')
