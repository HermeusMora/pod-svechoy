'use strict';
// A trusted offline game copy only. Nothing here ships in the game or demos.
// Input cadence and an offline render are measured separately. Do not equate
// an RMS delta with perceived loudness, dBA or actual iPhone speaker output.
const {chromium}=require('playwright');
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
function probe(){
 const film={setup({depth,seed}){
   let rand=245002;Math.random=()=>((rand=(Math.imul(rand,1664525)+1013904223)>>>0)/4294967296);
   setMode('play');frontEnd=false;META=defaultMeta();
   S=makeState('novice',seed);S.prisonDepth=6;S.nikitaDepth=0;
   nightNewRoad();nightDanielStart();gearStartRun();resetView();applyHeroView();
   S.depth=depth-1;
   const leave=nightLeave;nightLeave=()=>{};try{nextLevel()}finally{nightLeave=leave}
   setMode('play');frontEnd=false;
 }};
 window.measure=function(depth,sprint){
 film.setup({depth,seed:'kamerton'});
 const P=S.P, events=[], orig={};
 for(const k of ['step','bonestep','wetstep','grass','gravel','splash']){
   orig[k]=SFX.p[k];SFX.p[k]=function(...args){events.push({k,t:S.time});return orig[k](...args)}
 }
 let best=[0];
 for(let z=1;z<H-1;z++)for(let x=1;x<W-1;x++)for(let [dx,dz] of [[1,0],[0,1]]){
   let i=0;
   while(walkable(x+i*dx,z+i*dz)&&!chests.some(c=>hyp(c.x-x-i*dx,c.z-z-i*dz)<.7))i++;
   if(i>best[0])best=[i,x,z,dx,dz];
 }
 const [n,x,z,dx,dz]=best;
 monsters.length=0;items.length=0;P.x=x;P.z=z;P.yaw=Math.atan2(-dx,-dz);P.stepAcc=0;keys.clear();keys.add('KeyW');if(sprint)keys.add('ShiftLeft');
 try{for(let i=0;i<216&&events.length<10&&hyp(P.x-x,P.z-z)<n-1;i++)update(1/60)}
 finally{keys.clear();Object.assign(SFX.p,orig)}
 const ms=events.map((e,i)=>Math.round(1000*(e.t-(events[i-1]?.t||0)))).slice(1);
 return {depth,sprint,preset:S.theme.floor,steps:events.map(e=>e.k).join(' '),ms,best,dist:+hyp(P.x-x,P.z-z).toFixed(2),hz:+((ms.length*1000)/ms.reduce((a,b)=>a+b,0)).toFixed(2)}
};
 window.mix=async function(depth){
 film.setup({depth,seed:'kamerton'});
 const rate=48000,w=new OfflineAudioContext(2,rate*12,rate);
 window.AudioContext=function(){return w};
 SFX.init();SFX.setTheme(S.theme);
 const idx=[],slots=[];
 for(const walk of [true,false]){
  for(let n=0;n<10;n++){
   const t=(walk?4:8)+n*(walk?19:13)/60;
   const pending=w.suspend(t);
   slots.push(pending.then(()=>{S.sprinting=!walk;idx.push(w.currentTime);stepSound();return w.resume()}))
  }
 }
 const buf=await w.startRendering();await Promise.all(slots);
 // A second pass quantifies the part of the spectrum audible above
 // the dominant low drone. The filter only touches the diagnostic copy.
 const ctx=new OfflineAudioContext(2,buf.length,rate);
 const src=ctx.createBufferSource();src.buffer=buf;
 const high=ctx.createBiquadFilter(),low=ctx.createBiquadFilter();
 high.type='highpass';high.frequency.value=1000;high.Q.value=-3;
 low.type='lowpass';low.frequency.value=6000;low.Q.value=-3;
 src.connect(high);high.connect(low);low.connect(ctx.destination);src.start();
 const band=await ctx.startRendering();
 function rms(a,b,q=buf){
   const f=Math.round(a*rate),end=Math.round(b*rate);
   let sum=0;for(let ch=0;ch<2;ch++){const x=q.getChannelData(ch); for(let i=f;i<end;i++)sum+=x[i]*x[i]}
   return 10*Math.log10(sum/(2*(end-f)))
 }
 const out=[];
 for(let sprint=0;sprint<2;sprint++){
   const d=idx.slice(sprint*10,sprint*10+10).map(t=>[rms(t,t+.09),rms(t-.11,t-.02)]);
   function med(vals){const x=vals.sort((a,b)=>a-b);return Math.round(50*(x[4]+x[5]))/100}
   const filtered=med(idx.slice(sprint*10,sprint*10+10).map(t=>rms(t,t+.09,band)-rms(t-.11,t-.02,band)));
   out.push({depth,sprint,filtered,step:med(d.map(([a])=>a)),prev:med(d.map(([a,b])=>b)),diff:med(d.map(([a,b])=>a-b))})
 }
 return out;
};
}
(async()=>{
  const text=f=>fs.readFileSync(f,'utf8');
  const game=text(process.env.GAME||path.resolve(__dirname,'../index.html'));
  if(process.argv[2]){
    const earlier=text(process.argv[2]);
    for(const [a,b] of [['const SFX = (() => {','/* ================= Data'],['/* ------ foley ------ */','/* ------ environment ------ */']]){
      const audio=s=>s.slice(s.indexOf(a),s.indexOf(b));
      assert(game.includes(a)&&game.includes(b)&&audio(game)===audio(earlier),'Sound sources changed');
    }
    const names=s=>s.match(/SFX\.p\.\w+\(/g);
    assert.deepEqual(names(game),names(earlier));
    console.log('PASS unchanged audio modules and',names(game).length,'ordered SFX.p call sites');
  }
  const boot='  requestAnimationFrame(frame);\n  openTitle();';assert.equal(game.split(boot).length,2);
  const html=game.replace(boot,()=>'\n  openTitle();\n  ('+probe.toString()+')();\n');
  for(const depth of [7,5]){
    const b=await chromium.launch({executablePath:process.env.CHROME||chromium.executablePath(),
    args:['--no-sandbox','--enable-unsafe-swiftshader','--enable-webgl','--ignore-gpu-blocklist','--use-gl=angle','--use-angle=swiftshader','--disable-dev-shm-usage','--in-process-gpu','--single-process','--no-zygote']});
    try{
      const p=await b.newPage({offline:true,viewport:{width:720,height:420}});
      const errors=[];p.on('pageerror',e=>errors.push(e.message));
      p.setDefaultTimeout(180000);await p.setContent(html);
      await p.waitForFunction(()=>window.measure&&window.mix);
      for(const sprint of [false,true]){
        const v=await p.evaluate(([d,s])=>measure(d,s),[depth,sprint]);
        assert.equal(v.ms.length,9);console.log(JSON.stringify(v));
      }
      const m=await p.evaluate(d=>mix(d),depth);
      assert(m.every(r=>Number.isFinite(r.diff)&&Number.isFinite(r.filtered)));
      console.log(JSON.stringify(m));assert.deepEqual(errors,[]);
    }finally{await b.close()}
  }
})().catch(err=>{console.error(err.message.slice(0,470));process.exitCode=1});
