// Produce reproducible paired plans WITHOUT changing the release or seeding its storage.
// node tests/scale.cjs path/to/comparison.json
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),assert=require('node:assert/strict');
const s=fs.readFileSync(process.env.GAME||path.resolve(__dirname,'../index.html'),'utf8');
let body=s.slice(s.indexOf('/* ------ plans ------ */'),s.indexOf('/* ================= Boot'));
const rng='const THREE={Vector4:class{}};'+s.slice(s.indexOf('function hashStr(s)'),s.indexOf('\n',s.indexOf('function mulberry32(a)')));
const expr='large=pick()<.51&&!!p';
assert.equal(body.split(expr).length,2);
body=body.replace(expr,"large=(v=>override?override==='wide':v)(pick()<.51)&&!!p");
const probe=vm.compileFunction(rng+'\n'+body+'\nreturn roadPlan(d);',['W','H','PI','S','map','d','T','override']);
const pos=([x,z])=>Math.round(x)+60*Math.round(z);
function build(d,seed,size,sluice=false){
  const m=new Uint8Array(2160),a=probe(60,36,Math.PI,{seed,cycle:0,depth:d,road:{sluice}},m,d,Math.round,size);
  const entry=pos(a.start),exit=pos(a.end||[43,18]);
  let q=[entry],prev=new Int32Array(2160).fill(-1),route=[];
  prev[entry]=entry;
  for(let n of q)for(let k of [-60,-1,1,60]){
    const j=n+k;if(!m[j]||prev[j]>=0||Math.abs(n%60-j%60)>1)continue;
    q.push(j);prev[j]=n;
  }
  assert.equal(q.length,m.reduce((x,y)=>x+y,0));
  assert(prev[exit]!==-1);
  for(let i=exit;i!==entry;i=prev[i])route.push(i);
  route.push(entry);route.reverse();
  const plan=Array.from(m,(b,n)=>{
    if(!b){const p=a.voids?.[n];return p==='water'?'w':p==='lava'?'l':p?'r':'-'}
    let level=0;
    for(const [x,z,w,h,y,run] of a.lifts||[]){
      const X=n%60+.5-x,Z=(n/60|0)+.5-z;
      level=Math.max(level,y*(1-Math.max(0,-X,-Z,X-w,Z-h)/run));
    }
    return Math.min(9,Math.max(0,Math.round(level*4))).toString();
  }).join('');
  return {entry,exit,route,plan,area:q.length,kind:a.extent?.kind??'fixed',sluice};
}
let atlas={};
for(const seed of ['svecha','sneg','luna','ugol','kamerton']){
  const rows=atlas[seed]={};
  for(let d of [1,2,3,4,6,8,9,10]){
    const a=build(d,seed,'close'),b=build(d,seed,'wide'),base=build(d,seed,'');
    assert.equal(a.kind,'close');assert.equal(b.kind,'wide');
    assert.deepEqual(base,base.kind==='wide'?b:a);assert(b.area>a.area);
    rows[d]={base:base.kind,close:a,wide:b};
    if(d===6)for(let name of ['close','wide']){
      const f=build(d,seed,name,true);
      assert(f.area>rows[d][name].area&&f.route.length<=rows[d][name].route.length);
      rows[d][name+'Open']=f;
    }
  }
  console.log(seed,Object.values(rows).map(r=>[r.close.area,r.wide.area].join('/')).join(' '));
}
if(process.argv[2])fs.writeFileSync(process.argv[2],JSON.stringify(atlas));
