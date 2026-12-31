'use strict';
// Accept only a trusted local copy. Patch our test window in memory. All storage
// is per page. Move directly to each interaction point rather than simulating AI.
const {chromium}=require('playwright');
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');

function install(){
  cv.requestPointerLock=null;
  let clock=500,scenes=[],nowKey='',cards=0;
  const chk=(val,msg)=>{if(!val)throw Error(msg+' '+mode+' d'+S.depth+' '+nowKey)};
  const original=reelFor,show=showCard;
  reelFor=c=>{scenes.push(nowKey=c.key);return original(c)};
  showCard=(...args)=>{cards++;return show(...args)};
  const snapshot=()=>JSON.stringify([S.time,S.P.candle,S.P.hp,S.depth,S.P.x,S.P.z,S.P.yaw,S.P.pitch,S.over,S.cycle,
      S.kills,monsters.map(m=>[m.x,m.z,m.hp,m.cd,m.wind,m.awake]),items.map(i=>[i.kind,i.x,i.z]),META.stats,META.ash,store.get(RUN_KEY)]);
  const cam=()=>JSON.stringify([camera.position,camera.quaternion,camera.near,camera.far,camera.fov,held.g.visible,barGroup.visible,
    scene.children.length,scene.fog?.far,scene.background,hemi.intensity,candleLight.color,candleLight.position,candleLight.intensity]);
  const button=(code,type='keydown')=>document.dispatchEvent(new KeyboardEvent(type,{bubbles:true,cancelable:true,code}));
  function shot(key,skip='Space',all=true){
    chk(cinema.busy(),'No shot '+key);
    const count=scenes.length,before=snapshot(),view=cam();
    function step(){cinema.frame(clock+=160)}
    step();
    chk(key===nowKey&&cinema.busy()&&mode==='cinema'&&document.body.classList.contains('inFilm'),'Not showing '+key);
    chk(getComputedStyle($('filmSkip')).display!=='none','skip hidden');
    button('KeyW');button('KeyQ');button('KeyE');
    if(all)step();
    chk(snapshot()===before,'Simulation advanced');
    if(skip==='natural'){
      for(let j=0;j<52&&cinema.busy();j++)step();
    }else{
      if(skip==='click')$('filmSkip').click();else button(skip);
      step();
      if(skip!=='click')button(skip,'keyup');
    }
    chk(scenes.length===count+1&&!cinema.busy()&&mode!=='cinema'&&!document.body.classList.contains('inFilm'),'Shot stuck '+key);
    chk(!keys.size&&!mouseHeld&&!blockHeld,'Input leak');
    if(!['well','home','amulet','death','retreat'].includes(key)){
      chk(view===cam(),'Camera not restored '+key);
      chk(snapshot()===before,'Shot altered game '+key);
    }
    return true;
  }
  function bind(v){
    openSettings('pause');$('filmOpt').value=v;$('filmOpt').onchange({target:$('filmOpt')});
    chk(store.get('cinema')===v,'Policy not stored');
    closeMenu();
  }
  function fixture(){
    let seed=866;Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
    setPixel(180);setQuality('low');frontEnd=false;setMode('play');META=defaultMeta();
    bind('all');openWell();$('goDown').click();shot('well','click');
    chk(S.depth===1&&META.stats.runs===1&&readRun().S.depth===1,'Well');
    const stable=META.stats.runs;cinema.frame(500);chk(stable===META.stats.runs,'Double entry');
    S.P.x=stairs.x;S.P.z=stairs.y;S.road.seal=false;interact();shot('down','Enter');
    chk(S.depth===2&&readRun().S.depth===2,'Stair checkpoint');
    bind('story');S.P.x=stairs.x;S.P.z=stairs.y;S.road.seal=false;interact();
    chk(S.depth===3&&!cinema.busy(),'Story routine');
    for(let i=3;i<10;i++)nextLevel();
    const A=S.arena,m=monsters.find(o=>o.boss);
    S.P.x=A.x+.3;S.P.z=A.gy;syncWorld(.02);updateCamera(.02);
    updateArena(.03);cinema.check();shot('keeper','Space');
    updateArena(.01);cinema.check();chk(!cinema.busy()&&A.shut,'Boss replay');
    m.hp=0;killMonster(m,'QA');S.picks=0;
    for(let i=0;i<65;i++)syncWorld(.05);
    S.time+=2.9;
    for(const o of monsters)o.awake=false;
    cinema.check();shot('fallen','Escape');
    const am=items.find(a=>a.kind==='amulet');
    chk(am&&S.bossKilled,'Amulet missing');
    S.P.x=am.x;S.P.z=am.z;nightCheckpoint();
    return {snapshot:store.get(RUN_KEY),stats:JSON.stringify(META),scenes:scenes.slice()};
  }
  function act(kind,data){
    S=null;META=JSON.parse(data.stats);store.set(RUN_KEY,data.snapshot);setMode('play');chk(continueRun(),'Resume fixture');
    const wins=META.stats.wins,loss=META.stats.deaths;
    bind('all');cards=0;scenes=[];
    function choice(i){document.querySelectorAll('#card button.choice')[i].click()}
    function take(exit){
      interact();chk(mode==='confirm','Decision');choice(exit);
    }
    if(kind==='home'){
      take(1);shot('refuse','click');
      chk(S.road.up,'Return');
      for(let i=0;i<11&&!S.over;i++){
        S.P.x=S.road.entry.x;S.P.z=S.road.entry.y;
        const old=S.depth;
        interact();if(old===8)choice(1);
        if(!S.over){
          shot(S.road.shaft?'shaft':'up','Enter',false);
          chk(S.depth<old&&readRun().S.depth===S.depth,'Ascent checkpoint');
        }
      }
      shot('home','click');chk(META.stats.wins===wins+1&&$('ovHub')&&!$('ovCycle'),'Home card');
    }else if(kind==='amulet'){
      take(0);shot('amulet','Enter');
      chk(META.stats.wins===wins+1&&!readRun()&&$('ovCycle'),'Amulet card');
      const prev=S.cycle;$('ovCycle').onclick();shot('cycle','Space');
      chk(S.cycle===prev+1&&S.depth===1&&readRun().S.cycle===S.cycle,'Cycle');
    }else if(kind==='death'){
      S.P.hp=0;S.P.candle=0;endGame(false,'Тьма');shot('death','natural');
      chk(META.stats.deaths===loss+1&&!readRun(),'Death result');
    }else{
      if(kind==='off')bind('off');
      askAbandon();$('abYes').click();
      if(kind!=='off')shot('retreat','click');
      chk(!cinema.busy()&&META.stats.deaths===loss+1&&!readRun(),'Retreat result');
    }
    chk(cards===1&&!cinema.busy(),'Repeated or missing result');
    return [kind,scenes.slice(),cards];
  }
  window.cTest={fixture,act};
}
(async()=>{
  const b=await chromium.launch({executablePath:process.env.CHROME||chromium.executablePath(),args:['--no-sandbox','--enable-unsafe-swiftshader','--enable-webgl','--ignore-gpu-blocklist','--use-gl=angle','--use-angle=swiftshader','--disable-dev-shm-usage']});
  try{
    const p=await b.newPage({offline:true,viewport:{width:896,height:504}});
    const errors=[];
    p.on('pageerror',e=>{errors.push(e.message);console.error(e.message.slice(0,200))});
    p.on('console',m=>{if(m.type()==='error'||/Camera restore|Shot cleanup|Skipped shot/.test(m.text())){errors.push(m.text());console.error(m.text().slice(-340))}});
    let src=fs.readFileSync(process.env.GAME||path.join(__dirname,'../index.html'),'utf8');
    src=src.replace(/^const store = .*$/m,'const data=new Map(),store={get:(k,d)=>data.get(k)??d,set:(k,v)=>data.set(k,v),del:k=>data.delete(k)};')
      .replace('  requestAnimationFrame(frame);\n  openTitle();',()=>'  ('+install.toString()+')();');
    await p.setContent(src,{timeout:180000});
    await p.waitForFunction(()=>window.cTest,null,{timeout:180000});
    const result=await p.evaluate(()=>{window.save=cTest.fixture();return save.scenes});
    console.log(result);assert.deepEqual(result,['well','down','keeper','fallen']);
    for(let kind of ['home','amulet','death','retreat','off']){
      const r=await p.evaluate(kind=>cTest.act(kind,save),kind);console.log(JSON.stringify(r));
      if(kind==='off')assert.equal(r[1].length,0);
    }
    assert.deepEqual(errors,[]);
    console.log('PASS cues, pause, skip, normal finish, branches, checkpoint, result once, settings');
  }finally{await b.close()}
})().catch(err=>{console.error(err.stack?.slice(0,780));process.exitCode=1});
