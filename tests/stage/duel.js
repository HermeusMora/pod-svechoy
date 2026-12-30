/* Film/inspection only. Install in the test closure before boot, after the
   game has loaded VII, seed kamerton, cycle zero. The caller owns both
   clocks, SFX.tick, syncWorld and camera/rendering. Simulation step 1/60. */
let demoFork=null;
function demoForkStart(){
  const f=tuning.spot(),P=S.P;
  if(!f||f.x!==46||f.z!==13||f.dx!==-1)throw Error('Load VII, kamerton, cycle 0');
  if(f.open){f.open=false;map[f.s]=0;buildLevel()}
  const g=monsters.find(m=>m.model==='golem'&&m.home?.[0]===f.gx&&m.home[1]===f.gz);
  if(!g)throw Error('Load the unplayed stage');
  if(typeof monMesh!=='undefined')for(const [m,o] of monMesh){
    if(m===g){o.userData.walk=null;o.userData.strike=o.userData.bt=o.userData.tail=0;continue}
    levelGroup.remove(o);barGroup.remove(o.userData.bar);monMesh.delete(m);
  }
  monsters=[g];S.comp=null;S.idleT=20;
  Object.assign(P,{x:42.17,z:12.43,yaw:-1.791,pitch:-.112});
  Object.assign(g,{x:44.95,z:14.07,yaw:Math.atan2(P.x-44.95,P.z-14.07),st:{},wind:0,
    awake:true,tgt:P,lastSeen:S.time,flank:-1,cd:0,moving:0});
  if(typeof monMesh!=='undefined'&&monMesh.has(g))monMesh.get(g).rotation.y=g.yaw;
  demoFork={f,g,t:0,wind:-1,impact:-1};
  computeFOV();bfsFrom(T(P.x),T(P.z),dist);dangerDirty=tilesDirty=true;
  return [P.x,P.z,P.yaw,P.pitch];
}
function demoForkTick(dt){
  const c=demoFork,P=S.P,m=c.g;
  c.t+=dt;
  const t=c.t,w=c.wind<0?-1:t-c.wind,b=c.impact<0?-1:t-c.impact;
  const ease=(a,h)=>{const u=clamp((t-a)/(h-a),0,1);return u*u*(3-2*u)};
  const aim=(x,z,tilt)=>{
    const a=Math.atan2(P.x-x,P.z-z)-P.yaw;
    P.yaw+=Math.atan2(Math.sin(a),Math.cos(a))*Math.min(1,dt*11);
    P.pitch+=(tilt-P.pitch)*Math.min(1,dt*9);
  };
  let x=42.17,z=12.43,speed=2.2;
  if(w<0){
    x+=1.95*ease(.24,1.55);z+=.29*ease(.22,1.21);
  }else if(b<.62){
    x=c.sx-1.42*ease(c.wind+.19,c.wind+.81);
    z=c.sz-.77*ease(c.wind+.19,c.wind+.81);speed=3.63;
  }else{
    speed=3.2;
    if(P.x<43.38){x=43.51;z=11.94}
    else if(P.x<44.21){x=44.27;z=13.08}
    else{x=51.44;z=13}
    if(P.x>45.04){x=51.44;z=13}
  }
  const dx=x-P.x,dz=z-P.z,step=Math.min(1,dt*speed/(Math.hypot(dx,dz)||1));
  moveEnt(P,dx*step,dz*step,PR,false);pushOut(P,m.x,m.z,m.r+PR);collide(P,PR);
  S.moving=Math.hypot(dx,dz)*step/dt;
  const tile=T(P.x)+W*T(P.z);
  if(tile!==P.tile){P.tile=tile;computeFOV();bfsFrom(T(P.x),T(P.z),dist);tilesDirty=true}
  updateMonsters(dt);
  if(c.wind<0&&m.wind>0)Object.assign(c,{wind:t,sx:P.x,sz:P.z});
  if(c.impact<0&&c.f.open)c.impact=t;
  if(b<0)aim(.74*m.x+.26*c.f.x,.74*m.z+.26*c.f.z,w>.45?-.166:-.008);
  else if(b<.86)aim(45.46,13.07,-.127);
  else aim(P.x<44.42?44.95:52,13.07,-.092);
  return [P.x,P.z,P.yaw,P.pitch];
}
