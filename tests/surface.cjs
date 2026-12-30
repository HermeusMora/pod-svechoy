// node tests/surface.cjs — real surface controller, two banks, no GL or writes.
'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const html=fs.readFileSync(process.env.GAME||path.resolve(__dirname,'../index.html'),'utf8');
const start=html.indexOf('const surfaceWake='),end=html.indexOf('/* ------ end water and the reflected wick ------ */',start);
assert(start>0&&end>start&&html.includes('surfaceWake.mount(v,mat)')&&html.includes('surfaceWake.tick(vault,lit,fl_)'));
const body=html.slice(start,end);
assert(!/SFX|Math\.random|\brnd\(|setTimeout|WebGLRenderTarget/.test(body));
class Vector4 {
  constructor(...a){this.set(...a)}
  set(x,y,z,w){assert([x,y,z,w].every(Number.isFinite));Object.assign(this,{x,y,z,w});return this}
}
const THREE={Vector4,DataTexture:class {constructor(data){assert.equal(data.length,32768)}}};
const S={seed:'svecha',cycle:0,road:{},cls:'novice',P:{x:10,z:19,yaw:-Math.PI/2,pitch:-.73,candle:80}};
let level=-.39;
const env={mode:'play',frontEnd:false,S,THREE,camera:{position:{y:1.1}},W:60,CANDLE_MAX:100,
  candleLight:{position:{x:10.34,z:19.27}},memoryQuiet:()=>true,memPoolY:()=>level,
  roadGap:i=>i%60>=12?'water':null,T:Math.round};
const lines=html.split('\n'),take=a=>lines.find(x=>x.startsWith(a));
const sample=Function(...Object.keys(env),[
  take('function hashStr('),take('function hash3('),take('const clamp ='),take('const angDiff ='),
  'const memoryEase=(t,a,b)=>{t=clamp((t-a)/(b-a),0,1);return t*t*(3-2*t)};',body,
  'return {surfaceWake,pause:y=>mode=y?"menu":"play"};'
].join('\n'))(...Object.values(env));
const flame={scale:{x:1},userData:{f:{material:{rotation:0}}}};
function visit(depth){
  S.time=0;S.P.x=10;S.P.yaw=-Math.PI/2;
  const v={depth,owned:[]},mat={customProgramCacheKey:()=>'',onBeforeCompile:()=>{}};
  sample.surfaceWake.mount(v,mat);
  const u=v.wake.uniforms;
  const shader={uniforms:{},fragmentShader:[
    take('      normal=normalize(normal+mat3(viewMatrix)*vec3(rpN.x,'),
    take('      gl_FragColor.rgb=mix(rpLight*.037,rpLight,rpWick);')
  ].join('\n')};
  mat.onBeforeCompile(shader);
  assert(shader.fragmentShader.includes('vec3 swWave=')&&shader.fragmentShader.includes('vec4 swInk='));
  assert.equal(shader.fragmentShader.includes('vec4 swRock='),depth===6);
  assert.equal(v.owned[0],shader.uniforms.swPlate.value);
  function step(x,lit=true,dt=.05){
    S.time+=dt;S.P.x=x;env.candleLight.position.x=x+.34;
    sample.surfaceWake.tick(v,lit,flame);
  }
  for(let i=0;i<20;i++)step(10+i*.06);
  assert(u.swA.value.w+u.swB.value.w>0,'approach');
  step(11.18,false);assert.equal(u.swLight.value.x,0);
  step(11.18);assert(u.swLight.value.x>0);
  const pos=u.swPose.value.x;
  level=-1.23;step(11.18);assert(u.swPose.value.x>pos);
  level=-.39;
  return {v,u,step};
}
{
  const {v,u,step}=visit(3);
  for(let i=0;i<150;i++)step(11.18);
  assert(!v.wake.spent&&!v.wake.front);assert.equal(u.swA.value.w+u.swB.value.w,0);
  S.P.yaw+=.58;step(11.18);step(11.18);assert(u.swA.value.w+u.swB.value.w>0,'turn');
}
{
  const {v,u,step}=visit(6);
  for(const [k,value] of [['haunt',{live:{}}],['dread',{live:{}}],['ebb',{level:-.59}]]){
    v[k]=value;
    for(let i=0;i<95;i++)step(11.18);
    assert(!v.wake.front&&!v.wake.spent);v[k]=null;
  }
  for(let i=0;i<100&&!v.wake.front;i++)step(11.18);
  assert(v.wake.front);const pose={...u.swPose.value};
  S.P.yaw+=.48;step(11.16);assert.equal(u.swPose.value.z,pose.z,'fixed to the water');
  sample.pause(true);step(11.16,true,0);sample.pause(false);
  for(let i=0;i<47;i++)step(11.16);
  assert(u.swHollow.value.z>.9,'surge');
  for(let i=0;i<107;i++)step(11.16);
  assert(v.wake.released&&v.wake.spent&&!v.wake.front);assert.equal(u.swHollow.value.x,0);
}
console.log('PASS banks III/VI, twist, fuel, water level, other events, release');
