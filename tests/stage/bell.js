// Rehearsal only. Two ordinary cellar goblins keep their own health and AI.
// The hero walks up to a real catch, uses the interaction key and inspects
// the debris. In live mode the player decides whether and when to pull.
const bellStudy={
  depth:2,seed:'iron',hero:'novice',duration:5.5,
  start(live){
    const f=windlass.trap(),party=monsters.filter(m=>m.model==='goblin'&&!m.mini&&!m.elite&&!m.jailer).slice(0,2);
    if(!f||party.length<2)throw Error('Missing cellar cast');
    if(typeof monMesh!=='undefined')for(const [m,g] of monMesh)if(!party.includes(m)){
      barGroup.remove(g.userData.bar);levelGroup.remove(g);monMesh.delete(m);
    }
    monsters=party;
    const c=f.catch,p=S.P;
    this.cam=[c.x-.865,c.z+.207,-1.272,.064];
    this.used=false;this.startKills=S.kills;
    [p.x,p.z,p.yaw,p.pitch]=this.cam;
    p.xp=-1000;
    for(let i=0;i<2;++i){
      const m=party[i],x=f.x+5.88-.48*i,z=f.z+(i?1.13:-.92);
      if(!walkable(T(x),T(z)))throw Error('Blocked approach');
      Object.assign(m,{x,z,yaw:Math.atan2(p.x-x,p.z-z),awake:true,lastSeen:S.time,
        tgt:p,stun:live?1.62:.77,flank:i?1:-1,moving:0});
    }
    if(interactTarget()?.kind!=='windlass')throw Error('Unreachable catch');
    return this.cam.slice();
  },
  step(dt,t){
    const p=S.P,a=this.cam;
    const ease=(v,l,h)=>{v=clamp((v-l)/(h-l),0,1);return v*v*(3-2*v)};
    const reach=ease(t,.54,2.14),look=ease(t,.42,1.93),down=ease(t,2.56,3.38),inspect=ease(t,3.96,5.45);
    const x=a[0]+1.13*reach+1.32*inspect,z=a[1]+.378*reach+.24*inspect;
    S.moving=dt>0?hyp(x-p.x,z-p.z)/dt:0;
    moveEnt(p,x-p.x,z-p.z,PR);
    p.yaw=a[2]-.509*look+.057*inspect;
    p.pitch=a[3]+.006*look-.366*down-.24*inspect;
    if(!this.used&&t>=2.441){interact();this.used=true}
    windlass.step(dt);updateMonsters(dt);
  },
  check(){
    const f=windlass.trap(),hits=S.kills-this.startKills;
    return {ok:!!f&&f.age>=windlass.impact&&hits===2,hits,age:f?.age,
      ready:!!f&&f.age<0&&windlass.glint(f),spent:!!f&&f.age>=windlass.impact};
  }
};
