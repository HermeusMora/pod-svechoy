// Private demonstration build only. A cue sheet drives the live engine.
const lanternShow=(()=>{
  let now=0,key='',anchor,once=0,tag,skip=false;
  const acts={bell:bellStudy,parry:parryStudy,surface:surfaceStudy,moth:mothStudy};
  const shots={
    crate:[2,2.5,'novice'],shield:[2,2.5,'guard'],valve:[3,4.5,'novice'],ebb:[6,4,'novice'],
    shade:[2,4,'novice'],grasp:[3,4.5,'novice'],trail:[5,5,'guard'],
    niche:[5,3.5,'thief'],hub:[0,2.5,'novice'],fork:[7,6,'novice'],
    steel:[5,3,'novice'],wax:[5,3,'novice']
  };
  for(const [k,q] of Object.entries(acts))shots[k]=[q.depth,q.duration,q.hero];
  const ease=(t,a,b)=>{t=clamp((t-a)/(b-a),0,1);return t*t*(3-2*t)};
  const place=(cam)=>{[S.P.x,S.P.z,S.P.yaw,S.P.pitch]=cam};
  function begin(name,quality='medium',pixels=240,live=false){
    key=name;now=0;once=0;skip=false;
    const [depth,dur,hero]=shots[key],seed=acts[key]?.seed??(key==='fork'?'kamerton':'svecha');
    setMode('play');frontEnd=false;time=4;bobPh=0;
    setPixel(pixels);if(qLevel!==quality)setQuality(quality);
    window.resetAuditRandom?.(245002);
    META=defaultMeta();tag=null;
    if(key==='niche'||key==='hub')META.memLost={hero:'guard',depth:7,killer:'Каменный голем',id:'review'};
    if(key==='hub'){
      META.memPending=META.memLost;META.lastRun={won:true};
      enterHub(false);frontEnd=false;setMode('play');
      anchor=[44.638,17.36,-1.364,-.053];
    }else{
      S=makeState(hero,seed);S.prisonDepth=6;S.nikitaDepth=0;
      nightNewRoad();nightDanielStart();gearStartRun();
      if(key==='ebb')S.road.sluice=true;
      if(key==='steel')S.P.weapon={name:'Двуручный меч',b:7};
      resetView();applyHeroView();
      S.depth=depth-1;
      const leave=nightLeave;nightLeave=()=>{};try{nextLevel()}finally{nightLeave=leave}
      setMode('play');frontEnd=false;
      // Final battle shot is live. Keep the environment studies free of patrols.
      if(key!=='fork'&&!acts[key])monsters.splice(0,monsters.length);
      S.time=4;
      if(acts[key])anchor=acts[key].start(live);
      if(key==='valve')anchor=[39.57,11.50,-PI/2,.095];
      if(key==='ebb')anchor=[9.54,S.arch.tide.west+.5,-PI/2,-.197];
      if(key==='shade'||key==='grasp'){S.P.candle=(key==='shade'?.8:.62)*CANDLE_MAX;const point=memoryPoints().filter(o=>o.kind===key).find(o=>key==='shade'?o.at[0]===18.5&&o.at[1]===17:o.at[0]===31&&o.at[1]===11.5);
        tag=point;anchor=memoryStage(key,0,tag?.i||0,true);
        if(point)anchor=key==='shade'?[15.65,17,-PI*.5,-.04]:[31.85,9.74,2.707854,-.40]}
      if(key==='trail'){S.P.candle=.62*CANDLE_MAX;anchor=demoTrailStart()}
      if(key==='fork')anchor=demoForkStart();
      if(key==='niche'){
        const {x,z,dir}=memorial.spot;
        anchor=[x,z+dir*1.6,dir>0?0:PI,-.082];
      }
      if(key==='steel'||key==='wax')anchor=[25.1,17,-PI*.5,-.025];
      if(key==='shield')anchor=[15.65,17,-PI*.5,-.041];
      if(key==='crate'){
        anchor=null;
        for(const t of ['crate','barrel','barrelOpen','crateOpen'])for(const item of S.props){
          if(t!==item.t||anchor)continue;
          for(const [x,z] of DIRS.slice(0,4)){
            const a=T(item.x),b=T(item.z);
            if(!walkable(a+x,b+z))continue;
            const candidate=[a+x,b+z,Math.atan2(a+x-item.x,b+z-item.z),-.404];
            place(candidate);if(timber.hit()!==item)continue;
            tag={item:{...item},k:W*b+a};anchor=candidate;break;
          }
        }
      }
    }
    if(!anchor||!anchor.every(Number.isFinite))throw Error('Missing position for '+key);
    place(anchor);memoryGrip.reset();S.P.tile=-1;computeFOV();bfsFrom(T(S.P.x),T(S.P.z),dist);
    tilesDirty=true;syncTiles();tilesDirty=false;renderer.shadowMap.needsUpdate=true;
    S.moving=0;S.time=time=4;
    for(let i=0;i<35;i++){updateCamera(.04);stepGrade(.04)}
    syncWorld(.001);updateCamera(0);
    $('themeLbl').classList.remove('on');$('fade').classList.remove('on','out');
    return {key,anchor,tag,duration:dur,depth,seed,onFloor:map[T(S.P.x)+T(S.P.z)*W],walk:walkable(T(S.P.x),T(S.P.z)),extent:S.arch?.extent?.kind};
  }
  function step(dt){
    const t=now+=dt,P=S.P,a=anchor;S.time+=dt;time+=dt;
    if(acts[key])return acts[key].step(dt,t);
    P.atkCd=Math.max(0,P.atkCd-dt);
    switch(key){
      case 'crate':{
        if(t>=.50&&!once){once=1;playerAttack()}
        P.pitch=a[3]-.29*ease(t,.57,1.31)+.146*ease(t,1.77,2.3);
        const f=ease(t,1.27,2.35);
        if(t>1.27){const prev=ease(t-dt,1.27,2.35);moveEnt(P,-Math.sin(P.yaw)*(f-prev)*.79,-Math.cos(P.yaw)*(f-prev)*.79,PR);S.moving=.79*(f-prev)/dt}
        break;
      }
      case 'shield':
        P.blocking=t>.44&&t<1.78;
        if(!once&&t>=1.05){once=1;memoryGrip.bash(true);SFX.p.parry()}
        P.yaw=a[2]+.16*Math.sin(t*2.35);break;
      case 'valve':
        if(t>=.375&&!once){once=1;interact()}
        P.pitch=a[3]-.143*ease(t,2.6,4.35);P.yaw=a[2]+.037*Math.sin(t*.86);break;
      case 'ebb':{
        const f=ease(t,1.7,4.11),v=ease(t-dt,1.7,4.11);
        P.x=a[0]+.98*ease(t,.35,1.51)+2.87*f;P.pitch=a[3]-.194*ease(t,.32,1.55)+.301*f;P.yaw=a[2]+.096*Math.sin(PI*t/4);
        S.moving=2.16*(f-v)/dt;break;
      }
      case 'shade':case 'grasp':
        memoryStage(key,t,tag?.i||0,true);P.yaw=a[2]+.046*Math.sin(t*1.47+.4);break;
      case 'niche':
        if(t>=1.35&&!once){once=1;interact()}
        P.z=a[1]-.302*ease(t,0,1.1)*Math.cos(P.yaw);
        P.pitch=a[3]-.052*ease(t,.77,1.74)+.055*ease(t,2.29,3.41);break;
      case 'hub':{
        const f=ease(t,0,2.47);
        P.z=a[1]-.36*f;P.x=a[0]+.31*f;P.yaw=a[2]+(-PI*.5-a[2])*f;break;
      }
      case 'wax': P.candle=CANDLE_MAX*(1-ease(t,0,1.7)+ease(t,2.23,2.28)); P.yaw=a[2]+.32*Math.sin(t*1.7);break;
      case 'steel':
        if(once===0&&t>.458||once===1&&t>1.34||once===2&&t>2.3){once++;playerAttack()}
        P.yaw=a[2]-.26*Math.sin(t*2);break;
      case 'fork':demoForkTick(dt);break;
      case 'trail':demoTrailTick(dt);break;
    }
  }
  function frame(dt){
    if(dt>0){
      const n=Math.max(1,Math.ceil(dt*60-.00001));
      for(let i=0;i<n;++i)step(dt/n);
    }
    const P=S.P, tile=T(P.z)*W+T(P.x);
    if(tile!==P.tile||S.fovR!==lightRadius()){computeFOV();P.tile=tile;tilesDirty=true}
    if(tilesDirty){syncTiles();tilesDirty=false}
    window.resetAuditRandom?.(49212+Math.round(now*30));
    syncWorld(dt);updateCamera(dt);stepGrade(dt);updateDust(dt);
    if(++frameNo%QUAL[qLevel].every===0)renderer.shadowMap.needsUpdate=true;
    const check=acts[key]?acts[key].check():key==='crate'?S.arch.wrack?.length:key==='niche'?S.memCarry?.hero:key==='valve'?S.road.sluice:key==='ebb'?vault?.ebb?.level:key==='fork'?!!tuning.spot()?.open:key==='trail'?S.road.up:key==='hub'?META.memLights?.length:null;
    return {cam:[P.x,P.z,P.yaw,P.pitch],t:now,check,free:walkable(T(P.x),T(P.z))};
  }
  return {begin,frame,shots};
})();
