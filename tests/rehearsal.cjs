// Pass the local stand-alone HTML produced by tests/stage/build.py.
// Advance real frames without the final GPU blit. All new code paths remain
// wired to the game's real interaction, damage, movement and scene graph.
'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict'),{chromium}=require('playwright');
function fixture(){
  const local=(k)=>document.getElementById(k);
  let frame,ms=0;
  const old=window.requestAnimationFrame;
  window.requestAnimationFrame=f=>f.name==='loop'?(frame=f,0):old.call(window,f);
  const step=(n=1)=>{while(n-->0)frame(ms+=1000/30)};
  const reset=(k,manual=false)=>{
    if(!k)throw Error('Missing episode');
    const sel=local('chapter');sel.value=k;sel.onchange();
    if(manual)local('take').click();
    step();
  };
  const key=(code,down)=>document.dispatchEvent(new KeyboardEvent(down?'keydown':'keyup',{code,bubbles:true}));
  const point=(id,down)=>local(id).dispatchEvent(new PointerEvent('pointer'+(down?'down':'up'),{bubbles:true}));
  const visible=id=>!!local(id).getClientRects().length;
  function play(name){
    reset(name,true);
    const ok=(v,m)=>{if(!v)throw Error(name+' / '+m)};
    ok(Studies.live()&&visible('tAtk'),'not active');
    if(name==='moth'){
      const find=x=>levelGroup.getObjectByName(x);
      const n='На огонь';
      S.P.candle=0;step(25);ok(!find(n)?.visible,'unlit');
      S.P.candle=CANDLE_MAX;S.P.yaw+=Math.PI;step(22);ok(!find(n)?.visible,'back');
      S.P.yaw-=Math.PI;step(9);ok(!find(n)?.visible,'immediate');step(28);ok(find(n)?.visible,'arrive');
      key('KeyW',true);step(10);key('KeyW',false);
      point('tAtk',true);point('tAtk',false);step(22);
      const rocks=find('Камни тайника');
      ok(rocks?.count===36&&S.secret.open&&map[S.secret.x+S.secret.y*W]===1,'opening');
      ok(!find(n)?.visible,'depart');
      key('KeyW',true);step(18);key('KeyW',false);step(45);
      ok(S.P.x>S.secret.x,'crossing');
      ok(rocks.instanceMatrix.array.every(Number.isFinite),'finite geometry');
      local('replay').click();step(2);
      ok(!rocks.parent&&!S.secret.open&&!find('Камни тайника'),'cleanup');
    }else if(name==='bell'){
      ok(visible('tUse'),'lever button');
      step(99);ok(bellStudy.check().ready,'missed warning');
      local('tUse').click();step(31);
      ok(bellStudy.check().ok&&!visible('tUse'),'crush '+JSON.stringify(bellStudy.check()));
    }else if(name==='parry'){
      ok(visible('tSkill'),'shield button');
      for(let j=0;j<147;j++){
        const bolt=projectiles.find(o=>o.owner===parryStudy.m&&!o.rebound);
        if(bolt&&hyp(bolt.x-S.P.x,bolt.z-S.P.z)<.37+hyp(bolt.vx,bolt.vz)*.11)point('tSkill',true);
        step();
      }
      point('tSkill',false);
      ok(parryStudy.check().ok,'counter '+JSON.stringify(parryStudy.check()));
    }else{
      key('KeyW',true);step(14);key('KeyW',false);step(148);
      ok(surfaceStudy.check().ok,'bank '+JSON.stringify(surfaceStudy.check()));
    }
    return local('studyText').innerText;
  }
  Studies.start();
  window.practice={reset,play,show(k){
    reset(k);const n=lanternShow.shots[k][1]*30;
    step(n+1);return {active:Studies.live(),paused:local('pauseFilm').textContent,check:lanternShow.frame(0).check};
  }};
}
(async()=>{
  if(!process.argv[2])throw Error('node tests/rehearsal.cjs /path/to/ash-stage.html');
  const src=fs.readFileSync(process.argv[2],'utf8');
  const anchor='if(postOn){gradePass.uniforms.time.value=time;composer.render(step)}else renderer.render(scene,camera);';
  assert.equal(src.split(anchor).length,2);
  const html=src.replace(anchor,'').replace('  Studies.start();',()=>'\n('+fixture.toString()+')();\n');
  const b=await chromium.launch({executablePath:process.env.CHROME||chromium.executablePath(),
    args:['--no-sandbox','--enable-unsafe-swiftshader','--enable-webgl','--ignore-gpu-blocklist','--use-gl=angle','--use-angle=swiftshader','--disable-dev-shm-usage','--in-process-gpu','--single-process','--no-zygote']});
  try{
    const p=await b.newPage({offline:true,viewport:{width:844,height:390},hasTouch:true,isMobile:true});
    const errors=[];
    p.on('pageerror',e=>{errors.push(e.message);console.error(e.message.slice(0,200))});
    p.setDefaultTimeout(200000);await p.setContent(html);
    await p.waitForFunction(()=>window.practice);
    const options=await p.evaluate(()=>Array.from(document.querySelectorAll('#chapter option'),o=>o.value));
    assert.equal(options.length,16);
    for(const k of ['bell','parry','moth','surface']){
      const test=await p.evaluate(k=>practice.show(k),k);console.log(k,JSON.stringify(test));
      assert(test.check.ok&&!test.active);
      console.log(k,await p.evaluate(k=>practice.play(k),k));
    }
    for(const k of options.slice(4))await p.evaluate(k=>practice.reset(k),k);
    assert.deepEqual(errors,[]);console.log('PASS 4 demonstrations and 4 interactive scenes. All 16 loaded.');
  }finally{await b.close()}
})().catch(e=>{console.error(e.stack.slice(0,650));process.exitCode=1})
