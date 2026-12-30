#!/usr/bin/env node
// Run the actual floor generator, interactions and monster death callbacks.
// Only DOM, audio and rendering are stubbed by the existing topology harness.
'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const extra=`
  return {bell(o){
    start(o);nextLevel();
    const f=windlass.trap(),assert=(v,msg)=>{if(!v)throw Error(o.seed+' '+msg+' '+JSON.stringify(f))};
    if(!f)return false;
    const c=f.catch,i=id(c),n=id(f),g=physical(board(),id(S.P));
    assert(g.has(i)&&g.has(n)&&!map[i-c.dx-c.dz*W]&&S.reserved.has(i),'inaccessible');
    assert(!windlass.target()&&!windlass.drop(),'remote release');
    const before=nightData(map)+nightData(S.propBlock);
    pose(c.x,c.z,Math.atan2(c.x-f.x,c.z-f.z));
    assert(interactTarget()?.kind==='windlass','blocked catch');
    const at=(x,flags={})=>Object.assign(makeMonster(MON.find(m=>m.model==='goblin'),f.x+x,f.z),flags);
    const guard=monsters.find(m=>m.boundToExit);
    assert(guard&&nightBlocked(),'missing seal');
    Object.assign(guard,{x:f.x,z:f.z,charging:.5,wind:.25});
    const ally=at(.4,{ally:true}),victim=at(-.52),away=at(2.1),late=at(.29),survivor=at(.6,{hp:200,maxhp:200});
    if(o.weak)guard.hp=1;
    const hp=guard.hp,k=S.kills;
    monsters=[guard,victim,ally,away,late,survivor];
    assert(windlass.glint(f),'no cue');
    interact();
    assert(f.age===0&&!windlass.target()&&!windlass.drop(),'release latch');
    windlass.step(.1);
    assert(guard.hp===hp&&victim.hp===victim.maxhp,'hit before contact');
    late.x+=2;
    const moving=JSON.parse(nightEncode(nightFloor()));
    for(let i=0;i<60;i++)windlass.step(1/60);
    assert(!monsters.includes(victim)&&S.kills===k+1,'missed kill');
    assert(guard.hp===Math.max(1,hp-Math.floor(guard.maxhp/4))&&guard.stun>0&&!guard.wind&&!guard.charging&&nightBlocked(),'broken seal');
    assert([away,ally,late].every(m=>m.hp===m.maxhp),'wrong target');
    assert(survivor.hp===200-Math.round(14*(1+.6*S.cycle)),'duplicate damage');
    assert(before===nightData(map)+nightData(S.propBlock),'changed topology');
    const hpAfter=guard.hp;
    nightRestore(moving);
    for(let i=0;i<60;i++)windlass.step(1/20);
    assert(monsters.find(m=>m.boundToExit)?.hp===hpAfter&&monsters.length===5,'clock or save mismatch');
    const saved=JSON.parse(nightEncode(nightFloor()));
    nextLevel();assert(!windlass.trap(),'wrong floor');
    nightRestore(saved);S.road.up=true;
    pose(c.x,c.z);windlass.step(5);
    assert(!windlass.drop()&&windlass.trap()?.age===windlass.rest,'rearmed');
    nightCaveIn();
    assert(map[n]&&map[i]&&!map[i-c.dx-c.dz*W],'return collapse');
    return true;
  }};
`;
const source=fs.readFileSync(path.join(__dirname,'topology.cjs'),'utf8').replace(/^#!.*$/m,'')
  .replace('  return {exercise,material};',extra);
const mod={exports:{}};
vm.compileFunction(source,['require','__dirname','module','exports'])(require,__dirname,mod,mod.exports);
const {api}=mod.exports.loadGame(process.env.GAME||path.resolve(__dirname,'../index.html'));
const count=+process.argv[2]||16;
let placed=0;
for(let i=0;i<count;i++){
  const seed=['iron','svecha'][i]||'chain'+i;
  const ok=api.bell({seed,weak:!!(i%2),cycle:i%4===3?1:0,guarantee:i%3===0});
  if(!i&&!ok)throw Error('Missing demonstration bay');
  if(ok)placed++;
}
console.log({count,placed,skipped:count-placed});
