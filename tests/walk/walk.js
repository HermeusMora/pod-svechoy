// Separate artefact for the art director. Never write game slots or open combat.
const Walk=(()=>{
  const width=$('walksize'),water=$('walkwater');
  let drained=false;
  let spawn,scene=1,light=0,d=1,seed='svecha';
  const levels=$('walklevel'),target=$('walkscene'),seeds=$('walkseed'),power=$('walklight'),menu=$('walkmenu'),show=$('walkshow');
  const fuels=[1,.25,0],ends=['Вход','Вид 1','Вид 2','Вид 3','Вид 4','Вид 5','Вид 6','Вид 7'];
  const favorite=[1,1,1,1,2,2,1,2,1,2,1];
  function hide(y){show.hidden=!y;menu.hidden=y;document.activeElement?.blur()}
  function jump(id){
    const P=S.P;scene=id;let c=(id?S.arch.shots[id-1]:null)||spawn;
    [P.x,P.z,P.yaw,P.pitch]=c;
    if(!walkable(T(P.x),T(P.z))||S.propBlock[T(P.z)*W+T(P.x)]){
      const x=T(P.x),z=T(P.z);
      let found=false;
      for(let r=1;r<=4&&!found;r++)for(let j=-r;j<=r&&!found;j++)for(let i=-r;i<=r;i++){
        if(walkable(x+i,z+j)&&!S.propBlock[(z+j)*W+x+i]){P.x=x+i;P.z=z+j;found=true;break}
      }
      if(!found)[P.x,P.z]=spawn;
    }
    target.value=String(id);P.tile=-1;P.candle=fuels[light]*CANDLE_MAX;
    computeFOV();tilesDirty=true;renderer.shadowMap.needsUpdate=true;
    document.activeElement?.blur();
  }
  function load(num,id){
    d=num;levels.value=String(d);seed=seeds.value;
    S=makeState('novice',seed);S.prisonDepth=6;S.nikitaDepth=0;
    width.disabled=d===5||d===7;water.hidden=d!==6;
    nightNewRoad();if(drained)S.road.sluice=true;nightDanielStart();gearStartRun();resetView();applyHeroView();
    S.depth=d-1;
    const prev=nightLeave;
    try{nightLeave=()=>{};nextLevel()}finally{nightLeave=prev}
    frontEnd=false;setMode('play');bobPh=0;
    spawn=[S.P.x,S.P.z,S.P.yaw,S.P.pitch];
    target.replaceChildren();
    for(let i=0;i<=S.arch.shots.length;i++)target.add(new Option(ends[i]||('Вид '+i),String(i)));
    water.textContent=drained?'Закрыть шлюз':'Открыть шлюз';
    jump(Math.min(id??favorite[d],S.arch.shots.length));
    $('walktext').textContent=isTouch?'Идти — слева, осматриваться — справа. Бои и сохранения отключены.':'WASD — идти    ·    Зажми левую кнопку и веди мышью    ·    1–0 — этаж    ·    E — ракурс    ·    H — панель    ·    Без боя';
  }
  function focusWing(dest){
    if(d===6&&dest==='tide'&&S.arch.tide){
      const P=S.P;P.x=9.54;P.z=S.arch.tide.west+.5;P.yaw=-PI/2;P.pitch=-.253;
      P.tile=-1;computeFOV();tilesDirty=true;renderer.shadowMap.needsUpdate=true;
    }else if(dest==='wing'&&S.arch.extent?.kind==='wide'&&[1,2,3,6,8,9].includes(d))jump(S.arch.shots.length);
    else if(dest==='wing'&&S.arch.extent?.kind==='wide'&&[4,10].includes(d)){
      const [x,z,yaw]=d===4?[23,30,-PI/2]:[7,19,-PI/2];
      if(walkable(x,z)&&!S.propBlock[x+z*W]){
        Object.assign(S.P,{x,z,yaw,pitch:-.09,tile:-1});computeFOV();tilesDirty=true;renderer.shadowMap.needsUpdate=true;
      }
    }
  }
  function candle(){light=(light+1)%3;S.P.candle=fuels[light]*CANDLE_MAX;power.textContent='Свеча '+Math.round(fuels[light]*100)+'%';tilesDirty=true;computeFOV();power.blur()}
  function start(){
    document.title='Под свечой · Прогулка';
    THEMES.slice(0,10).forEach(({name},i)=>levels.add(new Option((i+1)+' · '+name,''+(i+1))));
    const q=new URLSearchParams(location.hash.slice(1));
    if(['svecha','luna','sneg','ugol','kamerton'].includes(q.get('seed')))seeds.value=q.get('seed');
    if(['close','wide'].includes(q.get('size')))width.value=q.get('size');
    drained=q.get('open')==='1';
    load(clamp(Math.floor(Number(q.get('d'))||1),1,10),q.has('at')?0:undefined);
    if(q.has('at'))focusWing(q.get('at'));
    width.onchange=()=>{load(d,0);focusWing('wing')};
    water.onclick=()=>{drained=!drained;load(6,0);focusWing('tide')};
    levels.onchange=()=>load(+levels.value);target.onchange=()=>jump(+target.value);
    seeds.onchange=()=>load(d,scene);power.onclick=candle;
    $('walkhide').onclick=()=>hide(true);show.onclick=()=>hide(false);
    window.addEventListener('keydown',e=>{
      if(e.metaKey||e.altKey||e.ctrlKey)return;
      e.stopImmediatePropagation();
      if(e.target.tagName==='SELECT')return;
      if(e.repeat)return;
      if(e.code==='KeyH'||e.code==='Escape')hide(!menu.hidden);
      else if(e.code==='KeyE')jump((scene+1)%(S.arch.shots.length+1));
      else if(e.code==='KeyF')candle();
      else if(/^Digit[0-9]$/.test(e.code))load(+e.code.slice(5)||10);
      else keys.add(e.code);
    },true);
    cv.addEventListener('mousedown',e=>{e.stopImmediatePropagation();if(e.button===0){e.preventDefault();document.activeElement?.blur();drag={x:e.clientX,y:e.clientY,moved:8}}},true);
    document.addEventListener('visibilitychange',()=>keys.clear());
    requestAnimationFrame(frame);
  }
  function step(dt){
    const P=S.P;S.time+=dt;
    nightAnimateWinch();nightUpdateExit(dt);
    const k=x=>Number(keys.has(x));
    P.yaw+=(k('ArrowLeft')-k('ArrowRight'))*2.35*dt;
    const f=Math.max(k('KeyW'),k('ArrowUp'))-Math.max(k('KeyS'),k('ArrowDown'))-(joy.active?joy.y:0),
      r=k('KeyD')-k('KeyA')+(joy.active?joy.x:0),m=Math.hypot(f,r),s=(keys.has('ShiftLeft')?4.7:2.7)/Math.max(1,m);
    const u=Math.sin(P.yaw),v=Math.cos(P.yaw);
    if(m)moveEnt(P,(-u*f+v*r)*s*dt,(-v*f-u*r)*s*dt,PR);
    S.moving=m*s;
    const n=T(P.x)+W*T(P.z);
    if(n!==P.tile||S.fovR!==lightRadius()){computeFOV();P.tile=n;tilesDirty=true}
  }
  return {start,step,large:native=>width.value?width.value==='wide':native};
})();
