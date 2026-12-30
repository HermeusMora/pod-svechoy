// Use a private, offline page. The production game does not expose these probes.
// CHROME=/path/to/chromium node tests/visual.cjs
'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {chromium}=require('playwright');
function probe(){
  META=defaultMeta(); META.hero='novice'; randomSeed=()=>'svecha';
  setMode('play');startRun();setMode('play');refresh();
  const status=()=>({touch:isTouch,active:joy.active,yaw:S.P.yaw,attack:S.P.atkCd,stick:joy.y,mode});
  function render([q,h,fuel]){
    setQuality(q);setPixel(h);S.P.candle=CANDLE_MAX*fuel;
    S.P.tile=-1;computeFOV();syncTiles();tilesDirty=false;
    for(let i=0;i<20;i++){time+=.05;syncWorld(.05);updateCamera(.05);stepGrade(.05)}
    renderer.info.autoReset=false;renderer.info.reset();
    if(postOn)composer.render(.05);else renderer.render(scene,camera);
    const gl=renderer.getContext(),data=new Uint8Array(cv.width*cv.height*4);
    gl.readPixels(0,0,cv.width,cv.height,gl.RGBA,gl.UNSIGNED_BYTE,data);
    let lo=255,hi=0;
    for(let j=0;j<data.length;j+=4){lo=Math.min(lo,data[j]);hi=Math.max(hi,data[j])}
    return {q:qLevel,width:cv.width,height:cv.height,fuel,flame:held.flame.visible,
      ember:waxLight.embers[0].visible,range:hi-lo,calls:renderer.info.render.calls,
      triangles:renderer.info.render.triangles,error:gl.getError(),lost:gl.isContextLost()};
  }
  window.visualProbe={render,status};
}
async function run(){
  const source=fs.readFileSync(process.env.GAME||path.resolve(__dirname,'../index.html'),'utf8');
  const boot='  requestAnimationFrame(frame);\n  openTitle();';
  assert.equal(source.split(boot).length,2);
  const html=source.replace(boot,()=>'\n('+probe.toString()+')();\n');
  const browser=await chromium.launch({executablePath:process.env.CHROME||chromium.executablePath(),
    args:['--no-sandbox','--enable-unsafe-swiftshader','--enable-webgl','--ignore-gpu-blocklist','--use-gl=angle','--use-angle=swiftshader','--disable-dev-shm-usage']});
  try{
    const viewport={width:844,height:390},p=await browser.newPage({offline:true,viewport,hasTouch:true,isMobile:true});
    const errors=[];
    p.on('pageerror',err=>errors.push(err.message));
    p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(-300))});
    p.setDefaultTimeout(180000);await p.setContent(html);
    await p.waitForFunction(()=>window.visualProbe);
    const status=()=>p.evaluate(()=>visualProbe.status());
    const draw=async(q,h,fuel)=>{
      const r=await p.evaluate(input=>visualProbe.render(input),[q,h,fuel]);console.log(r);
      assert.equal(r.q,q);assert.equal(r.flame,fuel>0);assert.equal(r.ember,!fuel);
      assert(!r.lost && !r.error && r.calls>0 && r.triangles>0 && r.range>10);
    };
    assert((await status()).touch);
    await draw('low',180,1);
    const cdp=await p.context().newCDPSession(p);
    const finger=(type,x,y)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x,y,id:1}]});
    await finger('touchStart',110,260);await finger('touchMove',110,202);
    await p.waitForFunction(()=>visualProbe.status().stick<-.5);
    await finger('touchEnd');assert(!(await status()).active);
    const yaw=(await status()).yaw;
    await finger('touchStart',538,158);await finger('touchMove',603,164);await finger('touchEnd');
    assert.notEqual((await status()).yaw,yaw);
    await p.locator('#tAtk').tap();assert((await status()).attack>0);
    await draw('medium',240,.25);
    await draw('high',320,0);
    await p.setViewportSize({width:390,height:844});
    await draw('low',0,1);
    assert(await p.locator('#tAtk').isVisible());
    await p.locator('#tPause').tap();assert.notEqual((await status()).mode,'play');
    assert.deepEqual(errors,[]);console.log('PASS touch, low/medium/high, 180/240/320/native, wick and relight');
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e.stack.slice(0,800));process.exitCode=1;});
