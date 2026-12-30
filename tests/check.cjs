// Offline, injected tests only. No hooks of any kind ship in the game.
'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {chromium}=require('playwright');
const source=fs.readFileSync(process.env.GAME||path.resolve(__dirname,'../index.html'),'utf8');
const mode=process.argv[2]||'grid';
function probe(){
 const engine={buildLevel,refresh,showThemeTitle,fadeIn,applyHeroView,resetView,nightCheckpoint};
 let count=0,runs=0;
 const must=(v,t)=>{if(!v)throw Error(S.seed+' / '+S.depth+' / '+t)};
 const set=(real,check=true)=>{
    buildLevel=real?engine.buildLevel:()=>{};refresh=real?engine.refresh:()=>{};
    showThemeTitle=real?engine.showThemeTitle:()=>{};fadeIn=real?engine.fadeIn:()=>{};
    resetView=real?engine.resetView:()=>{};applyHeroView=real?engine.applyHeroView:()=>{};
    nightCheckpoint=check?engine.nightCheckpoint:()=>{};
 };
 const start=(seed,real,check=true)=>{
    set(real,check);ram.clear();META=defaultMeta();META.hero='novice';randomSeed=()=>seed;
    setMode('play');startRun();must(nightEnabled(),'no road');
 };
 const where=()=>({depth:S.depth,x:S.P.x,z:S.P.z,to:S.road.entry,returns:S.road.up,shaft:S.road.shaft});
 const getPath=()=>nightPath({x:T(S.P.x),y:T(S.P.z)},S.road.up?S.road.entry:stairs,!S.road.up);
 const tp=(p)=>{S.P.x=p.x;S.P.z=p.y??p.z;S.P.tile=-1;computeFOV();bfsFrom(T(S.P.x),T(S.P.z),dist)};
 const drop=(d)=>{const a=monsters.find(m=>d===10?m.boss:m.boundToExit);must(a,'master');a.hp=0;killMonster(a,'Test');S.picks=0;return a.id;};
 const saved=()=>{
   const before=JSON.stringify(where()),r=readRun(),d=S.depth;
   must(r?.v===2,'missing snapshot');
   const count=monsters.length,list=items.length,fl=S.road.up,steps=d===10&&!fl?0:getPath().length;
   enterHub(true);must(continueRun(),'continue failed');setMode('play');
   must(before===JSON.stringify(where()),'wrong restore '+before+JSON.stringify(where()));
   must(count===monsters.length&&list===items.length,'changed monster or item list');
   if(d!==10||fl)must(getPath().length===steps,'changed path');
 };
 const descend=(i,counts)=>{
    const path=getPath();must(path.length>0,'stairs disconnected');
    const master=monsters.find(m=>m.mini);
    if([2,5,8].includes(i)){
       must(nightBlocked()&&master,'no gate');const j=bfsFrom(T(S.P.x),T(S.P.z),new Int32Array(W*H))[nightIndex(master)];
       must(j<9999,'master unreachable');counts.distances.push(+hyp(master.x-stairs.x,master.z-stairs.y).toFixed(2));
    }else must(!nightBlocked(),'spurious blockade');
    tp(nightPos(path.at(-1)));
    if([2,5,8].includes(i)){
      S.P.keys+=1;S.P.lockpicks+=1;const k=S.P.keys,l=S.P.lockpicks;
      must(interactTarget()?.kind==='bound','gate hidden '+interactTarget()?.kind);
      interact();must(S.depth===i&&k===S.P.keys&&l===S.P.lockpicks,'gate bypass');
      counts.ids.push(drop(i)); must(!nightBlocked(),'gate stuck');counts.gates++;
    }
    must(interactTarget()?.kind==='stairs','stairs hidden '+interactTarget()?.kind);
    interact();must(S.depth===i+1,'no descent');
 };
 const grid=(seed,shaft,check,real=false)=>{
   const counts={seed,shaft,ids:[],gates:0,falls:0,cuts:0,changed:0,distances:[],size:0,order:[],path:0,original:0,echoes:0};
   start(seed,real,check);
   if(check){S.P.gold+=10;saved();must(S.P.gold===0,'extra gold after continue');}
   const removed={};
   for(let i=1;i<=9;i++){
     if(check&&i>1)saved();
     if(i===2){counts.dan=!!S.nightDaniel?.spot;}
     if(i===1)counts.yard=!!S.nightYard;
     const it=items.pop();if(it)removed[i]=[it.kind,it.x,it.z];
     const old=monsters.find(o=>!o.boss&&!o.mini&&!o.jailer);if(old){counts.ids.push(old.id);monsters.splice(monsters.indexOf(old),1);}
     counts.original+=getPath().length;
     descend(i,counts);
   }
   if(check){saved();counts.size=store.get(RUN_KEY,'').length;}
   const b=monsters.find(m=>m.boss);must(b,'boss not present');tp(b);updateArena(.03);drop(10);
   const item=items.find(i=>i.kind==='amulet');must(item,'amulet missing');tp(item);
   must(!S.over&&interactTarget()?.kind==='decision','no choice');
   must(nightBeginReturn(),'no ascent');
   for(let i=0;i<11;i++){
     if(check)saved();
     counts.order.push(S.road.shaft?'shaft':S.depth);
     const path=getPath();must(path.length,'return disconnected');
     counts.path+=path.length;
     counts.falls+=S.road.falls.length;counts.cuts+=S.road.cuts.length;
     counts.changed+=Number(!!(S.road.falls.length||S.road.cuts.length));
     counts.echoes+=monsters.filter(m=>m.echo).length;
     must(!monsters.some(m=>counts.ids.includes(m.id)),'dead enemy respawned');
     const lost=removed[S.depth];if(lost&&!S.road.shaft)must(!items.some(it=>JSON.stringify([it.kind,it.x,it.z])===JSON.stringify(lost)),'lost loot respawned');
     must(!nightBlocked(),'lock on return');
     for(const a of S.road.falls)must(!walkable(a.x,a.y),'false wall');
     for(const a of S.road.cuts)must(walkable(a.x,a.y),'false shortcut');
     const goal=S.road.entry;tp(goal);
     must(interactTarget()?.kind==='ascent','no up');
     if(S.depth===1)break;
     if(S.depth===8)nightAscend(shaft);else interact();
   }
   must(S.depth===1,'wrong last floor');
   must(counts.order.join(',')===(shaft?'10,9,8,shaft,5,4,3,2,1':'10,9,8,7,6,5,4,3,2,1'),'wrong order');
   if(real){interact();must(S.over&&META.runs[0].won&&META.runs[0].depth===10&&META.runs[0].back&&!readRun(),'end failed');}
   runs++;delete counts.ids;return counts;
 };
 window.ncheck={start,grid,where,drop,descend,getPath,tp,saved,set,must};
}
async function go(){
 const browser=await chromium.launch({executablePath:process.env.CHROME||chromium.executablePath(),args:['--no-sandbox','--enable-unsafe-swiftshader','--enable-webgl','--ignore-gpu-blocklist','--use-gl=angle','--use-angle=swiftshader','--disable-dev-shm-usage','--disable-background-timer-throttling']});
 const errors=[];
 try{
 const page=await browser.newPage({offline:true,viewport:{width:1250,height:700}});
 page.on('pageerror',e=>{errors.push(e.message);console.error(e.message.slice(0,200))});await page.route('**/*',r=>r.abort());
 const html=source.replace(/^const store = .*$/m,()=> 'const ram=new Map(),store={get(k,d){return ram.has(k)?ram.get(k):d},set(k,v){ram.set(k,v)},del(k){ram.delete(k)}};')
  .replace('  requestAnimationFrame(frame);\n  openTitle();',()=> '  openTitle();\n('+probe.toString()+')();\n'+(mode==='story'?fs.readFileSync(path.join(__dirname,'story.js'),'utf8'):''));
 await page.setContent(html,{timeout:180000});await page.waitForFunction(()=>window.ncheck,null,{timeout:180000});
 if(mode==='story'){
    const c=await page.evaluate(()=>window.story());console.log(c);
 }else{
    const rows=[];const num=Number(process.argv[3]||(mode==='grid'?64:1));
    for(let i=0;i<num;i++){
       const row=await page.evaluate(([i,mode])=>ncheck.grid(i===0?'svecha':'yard-'+String(i).padStart(2,'0'),i%2===0,i%5===0||mode!=='grid',mode==='real'),[i,mode]);rows.push(row);
       if(i%16===0)console.log(i,JSON.stringify(row));
    }
    if(process.env.REPORT)fs.writeFileSync(process.env.REPORT,JSON.stringify(rows,null,1));
    const sum=k=>rows.reduce((s,r)=>s+Number(r[k]),0);
    console.log({num,gates:sum('gates'),yard:sum('yard'),falls:sum('falls'),cuts:sum('cuts'),changed:sum('changed'),floors:rows.reduce((s,r)=>s+r.order.length,0),maxSaveChars:Math.max(...rows.map(r=>r.size)),echoes:sum('echoes'),longest:Math.max(...rows.flatMap(r=>r.distances))});
    if(mode==='real')await page.waitForFunction(()=>document.getElementById('ovHub')?.disabled===false,null,{timeout:2500});
 }
 assert.deepEqual(errors,[]);console.log('PASS',mode);
 }finally{await browser.close()}
}
go().catch(e=>{console.error(e.stack.slice(0,860));process.exitCode=1;});
