// Private film only. On the first cast, raise the shield early. On the
// second, turn it at the last instant. Both use the game's real input path.
const parryStudy={
  depth:8,seed:'svecha',hero:'guard',duration:6,
  start(live){
    const P=S.P,m=monsters.find(m=>m.model==='necro'&&!m.mini&&!m.elite&&!m.jailer);
    if(!m)throw Error('Missing necromancer on VIII');
    if(typeof monMesh!=='undefined')for(const [mob,g] of monMesh){
      if(mob===m)continue;
      levelGroup.remove(g);barGroup.remove(g.userData.bar);monMesh.delete(mob);
    }
    monsters=[m];S.comp=null;S.idleT=20;S.traps=[];
    Object.assign(P,{x:24.48,z:21.19,yaw:-1.55,pitch:-.057,blocking:false});
    // A fixed firing lane in the touch exercise isolates timing. The
    // necromancer still advances or backs away when the range changes.
    Object.assign(m,{x:29.77,z:21.13,st:{},wind:0,awake:true,tgt:P,lastSeen:S.time,
      flank:live?0:1,strafeT:1.75,cd:live?1.39:.885,sumT:live?80:10,moving:0});
    m.yaw=Math.atan2(P.x-m.x,P.z-m.z);
    const g=typeof monMesh!=='undefined'&&monMesh.get(m);if(g)g.rotation.y=m.yaw;
    Object.assign(this,{m,success:false,hp:m.hp,loss:P.hp,shots:0,prev:null,hold:0,parry:0,hit:0});
    return [P.x,P.z,P.yaw,P.pitch];
  },
  step(dt,t){
    const P=S.P,m=this.m;
    const ease=(a,b)=>{const u=clamp((t-a)/(b-a),0,1);return u*u*(3-2*u)};
    const x=24.48+.65*ease(.04,.77)+1.04*ease(4.53,5.91);
    const z=21.19-.24*ease(.15,.83)+.23*ease(2.33,3.01);
    S.moving=hyp(x-P.x,z-P.z)/dt;moveEnt(P,x-P.x,z-P.z,PR,false);
    const a=Math.atan2(P.x-m.x,P.z-m.z)-P.yaw;
    P.yaw+=Math.atan2(Math.sin(a),Math.cos(a))*Math.min(1,dt*13);
    P.pitch=-.057-.043*ease(.07,.83)+.031*ease(2.32,2.95)-.07*ease(4.25,5.88);
    updateMonsters(dt);
    const p=projectiles.find(o=>o.owner===m&&!o.rebound);
    if(p&&p!==this.prev){this.prev=p;this.shots++;m.cd=this.shots===1?2.36:7;m.strafeT=2.84}
    if(p){
      const till=(hyp(p.x-P.x,p.z-P.z)-PR-.12)/hyp(p.vx,p.vz);
      if(till<(this.shots===1?.39:.12))this.hold=t+.19;
    }
    blockHeld=t<this.hold;
    guardIntent(P);
    updateProjectiles(dt);
    if(!this.parry&&p?.rebound)this.parry=t;
    if(!this.hit&&m.hp<this.hp)this.hit=t;
  },
  check(){
    const dmg=this.hp-this.m.hp;
    if(dmg>0&&rimLight.struck(this.m))this.success=true;
    return {ok:this.success,casts:this.shots,parry:this.parry,hit:this.hit,dmg,chip:this.loss-S.P.hp};
  }
};
