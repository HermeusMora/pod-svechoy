/* Private rehearsal only. Inject after patch.py inside the game closure.
   In V on svecha, call demoTrailStart() after building the level once.
   On each frame set S.time, call demoTrailTick(dt), then syncWorld(dt).
   Keep the returned camera or ease past it by 20 cm. Duration 4.65 s. */
let demoTrail=null;
function demoTrailStart(){
  if(S.depth!==5||!S.arch||S.road.up)throw Error('Start on the descent, in V');
  const P=S.P,stamp=S.time,guard=S.cls==='guard',step=.016666666666666666;
  const X=19.75,Z=17,cam=[27.37,17.04,Math.PI*.5,-.076];
  P.x=X;P.z=Z;P.yaw=-Math.PI*.5;P.blocking=false;
  delete S.road.memory;
  memoryRecord();
  let acc=0;
  // A real traverse of the nave under the central arch. Hold up the
  // shield at the threshold. On other heroes use their own weapon.
  for(let n=1;n<264;n++){
    S.time=stamp+n*step;
    const advance=n<87 || n>=144;
    if(n===93){
      if(guard){P.blocking=true;memoryRecord('raise')}
      else memoryRecord('swing');
    }
    if(n===132&&guard){P.blocking=false;memoryRecord('lower')}
    P.yaw=-Math.PI*.5+(n>=87&&n<144?.39*Math.sin(PI*(n-87)/57):0);
    const prev=P.x;
    if(advance)moveEnt(P,2.25*step,0,PR);
    acc+=P.x-prev;
    if(acc>.95){memoryRecord('step');acc=0}
    else memoryRecord();
  }
  if(P.x<27)throw Error('Nave route blocked at '+P.x);
  // Run the same detachment and restoration as an actual ascent. Do not
  // write a checkpoint or construct an imaginary history of other floors.
  nightLeave();S.road.up=true;S.road.seal=false;
  nightRestore(nightHistory[5]);delete nightHistory[5];
  S.time=stamp;[P.x,P.z,P.yaw,P.pitch]=cam;P.blocking=false;
  nightRefresh(false);
  const h=vault.haunt,tail=h.path.length-1,head=h.path[0];
  const event={kind:'flame',i:0,cursor:0,end:tail,x:head.x,z:head.z,
    life:h.path[tail].t-head.t+.43,last:-.02};
  h.spent=true;h.live=event;h.born=S.time;h.fade=null;
  demoTrail={elapsed:0,h,cam};
  return cam.slice();
}
function demoTrailTick(dt){
  if(!demoTrail||demoTrail.h!==vault?.haunt)return;
  const a=demoTrail;a.h.born=S.time-a.elapsed;
  a.elapsed+=Math.max(0,dt||0);
  return a.cam.slice();
}
