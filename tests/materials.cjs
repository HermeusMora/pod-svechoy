// Exercise the game without renderer. Pass an integer seed count and optionally GAME.
const fs=require('fs'),vm=require('vm'),mod={exports:{}};
const file=process.env.GAME||__dirname+'/../index.html',orig=fs.readFileSync(__dirname+'/topology.cjs','utf8');
const add=`
 function glass(o){
    start(o); S.depth=6;nextLevel();
    const before=board(),first=flood(before,nightIndex(S.P)),f=tuning.spot();
    const available=monsters.filter(m=>m.model==='golem'&&!m.mini&&!m.jailer);
    if(!f)return {reason:available.length?'poor':'absent'};
    const go=monsters.find(m=>m.x===f.gx&&m.z===f.gz&&m.model==='golem');
    const insist=(x,t)=>{if(!x)throw Error(o.seed+' '+t+' '+JSON.stringify(f))};
    insist(!!go,'missing actor');
    insist(!map[f.s]&&solidTile(f.x,f.z)&&opaque(f.x,f.z),'shutter');
    insist(first.has(f.before)&&first.has(f.after),'detour missing');
    const A=xy(f.before),B=xy(f.after);
    insist(!los(...A,...B),'hole');
    tuning.strike({...go,x:1,z:1});insist(!f.open,'outside trigger');
    tuning.strike({...go,model:'ghost',x:A[0],z:A[1]});insist(!f.open,'other actor');
    const test={...go,x:A[0],z:A[1]};tuning.prime(test);insist(test.atkKind==='slam','slam');
    tuning.strike(test);insist(f.open&&map[f.s]&&walkable(f.x,f.z)&&!opaque(f.x,f.z)&&los(...A,...B),'unopened');
    insist(flood(board(),f.before).d[f.after]===f.width+1,'blocked passage');
    insist(flood(board(),nightIndex(S.P)).count===first.count+1,'connected locked part');
    const saved=JSON.parse(nightEncode(nightFloor()));nextLevel();nightRestore(saved);S.road.up=true;
    insist(tuning.spot().open&&map[f.s]&&walkable(f.x,f.z),'lost on return');
    nightCaveIn();
    insist(flood(board(),f.before).d[f.after]===f.width+1,'fell in');
    return {...f,seed:o.seed,elite:go.elite||false};
 }
 return {exercise,glass,material};
`
const src=orig.slice(orig.indexOf("'use strict'")).replace('  return {exercise,material};',add);
vm.compileFunction(src,['require','__dirname','module','exports'])(require,__dirname,mod,mod.exports);
const {api}=mod.exports.loadGame(file);
let count=+process.argv[2]||64,pass=[],skips={};
for(let i=0;i<count;i++){
 const seed=['svecha','luna','sneg','ugol','kamerton'][i]||'glass-'+i,obs=api.glass({seed});
 if(obs.reason)skips[obs.reason]=(skips[obs.reason]||0)+1;else pass.push(obs)
}
console.log({count,passed:pass.length,skips,widths:pass.reduce((s,f)=>(s[f.width]=(s[f.width]||0)+1,s),{}),save:pass.reduce((s,f)=>s+f.old-f.width-1,0)/pass.length,shorter:pass.filter(f=>f.bonus>3).length});
let cracked=0;
for(let i=0;i<Math.min(count,24);i++)if(api.material({seed:i?'oak-'+i:'svecha'}))cracked++;
if(!cracked||!pass.length)throw Error('Missing test targets');
console.log({cracked,memorial:cracked});
