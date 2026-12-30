#!/usr/bin/env node
'use strict';
// Run the production attack, input, shield, projectile and death callbacks in
// the offline harness. No timers, renderer, npm dependencies or file writes.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const assert=require('node:assert/strict');

function shieldAudit(assert){
  start({hero:'guard',seed:'svecha'});
  let cases=0;
  const mob=(kind,x,z)=>makeMonster(MON.find(o=>o.model===kind),x,z);
  function range(kind='necro',cls='guard'){
    ++cases;
    S=makeState(cls,'svecha');gearStartRun();
    Object.assign(S,{depth:8,time:4,theme:THEMES[7],gates:new Map(),propBlock:new Uint8Array(W*H),traps:[]});
    const P=S.P;
    Object.assign(P,{x:10,z:12,yaw:0});
    keys.clear();blockHeld=false;map.fill(1);stairs=null;
    projectiles=[];items=[];chests=[];hazards=[];
    const m=mob(kind,10,7);monsters=[m];shoot(m,P);
    return {P,m,p:projectiles[0]};
  }
  function catchAt(p,age=.09,mouse=false){
    // Leave the actual missile one simulation step before contact.
    const dt=1/60,power=hyp(p.vx,p.vz);
    while(hyp(p.x-S.P.x,p.z-S.P.z)>PR+.12+power*dt){
      S.time+=dt;updateProjectiles(dt);
      assert(projectiles.includes(p),'shot disappeared on the approach');
    }
    S.time+=dt;const contact=S.time;
    S.time=contact-age;
    if(mouse)blockHeld=true;else keys.add('KeyQ');
    guardIntent(S.P);S.time=contact;
    updateProjectiles(dt);
    return !!p.rebound;
  }
  function coast(dt=.05){
    let budget=180;
    while(projectiles.length&&budget--){S.time+=dt;updateProjectiles(dt)}
    assert.equal(projectiles.length,0,'finite flight');
  }
  for(const kind of ['necro','cultist','skelarcher','gobarcher']){
    const {P,p,m}=range(kind),hp=m.hp,sta=P.sta;
    assert(catchAt(p,.093,kind==='cultist'),kind);
    assert.equal(projectiles[0],p,'turn the same projectile');
    assert.equal(P.hp,P.maxhp);assert.equal(P.sta,sta-6);
    assert(!P.parryCrit&&!m.stun&&!P.st.slow&&!P.st.burn&&!P.st.bleed);
    assert.equal(m.hp,hp,'no instant hit');assert(p.vz<0);
    P.yaw=Math.PI;keys.clear();blockHeld=false;guardIntent(P);
    coast(1/60);
    assert.equal(hp-m.hp,Math.max(1,Math.round(mitigate(m.atk*.9,m.def))),'armour applies');
    assert.equal(m.tgt,P);assert.equal(m.playerHitT,S.lastCombat);
    assert(!m.st.slow&&!m.st.burn&&!m.st.bleed);
  }
  for(const [age,boost,expected] of [[0,0,true],[.159,0,true],[.161,0,false],[.239,.5,true],[.241,.5,false],[.319,1,true],[.321,1,false]]){
    const {P,p}=range();S.tb.parryWin=boost;
    assert.equal(catchAt(p,age),expected,'window '+age);
    if(!expected)assert(P.hp<P.maxhp&&P.sta<84&&P.blocking,'ordinary block');
  }
  {
    const {P,m,p}=range();P.yaw=Math.PI;assert(!catchAt(p));assert(!projectiles.length&&m.hp===m.maxhp);
  }
  {
    const {P,p}=range('necro','novice');assert(!catchAt(p));assert(!P.blocking);
  }
  {
    const {P,p}=range();P.invuln=S.time+3;assert(!catchAt(p));assert.equal(P.hp,P.maxhp);
  }
  {
    const {P,p}=range();P.sta=5;assert(!catchAt(p));assert(!P.blocking&&P.shieldLock>S.time);
  }
  {
    const {P,p}=range();P.sta=65;S.tb.counter=.6;S.tb.bulwark=.2;S.relics.push({id:'badge'});
    assert(catchAt(p));assert(P.counter&&Math.abs(P.sta-75.2)<1e-6);
  }
  {
    const {P,m,p}=range();P.yaw=.29;assert(catchAt(p));coast();
    assert.equal(m.hp,m.maxhp,'aim can miss');
  }
  {
    const {m,p}=range();assert(catchAt(p));m.x=13;coast();
    assert.equal(m.hp,m.maxhp,'missile did not home in');
  }
  {
    const {P,m,p}=range();assert(catchAt(p));
    const a=mob('skel',10,8.48),b=mob('skel',10,9.37),c=mob('skel',10,10.36);
    c.ally=true;monsters.push(a,b,c);S.comp={x:10,z:10.8,hp:3,r:.25,ally:true};
    P.x=10;P.z=11.15;
    coast(.5);
    assert(b.hp<b.maxhp&&a.hp===a.maxhp&&m.hp===m.maxhp,'first intersection wins');
    assert.equal(c.hp,c.maxhp);assert.equal(S.comp.hp,3);assert.equal(P.hp,P.maxhp);
  }
  for(const block of ['wall','gate','prop','void']){
    const {m,p}=range();assert(catchAt(p));
    const i=9*W+10;
    if(block==='gate')S.gates.set(i,{open:false});
    if(block==='prop')S.propBlock[i]=1;
    if(block==='wall'||block==='void')map[i]=0;
    if(block==='void')S.arch={voids:{[i]:'water'}};
    coast(.65);
    assert.equal(m.hp<m.maxhp,block==='void',block);
  }
  {
    const {P,m,p}=range();const other=mob('skel',11.1,8.53);monsters.push(other);
    P.yaw=Math.atan2(-1.1,3.1);assert(catchAt(p));coast();
    assert(other.hp<other.maxhp&&m.hp===m.maxhp,'reroute to another enemy');
  }
  {
    const {P,m,p}=range();assert(catchAt(p));m.hp=1;m.boundToExit=true;
    nightNewRoad();S.road.seal=true;assert(nightBlocked());coast();
    assert(!nightBlocked(),'the regular death callback unseals the exit');
    assert(!monsters.includes(m)&&S.kills===1,'one death');assert(P.xp>0||P.lvl>1);
    updateProjectiles(.3);assert.equal(S.kills,1);
  }
  {
    const {m,p}=range();p.owner=trapSrc('Дротик',6,['poison',.5]);p.kind='dart';
    assert(!catchAt(p));assert.equal(m.hp,m.maxhp);
  }
  {
    const {P,m,p}=range();p.owner={...m,ally:true};assert(!catchAt(p));assert.equal(P.hp,P.maxhp);
  }
  {
    const {P,p}=range();projectiles.push({...p});assert(catchAt(p));assert.equal(projectiles.length,1);
    assert(P.hp<P.maxhp,'second shot is only blocked');
  }
  {
    const {P,p}=range();assert(catchAt(p));
    keys.clear();guardIntent(P);S.time+=.06;
    const next={...p,x:P.x,z:P.z-.4,vz:6,rebound:null};projectiles=[next];
    keys.add('KeyQ');guardIntent(P);updateProjectiles(.01);
    assert(!next.rebound,'rapid taps do not refresh the window');
  }
  {
    const {P,p}=range();P.shieldLock=S.time+1;keys.add('KeyQ');guardIntent(P);
    S.time+=1;guardIntent(P);assert(P.blocking);assert(!catchAt(p),'holding through shield lock');
  }
  {
    const {P,m}=range();keys.add('KeyQ');guardIntent(P);S.time+=.24;
    damagePlayer(m,m.atk,null,true);assert(P.parryCrit&&m.stun>0&&P.hp===P.maxhp,'old melee window');
  }
  {
    const {P,m,p}=range();
    // Graze the corner of the crate tile without ever ending a frame in it.
    P.yaw=-Math.atan2(.51,1.13);assert(catchAt(p));
    const o=mob('skel',11.4,8.52);monsters.push(o);
    map[11*W+11]=0;coast(.5);
    assert.equal(o.hp,o.maxhp);assert.equal(m.hp,m.maxhp);
    assert(p.z>10.47&&p.x<10.5,'swept corner');
  }
  {
    const {P,m,p}=range();assert(catchAt(p));m.hp=1;monsters=[];
    const last=P.hp;coast();assert(P.hp===last&&S.kills===0,'no hit on a removed shooter');
  }
  {
    const {P,p}=range();assert(catchAt(p));nightNewRoad();S.reserved=new Set();
    const snapshot=nightEncode(nightFloor());
    assert(!snapshot.includes('rebound')&&!nightEncode(P).includes('rebound'));
    nightRestore(JSON.parse(snapshot));assert.equal(projectiles.length,0,'no missile after floor restoration');
  }
  {
    const {P,m,p}=range();
    P.sta=0;S.tb.unbreak=1;assert(!catchAt(p));assert(P.blocking&&P.hp<P.maxhp,'out of breath');
  }
  {
    const {P,m,p}=range();P.sta=90;keys.add('KeyQ');guardIntent(P);
    keys.clear();S.time+=.05;guardIntent(P);
    assert(catchAt(p),'fresh click after recovery');assert(rimLight.struck(m)===false);coast();
    assert(rimLight.struck(m),'contact on the correct actor');
  }
  return {cases,passed:true};
}

const harness=fs.readFileSync(path.join(__dirname,'topology.cjs'),'utf8');
const anchor='  return {exercise,material};';
assert.equal(harness.split(anchor).length,2,'offline harness changed');
const source=harness.slice(harness.indexOf("'use strict'")).replace(anchor,
  ()=>shieldAudit.toString()+'\n return {shieldAudit};');
const mod={exports:{}};
vm.compileFunction(source,['require','__dirname','module','exports'])(require,__dirname,mod,mod.exports);
const {api}=mod.exports.loadGame(process.env.GAME||path.resolve(__dirname,'../index.html'));
console.log(JSON.stringify(api.shieldAudit(assert)));
