// 자동 검사. 실제 릴리스, git, gh에는 쓰지 않는다.
// node regression.mjs ../.. --self             배포 전 모의 검사
// node regression.mjs ../.. /path/to/block-puzzle [--quick|--js|--chrome]
// --quick은 Python 변환기에서 문법 변환과 일부 자산을 대체한다.
// --js는 Python을 생략한다. --chrome은 실제 브라우저 검사도 한다.
function ok(value, message) { if (!value) throw Error(message); }
const eq = (a,b,msg) => ok(a === b, msg + ' (actual ' + String(a).slice(0,120) + ', expected ' + String(b).slice(0,120) + ')');
const times = (s,a) => s.split(a).length - 1;
const esc = s => s.replace(/[.*+?^$()|[\]\\]/g,'\\$&');
const err = fn => { try { fn(); } catch(e) {return String(e.message)} throw Error('unexpected success'); };
const home = 'index.html', other = 'utopia.html', id = 'block-puzzle';
const versions = ['bin.js','game-i18n.js','messages.js','utopia.html'];
function targets(py, pages) {
  const rows = [];
  // Read literal Python arguments only. Reject unfamiliar syntax instead of losing coverage.
  const calls = [...py.matchAll(/^\s*([put])\.(sub|ver)\((""".*?"""|'(?:\\.|[^'\\])*'|"(?:\\.|[^"\\])*")\s*,/gms)];
  eq(calls.length, (py.match(/^\s*[put]\.(?:sub|ver)\(/gm)||[]).length,'unparsed transform');
  ok(calls.length >= 30,'lost transforms');
  for (const [,owner,kind,raw] of calls) {
    let a = raw.startsWith('"""') ? raw.slice(3,-3) : raw.slice(1,-1).replace(/\\([nrt"'\\])/g,(_,x)=>({n:'\n',r:'\r',t:'\t'}[x] || x));
    // The replay label is renamed by the preceding sub() before this button is matched.
    const source = a.replace('>판 고르기<','>지난 판 다시 하기<');
    const n = a === 'data-i18n="replay">지난 판 다시 하기<' ? 3 : 1;
    for (const file of owner==='p'?[home,other]:[owner==='t'?home:other])
      rows.push({file,kind,a,source,n});
  }
  for(const file of [home,other]) for(const name of ['favicon.png','apple-touch-icon.png']){
    const a=name+'?v=0'; rows.push({file,kind:'icon',a,source:a,n:1});
  }
  for(const r of rows){
    const {file,kind,a,source,n}=r;
    const versioned=kind!=='sub';
    const pattern=esc(source).replace('\\?v=0','\\?v=[0-9]+');
    r.hits = s => versioned ? s.match(new RegExp(pattern,'g')) || [] : Array(times(s,source)).fill(source);
    const hits = r.hits(pages[file]);
    r.label=file+' / '+a.trim().slice(0,64);
    r.requireCount = text => eq(r.hits(text).length,n,r.label);
    r.requireCount(pages[file]);
    r.token=hits[0];
    if(versioned) eq(times(source,'?v=0'),1,r.label);
  }
  for(const name of versions) eq(rows.filter(r=>r.kind==='ver'&&r.a.includes(name+'?v=0')).length,1,name);
  return rows;
}
function inspectTargets(py,pages){
  const rows=targets(py,pages), cases=[];
  ok(py.includes('assert self.t.count(a) == n') && py.includes('assert n == 1') &&
     py.includes("replace(r'\\?v=0', r'\\?v=\\d+')") && py.includes('assert k == 1, (n, k)'), 'count/version guard changed');
  for (const r of rows) {
    const {file,kind,token,n,label}=r, s=pages[file];
    function variant(name, change, expected, run=false) {
      const changed=s.replace(token,()=>change);
      if(expected===n) r.requireCount(changed);
      else ok(err(()=>r.requireCount(changed)).includes('actual '+expected+','),label+' '+name);
      cases.push({file,token,change,name,expected,n,label,run});
    }
    const integration = kind!=='sub'||token.trim()==='frame.src=destination;'||n===3;
    variant('missing','',n-1,integration);
    variant('duplicate',token+'\n'+token,n+1,integration);
    if(kind!=='sub') {
      const ver=v=>token.replace(/\?v=\d+/,'?v='+v);
      for(const v of ['0','1','25','27','00041','12345678901234567890']) variant('v'+v,ver(v),1);
      for(const v of ['','abc','-1']) variant('invalid',ver(v),0,kind==='ver' && v==='abc');
      if(kind==='ver'){
        variant('two versions',ver('2')+'\n'+ver('87'),2,true);
        variant('bad suffix',ver('10beta'),0,true);
      }
      if(token.includes('via=corner')) variant('wrong via',token.replace('via=corner','via=other'),0,true);
    }
  }
  const trip=rows.find(r=>r.kind==='ver'&&r.a.includes('utopia.html?'));
  const old=trip.a.replace('?v=0','?v=25');
  const input27=pages[home].replace(trip.token,()=>old.replace('?v=25','?v=27'));
  eq(times(input27,old),0,'fixed v25 should miss v27');
  trip.requireCount(input27);
  return {rows,cases};
}
function checkEdits(read,compile) {
  const conf=JSON.parse(read('tools/rental/games.json'));
  const decl=read('tools/rental/pack.mjs').match(/^const read = r => .*$/m)?.[0];
  ok(decl && decl.includes('conf.edits'),'pack read() not found');
  let total=0;
  for (const [game,c] of Object.entries(conf)) for(const [file,a,b,n=1] of c.edits||[]){
    const edit = body=>compile(decl+'\nreturn read(file);',{conf:c,src:new Map([[file,file]]),file,fs:{readFileSync:()=>body}});
    eq(edit(Array(n).fill(a).join('\n')),Array(n).fill(b).join('\n'),game);
    for(const k of [n-1,n+1]) ok(err(()=>edit(Array(k).fill(a).join('\n'))).includes(k+'곳'),game+' wrong failure');
    total+=3;
  }
  ok(total>=6,'lost game edits');
  return total;
}

// Run production control flow. Supply only a memory filesystem and fake commands.
// No child process, host filesystem, token or network is passed to the builder.
const join=(...parts)=>{
  const stack=[];
  for(const x of parts.join('/').split('/')) if(x==='..') stack.pop(); else if(x && x!=='.') stack.push(x);
  return '/'+stack.join('/');
};
const pathMock={join,resolve:join,basename:s=>s.split('/').pop(),dirname:s=>s.slice(0,s.lastIndexOf('/'))};
const bodyOf = src => {
  const body=src.replace(/^import .*;[ \t]*$/gm,'').replaceAll('import.meta.url',"'file:///app/tools/rental/entry.mjs'");
  ok(!/\b(?:import|require|fetch)\s*\(/.test(body),'unexpected external dependency');
  return 'return (async()=>{\n'+body+'\n})()';
};
async function release(read,compile,mode,buildSource=read('tools/rental/build.mjs')) {
  const oldText='ORIGINAL HTML'.padEnd(1048576,'x'), oldDate='2026-12-20 04:55', stamp='2026-12-26 04:55';
  const old={commit:'111111111111',at:oldDate,bytes:1048576,tool:'old',content:'old',made:'before'};
  const manifest={[id]:old,'rental-shop':{tool:'fixed'},other:{commit:'kept'}};

  const conflict=['foreign','unrecoverable'].includes(mode);
  const asset=id+'.html', remote=new Map([[asset,oldText],['packs.json',JSON.stringify(manifest)]]);
  const shelf="window.RENTAL_PACKS = [\n  { id: 'block-puzzle', mb: 1.0, at: '"+oldDate+"' }\n];\n";
  const files=new Map([['/app/rental/packs.js',shelf],['/app/rental/updates.js','window.RENTAL_UPDATES={};'],
    ['/app/messages.js','const arcadeMessages={ko:{}};'],['/app/tools/rental/games.json','{}'],
    ['/app/index.html',"{id: 'block-puzzle', url: 'https://aaffffffffff123-lang.github.io/block-puzzle/', chip: '#112233'}"]]);
  const proc={argv:['node','build.mjs',id],env:{},exitCode:0};
  let builds=0,checks=0,serial=0,restores=0;
  const restoreFailure=mode==='unrecoverable';
  const backupError=mode==='bad-backup';
  const uploads=[], violations=[], events=[], messages=[];
  const fs={rmSync(f){for(const k of files.keys()) if(k===f||k.startsWith(f+'/'))files.delete(k);},
    mkdirSync(){}, mkdtempSync:f=>f+(++serial), readdirSync(){return [];},
    readFileSync(f,encoding){
      const bytes=files.get(f)??'fixture';
      if(encoding)return bytes;
      return {value:bytes,equals:other=>other.value===bytes,toString:()=>bytes};
    },
    writeFileSync:(f,b)=>files.set(f,b),statSync:f=>({size:files.get(f).length})};
  const check=async(f,opt)=>{
    checks++;
    if(!opt.block || files.get(f)!=='candidate-'+builds) violations.push('unchecked candidate');
    events.push('check');
    if(mode==='crash')throw Error('browser crash');
    return mode==='bad' || (mode==='slow'&&checks===1) ? ['bad browser result']:[];
  };
  async function command(cmd,a){
    const last=a.at(-1);
    if(cmd==='git'){
      if(a[0]==='ls-remote')return '477464c0fa1a';
      if(a[0]==='clone'){files.set(last+'/index.html','new source');return '';}
      if(a[2]==='ls-files')return 'index.html\0';
      if(a[2]==='log')return stamp;
      if(mode==='ok'||mode==='slow'||mode==='retry'||mode==='lost-reply') {
        if(a[1]==='/app' && ['add','commit','pull','push'].includes(a[6]))return '';
      }
    }
    if(cmd==='python3' && a[0].endsWith('/block-puzzle.py')){
      builds++; events.push('build');
      fs.writeFileSync(a[2],'candidate-'+builds); // even a partial output must not leak
      if(['missing','duplicate'].includes(mode) || (mode==='retry' && builds===1))
        throw Error('AssertionError: ('+(mode==='duplicate'?2:0)+', destination)');
      return {stdout:'ok'};
    }
    if(cmd==='gh' && a[0]==='release'){
      if(a[1]==='view' && last==='assets'){
        return JSON.stringify({assets:[...remote].map(([name,b])=>({name,size:b.length,id:name,updatedAt:'then'}))});
      }
      if(a[1]==='download'){
        const name=a[a.indexOf('-p')+1];
        if(!remote.has(name))throw Error('not present');
        files.set(last,backupError && name===asset?'short':remote.get(name));return '';
      }
      if(a[1]==='view'||a[1]==='edit')return '';
      if(a[1]==='upload'){
        const name=pathMock.basename(last);
        if(!a.includes('--clobber')){
          if(remote.has(name))throw Error('exists');
          if(name===asset && files.get(last)===oldText){
            restores++;
            if(restoreFailure)throw Error('continued outage');
            if(mode==='flaky' && restores%2===1)throw Error('restore interrupted');
            remote.set(name,files.get(last));return '';
          }
          violations.push('unexpected non-replacement '+name);
        }
        uploads.push(name);events.push(name);
        if(mode==='foreign' && name===asset){remote.set(name,'different owner');throw Error('conflict');}
        if(mode==='lost-reply' && name===asset){remote.set(name,files.get(last));throw Error('reply lost');}
        if(['loss','flaky','unrecoverable'].includes(mode) && name===asset) {
          ok(a.includes('--clobber'),'expected replace command');
          remote.delete(name);
          throw Error('failure after removal');
        }
        if(mode==='upload-error' && name===asset) throw Error('transport rejected before write');
        remote.set(name,files.get(last));return '';
      }
    }
    if(cmd==='gh' && a[0]==='api' && a[1].endsWith('/releases/tags/rental'))return JSON.stringify({assets:[]});
    if(cmd==='gh' && a[0]==='api' && ['ok','slow','retry','lost-reply'].includes(mode))return '';
    violations.push(cmd+' '+a.join(' ')); throw Error(violations.at(-1));
  }
  async function execFile(cmd,args){const v=await command(cmd,args);return typeof v==='string'?{stdout:v}:v;}
  const digest={update(){return this;},digest(){return 'fixed';}};
  await compile(bodyOf(buildSource),{fs,os:{tmpdir:()=>'/tmp'},path:pathMock,crypto:{createHash:()=>digest},
    process:proc,console:{log:(...a)=>messages.push(a.join(' '))},fileURLToPath:()=>'/app/tools/rental/build.mjs',
    execFile,promisify:f=>f,check,setTimeout:cb=>cb(),art:()=>{throw Error('unexpected art')}});
  eq(violations.length,0,mode+' '+violations.join(','));
  const final=JSON.parse(remote.get('packs.json')), item=final[id];
  const success=['ok','slow','retry','lost-reply'].includes(mode);
  eq(proc.exitCode,success?0:1,mode+' exit '+messages.at(-1));
  eq(builds,mode==='ok'||mode==='slow'||mode==='lost-reply'||conflict?1:2,mode+' builds');
  eq(checks,({bad:4,crash:2,loss:2,'lost-reply':1,foreign:1,unrecoverable:1,'bad-backup':2,flaky:2,slow:2,ok:1,retry:1,'upload-error':2})[mode]||0,mode+' checks');
  eq(final.other.commit,'kept','unrelated game');
  eq(final['rental-shop'].tool,'fixed','unrelated shop');
  if(success){
    eq(uploads.join(','),asset+',packs.json','success uploads');
    eq(events.at(-3),'check','check before publication');
    eq(remote.get(asset),'candidate-'+builds,'new bytes');
    eq(item.at,stamp,'new stamp');eq(item.commit,'477464c0fa1a','new revision');
    ok(!item.failed,'stale failure');
  }else{
    eq(uploads.join(','),conflict?asset+',packs.json':['loss','flaky','upload-error'].includes(mode)?asset+','+asset+',packs.json':'packs.json',mode+' uploads');

    if(mode==='foreign')eq(remote.get(asset),'different owner','must not clobber third-party change');
    else if(restoreFailure)ok(!remote.has(asset)&&restores>0,'persistent outage not injected');
    else eq(remote.get(asset),oldText,mode+' old bytes');
    if(['loss','flaky'].includes(mode))eq(restores,mode==='loss'?2:4,'restore count');
    if(conflict)ok([...files.entries()].some(([k,b])=>k.includes('/safe-')&&b===oldText),'missing recovery copy');
    eq(files.get('/app/rental/packs.js'),shelf,mode+' shelf');
    for(const [k,v] of Object.entries(old))eq(item[k],v,mode+' '+k);
    eq(item.failed?.commit,'477464c0fa1a',mode+' failure revision');
    const reason={foreign:'복구 확인 실패',unrecoverable:'복구 확인 실패',flaky:'기존 파일 확인','bad-backup':'백업 크기 불일치',loss:'failure after removal',missing:'(0,',duplicate:'(2,',bad:'bad browser',crash:'browser crash','upload-error':'transport rejected'}[mode];
    ok(item.failed.why.includes(reason),mode+' wrong failure');
  }
  return [mode,builds,checks,uploads.join(','),remote.get(asset)===oldText];
}

// shop.mjs: real swaps, policy and HTML. Only the assets, fonts and compilation are doubles.
async function checkShop(read,compile,baseline){
  const src=read('tools/rental/shop.mjs'), region=read('region.js'), html=read('rental/index.html');
  const scripts=['../game-i18n.js','../messages.js','packs.js','updates.js','report.js'];
  const boot=/<script>\/\* 한국에서 열 게임과[\s\S]*?<\/script>/g;
  const selectors=[boot,...scripts.map(s=>new RegExp('<script src="'+esc(s)+'(?:\\?v=[^"]+)?"></script>','g'))];
  function preflight(s){
    selectors.forEach((re,i)=>eq((s.match(re)||[]).length,1,'shop '+(i?scripts[i-1]:'region')));
  }
  const vars=['BLOCK','SHUT_FILES','OPEN'].map(k=>{
    const found=region.match(new RegExp('^ *var '+k+' = [^;]*;','gm'))||[];
    eq(found.length,1,'region '+k);return found[0];
  });
  const fn=region.match(/function closedPacks\([\s\S]*?\n {2}\}/g)||[];
  eq(fn.length,1,'closedPacks');
  const css=compile([...vars,fn[0],'return closedPacks(BLOCK || SHUT_FILES);'].join('\n'),{});
  ok(src.includes('return closedPacks(BLOCK || SHUT_FILES)'),'policy changed');
  async function render(input){
    const data={
      '/app/rental/index.html':input,'/app/region.js':region,
      '/app/rental/packs.js':read('rental/packs.js'),
      '/app/messages.js':'const arcadeMessages={ko:{},en:{},"zh-Hans":{}};',
      '/app/game-i18n.js':'/*i18n-test*/','/app/rental/report.js':'/*report-test*/','/app/rental/updates.js':'/*updates-test*/',
      'shell.html':read('tools/rental/shell.html')};
    let output;
    const fs={readFileSync(f,encoding){
      const k=String(f);
      if(k.startsWith('/games/'))return 'game fixture';
      if(!encoding && k.endsWith('.webp'))return 'QUJD';
      ok(Object.hasOwn(data,k),'unknown input '+k);return data[k];
    },writeFileSync(f,s){eq(f,'result','unexpected write');output=s;}};
    await compile(bodyOf(src),{fs,path:pathMock,process:{argv:['node','shop','/app','/games','result']},
      URL:class{constructor(k){this.k=k;}toString(){return this.k;}},
      zlib:{deflateRawSync:()=> 'UVQ=',crc32:()=> 1315852938},esbuild:{build:async()=>({outputFiles:[{text:'/* opener */'}]}),transform:async code=>({code})},embed:async()=>({css:''}),console:{log(){}},Buffer:{byteLength:s=>s.length}});
    ok(output,'shop not written');return output;
  }
  preflight(html);
  const original=await render(html);
  if(baseline)baseline(original);
  eq(times(original,'http-equiv="Content-Security-Policy"'),1,'CSP');
  eq(times(original,"classList.add('hg-kr')"),css?1:0,'region gate');
  if(css)eq(times(original,css),1,'closedPacks rules');
  for(const key of ['/*i18n-test*/','/*updates-test*/','/*report-test*/','const arcadeMessages=','window.RENTAL_PACKS ='])
    eq(times(original,key),1,key);
  ok(!/<script src=/.test(original),'external script remains');
  const noCheck=[];
  for(const [i,re] of selectors.entries()){
    const token=html.match(re)[0];
    if(i){
      const fresh=token.replace(/(?:\?v=[^"]+)?"><\/script>/,'?v=987654321"></script>');
      eq(await render(html.replace(token,()=>fresh)),original,'shop version '+i);
    }
    for(const [n,v] of [[0,''],[2,token+'\n'+token]]){
      const bad=html.replace(token,()=>v);
      ok(err(()=>preflight(bad)).includes('actual '+n+','),'preflight failed');
      let result;
      try{result=await render(bad);}catch(e){if(!String(e).includes('곳:')&&!String(e).includes('진열장의 스크립트'))throw e;}
      if(result) noCheck.push((i?scripts[i-1]:'region')+'='+n);
    }
  }
  for(const token of ['<html lang="ko">','data-i18n="rental.send">','src="../assets/face.webp"',"'../assets/face-christmas.webp'",'url(packs/shelf.webp)','<body>\n','</style>\n</head>']){
    eq(times(html,token),1,token);
    for(const n of [0,2]){
      let why='';
      try{await render(html.replace(token,()=>token.repeat(n)));}catch(e){why=e.message;}
      ok(why.startsWith(n+'곳:'),'shop swap '+token+' '+n);
    }
  }
  return noCheck;
}

// Execute the actual check.mjs against browser doubles, separately from --chrome.
async function testChecker(read,compile){
  const src=read('tools/rental/check.mjs').replaceAll('export async function','async function');
  for(const issue of ['normal','request','blank','disabled','crash','pageerror']){
    let closed=0,opened=0,writes=0;
    const seen=[];
    const chromium={async launch(){
      opened++;
      const listeners={};
      let sealed=false;
      const page={
        frames:()=>[page],url:()=> 'file:///mock.html',mainFrame:()=>page,
        async addInitScript(){},async waitForFunction(){},
        on:(key,handler)=>listeners[key]=handler,
        async goto(url){
          sealed=url.startsWith('data:');
          seen.push(['file','sealed','barred','boxed'][opened-1]);
          if(issue==='request')listeners.request({url:()=> 'https://example.invalid/test'});
          if(issue==='pageerror')listeners.pageerror(Error('test script error'));
          if(issue==='crash')listeners.crash();
        },
        async waitForTimeout(){},
        async evaluate(fn,arg){
          if(fn.toString().includes('titleReplayBtn')||fn.toString().includes('paperAsk'))return;
          const document={open(){},write(s){eq(s,'MOCK HTML','sealed input');writes++;},close(){},
            querySelector:key=>key==='#startBtn'?{disabled:issue==='disabled'}:null};
          return compile('return ('+fn.toString()+')(arg);',{arg,document,window:{frames:[]}});
        },
        async screenshot(){return {length:issue==='blank'?100:12000};}
      };
      return {newContext:async()=>({newPage:async()=>page}),close:async()=>{closed++;}};
    }};
    const bad=await compile(bodyOf(src+'\nreturn await check("/mock.html",{block:true});'),
      {process:{env:{},argv:[]},path:pathMock,os:{tmpdir:()=>'/tmp'},fs:{readFileSync:()=> 'MOCK HTML',writeFileSync(){},rmSync(){}},chromium});
    eq(opened,4,issue);eq(closed,4,issue);eq(writes,1,issue);eq(seen.join(','),'file,sealed,barred,boxed',issue);
    eq(bad.length,issue==='normal'?0:4,issue+' results '+bad);
    if(issue!=='normal'){
      const why={request:'바깥 요청',blank:'빈 화면',disabled:'게임이 안 떴음',crash:'화면이 죽음',pageerror:'test script error'}[issue];
      for(const way of seen)ok(bad.some(s=>s.startsWith(way+' ')&&s.includes(why)),issue+' '+way);
    }
  }
}
async function testOtherFiles(read,compile){
  const s=read('tools/rental/build.mjs');
  const start=s.indexOf('async function send(file)');
  const end=s.indexOf('async function one(',start);
  ok(start>=0 && end>start,'candidate send boundaries');
  for(const name of ['rental-shop.html','packs.json'])for(const mode of ['dry','missing-backup','loss']){
    const bytes=new Map([['/out/'+name,'NEW']]);
    let remote='OLD',calls=0,uploads=0;
    const fs={mkdtempSync:()=>'/backup',statSync:f=>({size:bytes.get(f).length}),
      readFileSync:f=>({data:bytes.get(f),equals:b=>b.data===bytes.get(f)})};
    async function run(tool,a){
      calls++;eq(tool,'gh','unexpected command');
      if(a[1]==='view')return JSON.stringify({assets:remote?[{name,size:3,id:'test'}]:[]});
      if(a[1]==='download'){
        if(mode==='missing-backup')throw Error('no backup');
        ok(remote,'no remote bytes');bytes.set(a.at(-1),remote);return '';
      }
      eq(a[1],'upload','unexpected release action');uploads++;
      eq(pathMock.basename(a.at(-1)),name,'asset rename');
      if(a.includes('--clobber')){remote=null;throw Error('deleted then interrupted');}
      ok(!remote,'unsafe restore');remote=bytes.get(a.at(-1));return '';
    }
    let why='';
    try{
      await compile(s.slice(start,end)+'\nreturn send(file);',{file:'/out/'+name,dry:mode==='dry',
        ensure:async()=>{},TAG:'rental',REPO:'mock',path:pathMock,OUT:'/out',fs,run,manifestLoaded:true,setTimeout:f=>f()});
    }catch(e){why=e.message;}
    eq(remote,'OLD',name+' '+mode);eq(uploads,mode==='loss'?2:0,name+' uploads');
    if(mode==='dry'){eq(calls,0,'dry mode');eq(why,'','dry mode error');}
    else ok(why.includes(mode==='loss'?'기존 파일 확인':'no backup'),name+' '+mode+' '+why);
  }
}

async function mainChecks(read,pages,compile,log){
  await testChecker(read,compile);
  log('check.mjs: 24 browser-double checks (not real Chrome)');
  const py=read('tools/rental/block-puzzle.py');
  const {rows,cases}=pages?inspectTargets(py,pages):{rows:[],cases:[]};
  if(pages)log('BP input checks: '+rows.length+' targets, '+cases.length+' variants');
  log('pack.mjs edits: '+checkEdits(read,compile));
  const gaps=await checkShop(read,compile);
  eq(gaps.length,0,'silent shop writes');
  log('shop.mjs: 5 version changes, 14 swap failures, 12 preflight failures verified');

  for(const mode of ['missing','duplicate','bad','crash','upload-error','ok','slow','retry']){
    const [,builds,checks,uploaded,kept]=await release(read,compile,mode);
    log(mode+' attempts='+builds+' checks='+checks+' mock uploads='+uploaded+' old retained='+kept);
  }
  // Fault injection, not a statement about the current GitHub service.
  const loss=await release(read,compile,'loss');
  ok(loss[4],'missing restore');
  log('removal and upload failure: original bytes restored='+loss[4]);

  {
    await testOtherFiles(read,compile);
    log('6 additional checks for rental-shop.html and packs.json passed');
    for(const mode of ['bad-backup','flaky','lost-reply','foreign','unrecoverable']){
      const m=await release(read,compile,mode);
      log('fault '+mode+' expected behavior confirmed, original bytes='+m[4]);
    }
  }
  // Negative control. The suite must catch an attempted overwrite before validation.
  const build=read('tools/rental/build.mjs'), point='let bad = await check(out, { block });';
  eq(times(build,point),1,'build check call');
  let detected=false;
  try{await release(read,compile,'bad',build.replace(point,'await send(out); '+point));}
  catch(e){detected=e.message.includes('bad uploads');}
  ok(detected,'failed to detect unsafe upload');
  log('Premature replacement detected');
  return cases;
}

// Node only. --quick stubs the JS lowering process but still runs the actual Python converter.
const python = String.raw`import sys, json, os, tempfile, subprocess, shutil
from pathlib import Path
from html.parser import HTMLParser
class Scripts(HTMLParser):
    def __init__(self):
        super().__init__()
        self.ids=[]
    def handle_starttag(self,tag,attrs):
        if tag=='script':
            self.ids.append(dict(attrs).get('id'))
assert __debug__, 'Python assertions disabled'
root, src = map(Path, sys.argv[1:3])
quick = sys.argv[3] == 'quick'
cases = json.load(sys.stdin)
tools = root / 'tools/rental'
stamp = '2026-12-26 04:55'
shim = """
import sys, subprocess, runpy
def lower(args, **kwargs):
    assert args[0]=='node' and args[1].endswith('lower.cjs'), args
    return subprocess.CompletedProcess(args,0,stdout=kwargs['input'],stderr='')
subprocess.run = lower
sys.argv = sys.argv[1:]
runpy.run_path(sys.argv[0],run_name='__main__')
"""
with tempfile.TemporaryDirectory(prefix='rental-qa-') as temp:
    work = Path(temp)
    out = work / 'previous.html'
    game = work / 'game'
    game.mkdir()
    for f in ['favicon.png','apple-touch-icon.png','game-i18n.js','messages.js','bin.js','joy-78-a4414d.mp3']:
        if quick and f.endswith(('.png','.mp3')):
            (game/f).write_bytes(b'QA-only')
        else:
            shutil.copyfile(src/f,game/f)
    pages = {f:(src/f).read_text(encoding='utf8') for f in ['index.html','utopia.html']}
    def convert(inputs,case=None):
        for f,s in inputs.items():
            (game/f).write_text(s,encoding='utf8')
        original = b'OLD\x00HTML\xff\x01'
        out.write_bytes(original)
        args = [sys.executable,'-I','-B']
        if quick: args.extend(['-c',shim])
        args.extend([str(tools/'block-puzzle.py'),str(game),str(out),stamp])
        p = subprocess.run(args,cwd=work,stdout=subprocess.PIPE,stderr=subprocess.PIPE,timeout=120)
        msg = p.stderr.decode('utf8','replace')
        if case is not None:
            label = case['label']+' '+case['name']
            assert p.returncode != 0, 'unexpected success: '+label
            assert out.is_file() and out.read_bytes()==original, 'previous output changed: '+label
            last=msg.strip().splitlines()[-1] if msg.strip() else ''
            k=str(case['expected'])
            assert 'AssertionError:' in last and ('('+k+',' in last or ', '+k+')' in last), (label,last)
            return
        assert p.returncode==0,msg[-1800:]
        result=out.read_text(encoding='utf8')
        tags=Scripts()
        tags.feed(result)
        tags.close()
        for name in ('bp-bin','bp-utopia','bp-joy','bp-main'):
            assert tags.ids.count(name)==1, name
        for marker in ('src="messages.js?', 'src="game-i18n.js?', 'utopia.html?v=', "script.src = 'bin.js?v="):
            assert marker not in result,marker
        assert 'srcdoc' in result and 'bpReady' in result
        return result
    baseline = convert(pages)
    if sys.argv[3]=='chrome':
        chrome_test="""
import {pathToFileURL} from 'node:url';
const {check}=await import(pathToFileURL(process.argv[2]).href);
const issues=await check(process.argv[3],{block:true});
if(issues.length)throw Error(issues.join(' / '));
"""
        chrome_env=dict(os.environ,HOME=str(work),XDG_CACHE_HOME=str(work/'cache'),XDG_CONFIG_HOME=str(work/'config'))
        subprocess.run(['node','--input-type=module','-e',chrome_test,'rental-test',str(tools/'check.mjs'),str(out)],
                       check=True,cwd=work,timeout=480,env=chrome_env)
        print('check.mjs: file, sealed, barred, boxed passed')
    for name in ('v25','v27','v12345678901234567890'):
        changed=pages.copy()
        for case in cases:
            if case['name']==name:
                f=case['file']
                assert changed[f].count(case['token'])==1,case['label']
                changed[f]=changed[f].replace(case['token'],case['change'],1)
        assert convert(changed)==baseline,'output changed with '+name
    total=0
    for case in cases:
        if not case['run']: continue
        changed=pages.copy()
        f=case['file']
        assert changed[f].count(case['token'])==case['n'],case['label']
        changed[f]=changed[f].replace(case['token'],case['change'],1)
        convert(changed,case)
        total+=1
    assert total>=35,total
    print('Python converter: 4 equivalent builds,',total,'failed inputs preserved previous bytes. quick =',quick)
`;

async function cli(){
  const fs=await import('node:fs'), path=await import('node:path'), vm=await import('node:vm');
  const {spawnSync}=await import('node:child_process');
  const [arcade,bp,...opts]=process.argv.slice(2);
  const self=bp==='--self';
  ok(arcade && bp && opts.every(x=>['--quick','--js','--chrome'].includes(x)) && opts.length<=1 && (!self || !opts.length),
      'node regression.mjs /path/to/arcade (--self | /path/to/block-puzzle [--quick|--js|--chrome])');
  const loadFile=(dir,f)=>fs.readFileSync(path.join(dir,f),'utf8').replace(/\r\n/g,'\n');
  const read=f=>loadFile(arcade,f), pages=self?null:{[home]:loadFile(bp,home),[other]:loadFile(bp,other)};
  const compile=(s,scope)=>vm.runInNewContext('(function(){\n'+s+'\n})()',scope,{timeout:10000});
  const cases=await mainChecks(read,pages,compile,console.log);
  if(self)return;
  if(opts.includes('--js'))console.log('SKIP Python converter (--js)');
  else{
    const env={PATH:process.env.PATH,LANG:'C.UTF-8'};
    for(const key of ['SystemRoot','TEMP','TMP','TMPDIR','CHROME','HOME']) if(process.env[key])env[key]=process.env[key];
    const p=spawnSync('python3',['-I','-B','-c',python,path.resolve(arcade),path.resolve(bp),opts.includes('--quick')?'quick':opts.includes('--chrome')?'chrome':'full'],
      {input:JSON.stringify(cases),encoding:'utf8',env,maxBuffer:1<<22,timeout:900000});
    if(p.error)throw p.error;
    ok(p.status===0,p.stderr||'Python failed '+p.status);
    console.log(p.stdout.trim());
  }
  console.log('Checks complete.');
}
cli().catch(e=>{console.error(e.stack||String(e));process.exitCode=1;});
