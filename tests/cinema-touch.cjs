'use strict';
// A synthetic touch device, not a physical iPhone. Use trusted local sources.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{chromium}=require('playwright');
function tapTest(){
  setQuality('low');setPixel(180);setMode('play');META=defaultMeta();
  openWell();window.stepShot=i=>cinema.frame(i);
  window.readShot=()=>[cinema.busy(),mode,S.depth,S.P.atkCd,META.stats.runs,isTouch];
}
(async()=>{
  const b=await chromium.launch({executablePath:process.env.CHROME||chromium.executablePath(),
    args:['--no-sandbox','--enable-unsafe-swiftshader','--enable-webgl','--ignore-gpu-blocklist','--use-gl=angle','--use-angle=swiftshader','--disable-dev-shm-usage']});
  try{
    const p=await b.newPage({offline:true,viewport:{width:390,height:844},hasTouch:true,isMobile:true});
    const errors=[];
    p.on('pageerror',e=>errors.push(e.message));
    p.setDefaultTimeout(180000);
    const src=fs.readFileSync(process.env.GAME||path.join(__dirname,'../index.html'),'utf8');
    await p.setContent(src.replace('  requestAnimationFrame(frame);\n  openTitle();',()=>'  ('+tapTest.toString()+')();'));
    await p.locator('#goDown').tap();await p.evaluate(()=>{stepShot(200);stepShot(350)});
    const read=()=>p.evaluate(()=>readShot());
    assert.equal((await read())[1],'cinema');
    assert((await read())[5]);assert(!(await p.locator('#tAtk').isVisible()));
    await p.touchscreen.tap(155,350);await p.evaluate(()=>stepShot(510));assert((await read())[0]);
    await p.setViewportSize({width:844,height:390});await p.evaluate(()=>stepShot(610));
    await p.locator('#filmSkip').tap();
    await p.evaluate(()=>stepShot(750));
    const after=await read();
    assert.deepEqual(after.slice(0,3),[false,'play',1]);
    assert(!(after[3]>0));assert.equal(after[4],1);assert(!await p.locator('#filmSkip').isVisible());
    await p.locator('#tAtk').tap();assert((await read())[3]>0);
    assert.deepEqual(errors,[]);
    console.log('PASS touch skip, unrelated tap, viewport rotation, no attack leak, controls recovered');
  }finally{await b.close()}
})().catch(err=>{console.error(err.stack?.slice(0,520));process.exitCode=1});
