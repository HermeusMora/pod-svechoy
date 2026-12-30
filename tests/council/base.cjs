// Compare every proposal against the same crypt, on the same list of seeds.
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const W=60,H=36,N=W*H,dir=[1,-1,W,-W],seeds=['svecha','luna','sneg','ugol',...Array.from({length:60},(_,i)=>'council-'+i)];
function hashStr(s){let h=1779033703^s.length;for(let i=0;i<s.length;i++){h=Math.imul(h^s.charCodeAt(i),3432918353);h=h<<13|h>>>19;}h=Math.imul(h^h>>>16,2246822507);h=Math.imul(h^h>>>13,3266489909);return (h^=h>>>16)>>>0;}
function mulberry32(a){return function(){a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};}
const html=fs.readFileSync(path.resolve(__dirname,'../../index.html'),'utf8');
const source=html.slice(html.indexOf('/* ------ plans ------ */'),html.indexOf('/* ------ core ------ */')),make=vm.compileFunction(source+'\nmap.fill(0);const p=roadPaper(d);if([1,2,3,6,8].includes(d))roadMasonry(p);else roadCathedral(p);return p',['d','W','H','map','PI'])
function field(d=5,seed='svecha'){
  const map=new Uint8Array(N),p=make(d,W,H,map,Math.PI),rnd=mulberry32(hashStr(seed+'/plan/'+d));
  return {d,seed,W,H,map,p,a:p.a,rnd};
}
function walk(m,s,end,skip=-1){
  const n=m.length,dist=new Int32Array(n).fill(-1),q=[],prev=new Int32Array(n).fill(-1);
  if(m[s]){q.push(s);dist[s]=0}
  for(const x of q)for(let k of dir){const i=x+k;if(i!==skip&&m[i]&&dist[i]===-1){dist[i]=dist[x]+1;q.push(i);prev[i]=x}}
  const path=[];
  if(dist[end]>=0)for(let i=end;i!==-1;i=prev[i])path.push(i);
  return {count:q.length,path:path.reverse(),len:dist[end]};
}
function test(name,generate){
 let base=field(),b=base.map,A=base.a,layouts=new Set(),paths=new Set(),changes=0,broken=0,rows=[],damaged=0;
 for(let seed of seeds){
  const it=field(5,seed),{map,a}=it;
  generate(it);
  const start=a.start[1]*W+a.start[0],end=a.end[1]*W+a.end[0];
  const {count,len,path}=walk(map,start,end);
  let cells=0,delta=0,hit=false;
  for(let i=0;i<N;i++){
    if(map[i])cells++;if(map[i]!==b[i])delta++;
    let x=i%W,z=i/W|0;
    if((!x||!z||x===W-1||z===H-1)&&map[i])hit=true;
    if(x>=21&&x<=40&&z>=10&&z<=24&&map[i]!==b[i])hit=true;
  }
  for(const r of a.rooms)if(!r.pillars)for(let x=r.x;x<r.x+r.w;x++)for(let z=r.y;z<r.y+r.h;z++)if(!map[z*W+x])hit=true;
  if(count!==cells||len<1)broken++;
  if(hit)damaged++;
  layouts.add(map.join('')); paths.add(path.join('/'));changes+=delta;
  if(rows.length<4)rows.push({seed,bits:Array.from(map).join(''),path,len,delta,start,end});
 }
 const stats={name,n:seeds.length,unique:layouts.size,paths:paths.size,mean:Math.round(changes*10/seeds.length)/10,broken,damaged};
 console.log(JSON.stringify(stats));
 if(broken||damaged)process.exitCode=1;
 if(process.env.REPORT)fs.writeFileSync(path.join(process.env.REPORT,name+'.json'),JSON.stringify({stats,base:b.join(''),rows}));
}
module.exports={field,walk,test,seeds};
if(require.main===module)for(const name of ['lead','figures','stoneworks','foley']){
 const result=require('./'+name+'/candidate.cjs');
 test(name,result);
}
