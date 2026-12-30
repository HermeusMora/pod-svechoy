// Compare the drawn plans before creating the encounter layers.
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const f=process.env.GAME||process.argv[2]||path.resolve(__dirname,'../index.html'),num=+(process.argv[3]||64),s=fs.readFileSync(f,'utf8');
const body=s.slice(s.indexOf('/* ------ plans ------ */'),s.indexOf('/* ================= Boot'));
const rng='const THREE={Vector4:class{}};'+s.slice(s.indexOf('function hashStr(s)'),s.indexOf('\n',s.indexOf('function mulberry32(a)')));
const probe=vm.compileFunction(rng+'\n'+body+'\nreturn roadPlan(d);',['W','H','PI','S','map','d','T'])
const dir=[1,-1,60,-60];
function walk(m,s,end,skip=-1){
  const n=m.length,dist=new Int32Array(n).fill(-1),q=[],prev=new Int32Array(n).fill(-1);
  if(m[s]){q.push(s);dist[s]=0}
  for(const x of q)for(let k of dir){const i=x+k;if(i!==skip&&m[i]&&dist[i]===-1){dist[i]=dist[x]+1;q.push(i);prev[i]=x}}
  const path=[];
  if(dist[end]>=0)for(let i=end;i!==-1;i=prev[i])path.push(i);
  return {count:q.length,path:path.reverse(),len:dist[end]};
}

const records=[],crypto=require('node:crypto'),digest=m=>crypto.createHash('sha256').update(m).digest('hex').slice(0,20);
function position(pt){return Math.round(pt[0])+60*Math.round(pt[1])}
for(let d=1;d<=10;d++){
 let n=0,sizes=[],paths=new Set(),counts=new Set(),range=[],issues=[],lift=0,family={},peak=0,replay=0;
 for(let i=0;i<num;i++){
   const S={seed:['svecha','luna','sneg','ugol'][i]||'profile-'+i,cycle:0,depth:d};
   const map=new Uint8Array(2160),copy=map.slice(),call=m=>probe(60,36,Math.PI,S,m,d,Math.round);
   const a=call(map),b=call(copy);
   if(digest(map)===digest(copy)&&JSON.stringify(a)===JSON.stringify(b))replay++;
   const start=position(a.start),end=position(a.end??[43,18]);
   const p=walk(map,start,end);
   const area=map.reduce((s,n)=>s+n,0);
   if(!p.path.length||area!==p.count)issues.push(S.seed);
   if(a.change?.fallback)n++;
   const name=a.change?.kind||'fixed';family[name]=(family[name]||0)+1;
   peak=Math.max(peak,a.change?.tries??0);
   range.push(p.len);counts.add(digest(map));paths.add(p.path.join('-'));sizes.push(area);
   lift=Math.max(lift,...a.lifts.map(l=>l[4]));
 }
 const r={d,n:num,unique:counts.size,paths:paths.size,replay,broken:issues.length,fallback:n,peak,area:[Math.min(...sizes),Math.max(...sizes)],len:[Math.min(...range),Math.max(...range)],lift,family};
 records.push(r);console.log(JSON.stringify(r));if(issues.length||replay!==num)process.exitCode=1;
}
if(process.env.REPORT)fs.writeFileSync(process.env.REPORT,JSON.stringify(records,null,2));
