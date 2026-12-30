'use strict';
// A fresh local file, real user input and browser storage. No game hooks.
const path=require('node:path'), assert=require('node:assert/strict'),{pathToFileURL}=require('node:url');
const {chromium}=require('playwright');
const run=async()=>{
  const b=await chromium.launch({executablePath:process.env.CHROME||chromium.executablePath(), args:['--no-sandbox','--enable-unsafe-swiftshader','--enable-webgl','--ignore-gpu-blocklist','--use-gl=angle','--use-angle=swiftshader','--disable-dev-shm-usage']});
  let errors=[];
  try{
    const p=await b.newPage({offline:true,viewport:{width:1280,height:720},deviceScaleFactor:1});
    p.setDefaultTimeout(180000);
    p.on('pageerror',e=>{errors.push(e.message);console.error(e.message.slice(0,200))});
    p.on('request',req=>{if(/^https?:/.test(req.url()))errors.push(req.url().slice(0,50))});
    await p.goto(pathToFileURL(process.env.GAME||path.resolve(__dirname,'../index.html')).href);
    const start=p.locator('.tmenu button[data-i="0"]');
    await start.waitFor();
    assert.match(await start.innerText(),/Новая игра/);
    await p.evaluate(()=>{localStorage.setItem('pod-svechoy-run','old-run');localStorage.setItem('pod-svechoy-meta','old-profile');});
    await p.keyboard.press('Enter');await p.locator('#ovGo').waitFor();await p.keyboard.press('Enter');await p.locator('#overlay').waitFor({state:'hidden'});
    console.log('Hub');
    await p.keyboard.down('Shift');await p.keyboard.down(process.env.BACK_KEY||'s');
    for(let k=0;k<15;k++){
      await p.waitForTimeout(2050);
      const screen=await p.evaluate(()=>[document.getElementById('overlay').className,document.getElementById('prompt').textContent,document.body.className,document.getElementById('prompt').className]);
      console.log(k,screen);if(screen[3].includes('on'))break;
    }
    await p.keyboard.up(process.env.BACK_KEY||'s');await p.keyboard.up('Shift');await p.keyboard.press('e');await p.locator('#goDown').click({timeout:150000});
    await p.waitForFunction(()=>localStorage.getItem('return01:pod-svechoy-run'));
    const snap=()=>p.evaluate(()=>{const run=JSON.parse(localStorage.getItem('return01:pod-svechoy-run'));return {v:run.v,depth:run.S.depth,road:run.S.road.v,seed:run.S.seed,old:localStorage.getItem('pod-svechoy-run'),meta:localStorage.getItem('pod-svechoy-meta')};});
    const orig=await snap();console.log(orig);
    assert.equal(orig.v,2);assert.equal(orig.depth,1);assert.equal(orig.road,2);assert.equal(orig.old,'old-run');assert.equal(orig.meta,'old-profile');
    await p.reload();await start.waitFor();
    assert.match(await start.innerText(),/Продолжить/);await p.keyboard.press('Enter');await p.locator('#title.on').waitFor({state:'hidden'});
    await p.keyboard.press('p');await p.locator('#ovMenu').waitFor();
    assert((await p.locator('#card').innerText()).includes(orig.seed));
    assert.deepEqual(await snap(),orig);assert.deepEqual(errors,[]);
    console.log('PASS offline PC, cold start, walk, well, save, reload, continue, pause');
  }finally{await b.close()}
};
run().catch(e=>{console.error(e.stack.slice(0,600));process.exitCode=1;});
