// Pass the *trusted* index.html from experiment/vaults-and-bridges as argument.
// Simulate two builds sharing a single origin. No access to browser storage.
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),assert=require('node:assert/strict');
if(!process.argv[2])throw Error('node tests/imports.cjs /path/to/old/index.html');
const raw=fs.readFileSync(path.join(__dirname,'topology.cjs'),'utf8').replace(/^#!.*$/m,'')
  .replace('    if(fixture.save)reload();','    if(fixture.capture)fixture.capture(phase,{...checkpoint(),sig:signature(),tiles:nightData(map)});if(fixture.save)reload();')
  .replace('  return {exercise,material};',[
    '  function readOld(o,from){',
    '    setRng(mulberry32(178)); ram.clear();const key=from+RUN_KEY,profile=from+META_KEY;',
    '    ram.set(key,o.data);ram.set(profile,o.meta);',
    '    META=JSON.parse(store.get(META_KEY));setMode("play");',
    '    if(!continueRun())throw Error("Could not resume");',
    '    if(signature()!==o.sig||nightData(map)!==o.tiles)throw Error("Changed floor "+S.depth);',
    '    real.nightCheckpoint();',
    '    if(!ram.get("memory01:"+RUN_KEY))throw Error("No copy");',
    '    clearRun();saveMeta();',
    '    if(ram.get(key)!==o.data||ram.get(profile)!==o.meta||readRun())throw Error("Legacy write or resurrection");',
    '  }',
    '  return {exercise,readOld};'
  ].join('\n'));
const M={exports:{}};
vm.compileFunction(raw,['require','__dirname','module','exports'])(require,__dirname,M,M.exports);
const {loadGame}=M.exports,old=loadGame(path.resolve(process.argv[2])),now=loadGame(process.env.GAME||path.join(__dirname,'../index.html'));
const phases=[];
const r=old.api.exercise({seed:'svecha',open:true,both:true,save:true,capture(phase,data){
 now.api.readOld(data,'vault01:'); phases.push(phase);
}});
assert.equal(r.wins,2,JSON.stringify(r.issues));assert.equal(phases.length,27);
console.log('PASS',phases.length,'imports',old.sha256,now.sha256);
