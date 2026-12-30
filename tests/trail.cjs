// Record a real route chosen by the topology solver on floor V, then look for an echo on both returns.
const path=require('node:path'),fs=require('node:fs');
const raw=fs.readFileSync(path.resolve(__dirname,'./topology.cjs'),'utf8').replace(/^#!.*$/m,'')
  .replace("const noop=()=>{}", "function hash3(x,y,z){ const s=Math.sin(x*127.1+y*311.7+z*74.7)*43758.5453; return s-Math.floor(s); } const noop=()=>{}")
  .replace("if(fixture.walk)sweep(route,row.requiresChest?g.canOpen:[]);",`
    if(!S.road.shaft && [1,2,3,5,6,8].includes(d) && (d===5||!up)){
      const v={depth:d,facades:[],goal:-1,ladder:-1,secret:S.secret?id(S.secret):-1};
      for(let n=0;n<N;n++)if(!map[n])for(const [dx,dz] of [[1,0],[0,1],[-1,0],[0,-1]]){
        const x=X(n),z=Z(n),i=n+dx+dz*W;if(!map[i]||!inB(x+dx,z+dz))continue;
        v.facades.push({x:x+.5*dx,z:z+.5*dz,X:x+dx,Z:z+dz,dx,dz,i,s:n});
      }
      const p=S.P, px=p.x,pz=p.z,py=p.yaw,stamp=S.time;
      memoryMount(v);
      const h=v.haunt;
      let first=null,view=0,steps=0;
      for(let j=1;j<route.length;j++){
        const s=route[j],q=route[j-1],yaw=memoryHeading(X(s)-X(q),Z(s)-Z(q));
        for(let l=1;l<=3;l++){
          const x=X(q)+(X(s)-X(q))*l/3,z=Z(q)+(Z(s)-Z(q))*l/3;
          pose(x,z,yaw);
          S.time+=.109;steps++;
          if(h){
            if(steps>14&&(!first||view<3)){
              const o=memoryChoose(h);
              if(o){if(!first)first={kind:o.kind,life:o.life};view++}
            }
          }else if(d===5 && !up) {
            memoryRecord(l===3?'step':'');
            if(j===5 && l===3)memoryRecord('raise');
          }
        }
      }
      pose(px,pz,py);S.time=stamp;
      row.mem={sites:h?.sites.length||0,path:h?.path.length||0,first,view,steps,bytes:S.road.memory?JSON.stringify(S.road.memory).length:0};
    }
    if(fixture.walk)sweep(route,row.requiresChest?g.canOpen:[]);`);
const M={exports:{}};
Function('require','__dirname','module',raw)(require,path.resolve(__dirname,'.'),M);
const {api,sha256}=M.exports.loadGame(process.env.SRC||path.join(__dirname,'../index.html'));
const sums={};
for(let i=0;i<+(process.argv[2]||4);i++){
  const r=api.exercise({seed:i?'trace-'+i:'svecha',cycle:0,open:false,both:true,save:!(i%4),walk:true});
  if(r.issues.some(v=>v.severity==='error')||r.wins!==2)throw Error(JSON.stringify(r.issues));
  if(!i)for(const branch of ['up-5/long','up-5/short']){
    const m=r.rows.find(x=>x.phase===branch)?.mem;
    if(!m||m.first?.kind!=='flame'||!m.path||!m.bytes)throw Error('Empty replay '+branch+JSON.stringify(m));
  }
  for(const row of r.rows){
    const m=row.mem;if(!m)continue;
    const c=sums[row.phase]??={samples:0,sites:0,min:Infinity,seen:0,maxBytes:0,duration:0};
    c.samples++;c.sites+=m.sites;c.min=Math.min(c.min,m.sites||m.path);
    if(m.first){c.seen++;c.duration+=m.first.life}
    c.maxBytes=Math.max(c.maxBytes,m.bytes);
    if(!i)console.log(row.phase,m);
  }
}
console.table(sums);
