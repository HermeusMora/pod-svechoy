#!/usr/bin/env node
'use strict';
/*
 * Offline topology audit for Под свечой. No browser, npm modules or network.
 * node tests/topology.cjs 64 --game index.html --both
 * node tests/topology.cjs --seed svecha --stress --save-every 1 --walk --trace
 * Run only against a trusted game copy. No hooks or writes to the HTML.
 */
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const crypto=require('node:crypto'),{performance}=require('node:perf_hooks');
const root=path.resolve(__dirname,'..');
function between(src,left,right) {
  const a=src.indexOf(left),b=src.indexOf(right,a+left.length);
  if(a<0||b<0) throw Error('Game anchors changed: '+left+' / '+right);
  return src.slice(a,b);
}
// Preserve the actual generation/occupancy/collision, interactions, progression,
// and v2 save/load functions. Only renderer, controls and DOM are bypassed.
// Compilation runs once in a private closure. Game storage and random state
// are detached even when this file is required by another Node test suite.
function loadGame(file){
  const html=fs.readFileSync(file,'utf8');
  const body=[
    between(html,'const W = ','/* ================= 3D: renderer & scene'),
    between(html,'const PROP_SETS =','function buildProps('),
    between(html,'function releasePrisoner(join)','/* ---------- companions: how'),
    between(html,'const RUN_KEY =','// ---- the title screen:'),
    between(html,'let nightHistory =','/* ------ foley ------ */'),
    html.includes('/* ------ plans ------ */')?between(html,'/* ------ plans ------ */','/* ================= Boot'):''
  ].join('\n');
  const source=[
    "'use strict';",prelude(),body,
    'setMode=m=>{mode=m};fadeIn=showThemeTitle=noop;SFX.p=FX;',
    'return ('+engine.toString()+')();'
  ].join('\n');
  const localMath=Object.create(Math);
  let rand=()=>.537;
  localMath.random=()=>rand();
  const api=vm.compileFunction(source,['Math','setRng'],{filename:path.basename(file)+'.topology.js'})(localMath,f=>{rand=f});
  return {api,sha256:crypto.createHash('sha256').update(html).digest('hex')};
}
function prelude(){
  return `
    const ram=new Map(),localStorage={
      getItem:key=>ram.get(key)??null,setItem:(key,v)=>ram.set(key,String(v)),removeItem:key=>ram.delete(key)
    };
    const noop=()=>{},setTimeout=noop,clearTimeout=noop;
    const window={matchMedia:()=>({matches:false})},navigator={userAgent:'Node'};
    const document={addEventListener:noop,createElement:()=>({style:{},setAttribute:noop})};
    const $=()=>({classList:{add:noop,remove:noop},prepend:noop,focus:noop,querySelector:()=>({append:b=>qaButtons.push(b)})}),nar=s=>s, talk=o=>{qaDialog=o};
    let qaDialog=null,confirmBack=null,qaButtons=[];
    const PI=Math.PI,wallList=[],FX=new Proxy({},{get:()=>noop});
    const THREE={Vector4:class{},Vector3:class{},Color:class{}},candleLight={position:null};
    const buildLevel=noop,resetView=noop,applyHeroView=noop,refresh=noop;
    const addBlood=noop,addHazardMesh=noop,updateHeld=noop,releaseLock=noop,requestLock=noop;
    const mmss=t=>String(t);
    let tilesDirty=false,shake=0,blockHeld=false;
  `;
}
function engine(){
  const real={nextLevel,nightCheckpoint};
  let fixture;
  nextLevel=function(){
    if(!S.depth && fixture){
      if(fixture.cycle){
        S.cycle=fixture.cycle;
        nightDanielStart();
      }
      if(fixture.prison)S.prisonDepth=fixture.prison;
      if(fixture.rooster)S.nikitaDepth=fixture.rooster;
    }
    return real.nextLevel();
  };
  function start(o){
    fixture=o;
    setRng(mulberry32(hashStr('qa/'+o.seed+'/'+(o.cycle||0)+'/'+(o.variant||0))));
    ram.clear();META=defaultMeta();META.hero=o.hero||'novice';
    if(o.grave)META.grave={depth:o.grave,name:'QA',hero:'novice',gold:12,
      item:{kind:'neck',neck:{id:NECKS[0].id,known:true}}};
    if(o.guarantee) META.nightDaniel={tries:2};
    randomSeed=()=>o.seed;
    nightCheckpoint=o.save?real.nightCheckpoint:noop;
    setMode('play');startRun();
  }
  // Distances below are orthogonal. Traversal does not share the game's
  // flood-fill, which can mark an invalid start cell as reachable.
  const N=W*H, four=[1,-1,W,-W], xy=i=>[i%W,(i/W)|0], id=nightIndex;
  const idx=(x,z)=>T(z)*W+T(x), X=i=>i%W, Z=i=>(i/W)|0;
  let result,phase,row,old,branch;
  function issue(code,detail,hard=true){
    result.issues.push({severity:hard?'error':'warning',phase,code,detail});
  }
  const warn=(code,detail)=>issue(code,detail,false);
  function requireIt(ok,code,detail){
    if(!ok){issue(code,detail);throw new Error('invariant');}
  }
  function board(){
    const b=new Uint8Array(N);
    for(let i=0;i<N;i++)b[i]=+(map[i]===1&&!S.propBlock[i]);
    if(stairs)b[id(stairs)]=0;
    for(const [i,g] of S.gates)if(!g.open)b[i]=0;
    if(S.prison&&!S.prison.open)b[id(S.prison)]=0;
    return b;
  }
  function flood(b,start){
    const from=new Int32Array(N).fill(-1),q=new Int32Array(N),d=new Int32Array(N).fill(-1);
    let count=0;
    if(b[start]){q[count++]=from[start]=start;d[start]=0;}
    for(let p=0;p<count;p++){
      const i=q[p];
      for(const delta of four){
        const j=i+delta;
        if(!b[j]||d[j]>=0||(delta===1&&X(j)===0)||(delta===-1&&X(i)===0))continue;
        d[j]=d[i]+1;from[j]=i;q[count++]=j;
      }
    }
    function route(j){
      if(!(d[j]>=0))return [];
      const a=[j];while(j!==start)a.push(j=from[j]);return a.reverse();
    }
    return {start,d,count,route,b,has:i=>d[i]>=0};
  }
  // An unlooted chest can be opened from the following frontier. Prove that
  // access before ever treating a chest as passable. The merchant and altar
  // physically push the player away despite walkable(x,z) returning true.
  function physical(b,start){
    b=b.slice();
    if(S.merchant)b[id(S.merchant)]=0;
    if(S.altar)b[id(S.altar)]=0;
    const pending=chests.filter(c=>b[id(c)]),canOpen=[];
    for(const c of pending)b[id(c)]=0;
    const direct=flood(b,start);
    let g=direct;
    for(;;){
      let changed=false;
      for(const c of pending)if(!b[id(c)]&&four.some(delta=>g.has(id(c)+delta))){
        b[id(c)]=1;canOpen.push(c);changed=true;
      }
      if(!changed)break;
      g=flood(b,start);
    }
    g.direct=direct;g.canOpen=canOpen;
    return g;
  }
  function pose(x,z,yaw=0){S.P.x=x;S.P.z=z;S.P.yaw=yaw;}
  function settle(e,exclude=[]){
    for(const c of chests)if(!exclude.includes(c))pushOut(e,c.x,c.z,PR+.3);
    if(S.merchant)pushOut(e,S.merchant.x,S.merchant.z,PR+.3);
    if(S.altar)pushOut(e,S.altar.x,S.altar.z,PR+.42);
    collide(e,PR);
  }
  function sweep(route,opened){
    if(!route.length)return;
    const e={x:X(route[0]),z:Z(route[0])};
    for(let k=1;k<route.length;k++){
      const i=route[k],j=route[k-1],dx=(X(i)-X(j))/8,dz=(Z(i)-Z(j))/8;
      for(let t=0;t<8;t++){moveEnt(e,dx,dz,PR);settle(e,opened);}
      if(hyp(e.x-X(i),e.z-Z(i))>.001){
        issue('collision-stops-route',{from:xy(j),to:xy(i),stop:[e.x,e.z]});break;
      }
    }
  }
  // Look for a real interaction, including fractional positions near corners.
  // Never stand inside an object or outside the component being audited.
  function target(g,o,kind,match=()=>true){
    const P=S.P, px=P.x,pz=P.z,py=P.yaw;
    const x0=o.x,z0=o.z??o.y;
    const kinds=Array.isArray(kind)?kind:[kind];
    try{
      for(const step of [1,.25]){
        for(let z=T(z0)-2;z<=T(z0)+2;z+=step)for(let x=T(x0)-2;x<=T(x0)+2;x+=step){
          if(!g.has(idx(x,z))||hyp(x-x0,z-z0)>1.85)continue;
          const e={x,z};settle(e);
          if(hyp(e.x-x,e.z-z)>1e-5)continue;
          pose(x,z,Math.atan2(x-x0,z-z0));
          const t=interactTarget();
          if(t&&kinds.includes(t.kind)&&match(t))return [x,z,P.yaw];
        }
      }
      return null;
    }finally{pose(px,pz,py);}
  }
  function press(g,o,kind,match,required=true){
    const spot=target(g,o,kind,match);
    if(required)requireIt(spot,'no-interaction',{kind,at:xy(id(o))});
    if(!spot)return false;
    pose(...spot);interact();return true;
  }
  function choose(n){
    requireIt(qaButtons[n]?.onclick,'missing-choice',n);
    qaButtons[n].onclick();qaButtons=[];
  }
  function checkArchitecture(g){
    const a=S.arch;
    if(S.road.shaft){
      if(a)issue('stale-plan-in-shaft',a.d);
      for(const x of [25,26,34,35])for(let z=14;z<=22;z++)
        if(!g.has(idx(x,z)))issue('shaft-catwalk',[x,z]);
      for(let x=27;x<=33;x++)for(let z=14;z<=22;z++)
        if(map[idx(x,z)])issue('shaft-hole-covered',[x,z]);
      return;
    }
    if(!a){
      if(typeof roadPlan==='function'&&!fixture.legacy)issue('no-plan',S.depth);
      return;
    }
    if(a.d!==S.depth||idx(...a.start)!==id(S.road.entry)||stairs&&(!a.end||idx(...a.end)!==id(stairs)))
      issue('plan-mismatch',{plan:[a.d,a.start,a.end],actual:[S.depth,S.road.entry,stairs]});
    for(const [s,k] of Object.entries(a.voids)){
      const i=Number(s);
      if(!Number.isInteger(i)||i<0||i>=N||map[i]||S.propBlock[i]||walkable(...xy(i))||!solidTile(...xy(i)))
        issue('breach-into-void',{at:xy(i),kind:k});
    }
    row.cameras=a.shots?.length||0;
    for(const p of a.shots||[]){
      const [x,z]=p,i=idx(x,z);
      if(!p.every(Number.isFinite)||!inB(T(x),T(z))||!map[i]){issue('camera-in-solid',p);continue;}
      const e={x,z};settle(e);
      if(!g.has(i)||hyp(x-e.x,z-e.z)>.001){
        row.occludedShots=(row.occludedShots||0)+1;
        issue('blocked-camera',{point:p,displaced:[e.x,e.z]});
      }
      if(!S.road.up&&monsters.some(m=>hyp(m.x-x,m.z-z)<.33))warn('foe-on-camera',p);
      if(typeof roadHeight==='function'&&!Number.isFinite(roadHeight(x,z)))issue('camera-height',p);
    }
    if(!S.road.up)for(const sp of S.special)if(sp.r?.pillars&&!sp.r.nave)warn('special-in-hall',sp.kind);
    for(const t of S.traps)if(t.kind==='darts'&&a.voids[idx(t.x+t.wx,t.z+t.wy)])
      issue('dart-in-void',[t.x,t.z]);
    row.voids=Object.keys(a.voids).length;
  }
  function checkYard(g){
    const y=S.nightYard;
    if(!y){(S.arch?issue:warn)('no-yard',S.road.entry);return;}
    const at=nightYardIndex(y),{mx,mz}=y;
    for(let x=mx-1;x<=mx+2;x++)for(let z=mz-2;z<=mz+2;z++){
      const i=at(x,z),inside=x>=mx&&x<=mx+1&&Math.abs(z-mz)<2;
      if(inside?map[i]:!g.has(i))issue(inside?'memorial-hole':'memorial-flank',xy(i));
    }
    for(const [x,z,t] of y.plots){
      const i=at(x,z);
      if(!map[i]||!S.propBlock[i]||g.has(i))issue('yard-plot-mismatch',{t,at:xy(i)});
    }
    for(const z of y.fence)if(map[at(45,z)])issue('fence-hole',xy(at(45,z)));
    if(!g.has(at(54,20)))issue('chapel-step',xy(at(54,20)));
    row.trees=y.plots.filter(p=>p[2]==='tree').length;
  }
  function checkSecondary(g){
    const d=S.depth,up=S.road.up;
    if(S.road.shaft)return;
    if(!up){
      const grave=META.grave?.depth===d&&!S.cycle;
      if(d%3===0&&!S.merchant)issue('no-merchant');
      if([2,5,8].includes(d)&&!S.altar)issue('no-altar');
      if(d===S.prisonDepth&&!S.prison)issue('no-prison');
      if(d===S.nikitaDepth&&!S.nikita&&!S.rooster)issue('no-rooster');
      if(grave&&!S.special.some(sp=>sp.kind==='crypt'))issue('no-grave');
      if(d>1&&d<MAXD){
        if(!S.secret)(S.arch?issue:warn)('no-secret');
        if(!S.theme.cave&&!S.special.length)(S.arch?issue:warn)('no-special');
      }
    }
    for(const [k,o] of [['rooster',S.rooster],['shop',S.merchant],['altar',S.altar],['cell',S.prison]]){
      if(!o||o.used||o.open)continue;
      if(!target(g,o,k))issue('unreachable-'+k,xy(id(o)));
      if(k==='rooster'&&!g.has(id(o)))issue('rooster-in-solid',xy(id(o)));
      if(k!=='rooster'&&!four.some(di=>g.has(id(o)+di)))issue('no-approach-'+k,xy(id(o)));
    }
    for(const sp of S.special){
      const {kind,r,act}=sp;
      if(!up){
        if(['library','chapel','crypt'].includes(kind)&&!act)
          (S.arch||kind==='crypt'?issue:warn)('missing-action-'+kind,r);
        if(kind==='chapel'&&!sp.statue)warn('missing-statue',r);
        if(kind==='torture'){
          if(!sp.maiden)warn('missing-maiden',r);
          else if(!g.has(idx(sp.maiden.fx,sp.maiden.fz)))warn('maiden-inaccessible',[sp.maiden.fx,sp.maiden.fz]);
          if(!sp.jail&&!items.some(i=>['neck','ring'].includes(i.kind)&&inRoom(r,T(i.x),T(i.z))))
            warn('missing-torture-prize',r);
        }
      }
      if(act&&!act.used&&!(kind==='crypt'&&!META.grave)&&!target(g,act,'special',t=>t.sp===sp))
        (S.arch||kind==='crypt'?issue:warn)('unreachable-action-'+kind,act);
    }
    if(S.prison&&!S.prison.open&&!S.P.cellKey&&!monsters.some(m=>m.jailer)&&!items.some(i=>i.kind==='cellkey'))
      issue('no-cell-key');
    for(const m of monsters){
      if(!g.has(id(m))){
        const critical=m.mini||m.boss||m.boundToExit||m.jailer;
        (critical?issue:warn)('unreachable-'+(m.boss?'boss':m.boundToExit?'master':m.mini?'champion':m.jailer?'jailer':'enemy'),
          {at:xy(id(m)),model:m.model});
      }
    }
    if(S.comp&&!g.has(id(S.comp)))warn('companion-in-solid',xy(id(S.comp)));
  }
  // Compare the floor as built with a copy that has only legitimate locks
  // removed. Hidden cells are not disconnected regions unless still isolated.
  function checkRooms(b,g){
    const s=S.secret,wall=s?id(s):-1;
    const gates=[...S.gates].filter(([,v])=>!v.arena&&!v.open);
    const opened=b.slice();
    for(const [i] of gates)opened[i]=1;
    if(s&&!s.open)opened[wall]=1;
    const all=flood(opened,g.start);
    const lost=[];
    for(let i=0;i<N;i++)if(opened[i]&&!all.has(i))lost.push(i);
    if(lost.length)issue('isolated-ground',{count:lost.length,at:lost.slice(0,5).map(xy)});
    if(s&&!s.open){
      const front=idx(s.fx,s.fy);
      if(map[wall]||S.arch?.voids?.[wall]||Math.abs(s.x-s.fx)+Math.abs(s.y-s.fy)!==1)
        issue('invalid-secret-wall',s);
      if(!g.has(front))issue('secret-front-blocked',s);
      if(S.arch&&(!S.reserved.has(front)||!S.reserved.has(wall)||roadSoftWall(wall)))
        issue('unprotected-secret',s);
      if(S.arch&&!S.road.up&&g.d[front]<6)issue('secret-at-entry',s);
      const cache=chests.find(c=>c.cache);
      if(!cache||g.has(id(cache))||!all.has(id(cache)))issue('cache-lock',s);
    }
    if(gates.length){
      if(!S.treasury)issue('orphan-gate');
      if(!gates.some(([,o])=>target(g,o,['gate','locked'])))issue('unreachable-gate',gates);
      if(!monsters.some(m=>m.mini)&&!items.some(o=>o.kind==='key')&&!S.P.keys)issue('no-vault-key');
      const prize=chests.filter(c=>c.treasure);
      if(prize.length!==2||prize.some(c=>g.has(id(c))||!all.has(id(c))))issue('vault-lock',prize);
    }
    const full=physical(opened,g.start);
    const stuck=[];
    for(let i=0;i<N;i++)if(full.b[i]&&!full.has(i))stuck.push(i);
    if(stuck.length&&!lost.length)warn('fixture-cuts-floor',{count:stuck.length,at:stuck.slice(0,5).map(xy)});
    for(const c of chests){
      if(!full.canOpen.includes(c))issue('inaccessible-chest',c);
      else {
        // The visibility graph above assumes the door has already been
        // unlocked. Mirror that state for the input/physics query, then
        // put the gate back for the actual key and traversal tests.
        const unlock=c.treasure?gates:[];
        try{
          for(const [,door] of unlock)door.open=true;
          if(!target(full,c,'chest',t=>t.c===c))warn('chest-priority',c);
        }finally{for(const [,door] of unlock)door.open=false;}
      }
    }
    for(const it of items){
      if(!full.has(id(it))&&![1,-1,W,-W].some(dx=>full.has(id(it)+dx)&&
          hyp(X(id(it)+dx)-it.x,Z(id(it)+dx)-it.z)<.75))
        (['key','cellkey','amulet'].includes(it.kind)?issue:warn)('item-in-solid',{kind:it.kind,at:[it.x,it.z]});
      if(!S.road.up&&['note','ring','neck','relic'].includes(it.kind)&&!target(full,it,it.kind==='note'?'note':'gear',t=>t.it===it))
        warn('occluded-'+it.kind,[it.x,it.z]);
    }
  }
  function checkFloor(){
    const d=S.depth,road=S.road,up=road.up;
    phase=(road.shaft?'shaft':(up?'up-':'down-')+d)+(branch?'/'+branch:'');
    if(fixture.mutate)fixture.mutate({phase,S,map,stairs,monsters,items,chests});
    if(fixture.save)reload();
    const start=id(S.P),b=board(),base=flood(b,start),g=physical(b,start);
    row={phase,d,up,shaft:road.shaft,area:map.reduce((a,t)=>a+t,0),open:base.count,
      physical:g.count,props:S.props.length,hazards:hazards.length,foes:monsters.length,
      vault:!!S.treasury,altar:!!S.altar,merchant:!!S.merchant,prison:!!S.prison,rooster:!!S.rooster,
      secret:!!S.secret,seal:nightBlocked(),special:S.special.map(sp=>sp.kind),falls:road.falls.length,cuts:road.cuts.length,
      echo:monsters.filter(m=>m.echo).length};
    result.rows.push(row);
    requireIt(base.has(start)&&g.has(start),'invalid-arrival',xy(start));
    requireIt(map.length===N&&S.propBlock.length===N,'map-size');
    const dd=bfsFrom(X(start),Z(start),new Int32Array(N));
    for(let i=0;i<N;i++){
      if((!X(i)||X(i)===W-1||!Z(i)||Z(i)===H-1)&&map[i])issue('open-boundary',xy(i));
      if(map[i]>1||S.propBlock[i]>1)issue('nonbinary-map',xy(i));
      if(base.has(i)!==(dd[i]<9999)){issue('engine-bfs-disagreement',xy(i));break;}
    }
    if(fixture.wheel){
      if(d===3&&!up){
        const o=S.arch?.sluice;
        requireIt(!!o,'missing-wheel');
        const oldpose=[S.P.x,S.P.z,S.P.yaw];
        for(const sign of [-1,1]){
          const v=target(g,{x:o.x+1.18*sign,z:o.z},'sluice');
          requireIt(v,'no-wheel-target',sign);
          pose(...v);
          requireIt(interactTarget()?.kind==='sluice','bad-wheel-side');
        }
        interact();
        requireIt(S.road.sluice&&interactTarget()?.kind!=='sluice','no-valve-lock');
        pose(...oldpose);
      }
      if(d>3||up)requireIt(S.road?.sluice,'sluice-forgotten');
      if(d===6&&!road.shaft){
        const t=S.arch?.tide;
        requireIt(t?.open&&t.cells.length>=15,'missing-ebb',t);
        for(const i of t.route)requireIt(g.has(i)&&map[i]===1&&!S.arch.voids[i]&&S.reserved.has(i),'bridge-cut-off',{pt:xy(i)});
        const nodes=[];
        for(let x=10;x<=25;x++)nodes.push(idx(x,t.west));
        if(fixture.walk)sweep(nodes,[]);
        for(let x=35;x<=49;x++)requireIt(g.has(idx(x,t.east)),'east-cut-off',{x});
      }
      if(d===3&&up){
        const oldpose=[S.P.x,S.P.z,S.P.yaw];
        pose(40.2,11.5,-Math.PI/2);
        requireIt(!memValveTarget(),'rearmed-on-return');
        pose(...oldpose);
      }
    }
    checkArchitecture(g);
    if(d===1)checkYard(g);
    checkSecondary(g);
    checkRooms(b,g);
    const goal=up?road.entry:d===MAXD?monsters.find(m=>m.boss):stairs;
    requireIt(goal,'missing-route-goal');
    const near=!up&&d<MAXD;
    if(near)requireIt(map[id(stairs)]===1&&!walkable(stairs.x,stairs.y),'invalid-stair',stairs);
    const candidates=near?four.map(delta=>id(goal)+delta):[id(goal)];
    const nearest=h=>candidates.filter(h.has).sort((a,b)=>h.d[a]-h.d[b])[0];
    const end=nearest(g.direct)??nearest(g);
    requireIt(end!==undefined,'no-physical-route',{start:xy(start),goal:xy(id(goal))});
    const route=(g.direct.has(end)?g.direct:g).route(end);
    row.requiresChest=!g.direct.has(end);
    row.steps=route.length-1;
    row.engineSteps=nightPath(nightPos(start),goal,near).length-1;
    requireIt(row.engineSteps>=0,'no-engine-route',xy(id(goal)));
    if(fixture.walk)sweep(route,row.requiresChest?g.canOpen:[]);
    if(fixture.trace)Object.assign(row,{start:xy(start),goal:xy(id(goal)),route:route.map(xy),
      fallsAt:road.falls,cutsAt:road.cuts,rooms:S.special,daniel:d===2?S.nightDaniel?.spot:undefined});
    return g;
  }
  function dispatchDaniel(g){
    const d=S.nightDaniel;
    row.daniel=!!d?.spot;
    if(!d?.available)return;
    const a=nightDanielActive();
    requireIt(a,'missing-daniel',d);
    const rear=id(a)+a.dx+a.dz*W;
    if(!g.has(id(a))||map[rear]||S.arch?.voids?.[rear]||S.arch&&typeof roadSoftWall==='function'&&roadSoftWall(rear)||!inB(a.x+a.dx,a.z+a.dz))
      issue('invalid-daniel-wall',a);
    qaDialog=null;press(g,a,'nightDaniel');
    requireIt(qaDialog?.key==='nightDaniel','missing-daniel-dialog');
    const {plot,crypt}=qaDialog.nodes;
    plot().opts.find(o=>o.go==='crypt').act();
    crypt().opts.find(o=>o.go==='safe').act();
    requireIt(d.helped&&!nightDanielActive()&&!META.ach.daniel,'rescue-state',d);
    result.daniel=true;
  }
  function defeat(m){
    if(!m||!monsters.includes(m))return;
    m.hp=0;killMonster(m,'QA');S.picks=0;
  }
  function collectKey(g,k){
    const key=items.find(i=>i.kind===k);
    if(!key){issue('missing-drop-'+k,monsters.filter(m=>m.jailer).map(m=>[m.model,m.small]));return false;}
    if(!g.has(id(key))){issue('unreachable-drop-'+k,xy(id(key)));return false;}
    pose(...xy(id(key)));pickup(key);
    if(items.includes(key))issue('failed-pickup-'+k);
    return true;
  }
  function descent(g){
    const d=S.depth,guard=monsters.filter(m=>m.boundToExit);
    const sealed=[2,5,8].includes(d),open=fixture.open;
    if(sealed){
      requireIt(nightBlocked()&&guard.length===1&&guard[0].mini,'missing-seal',guard.length);
      const m=guard[0];
      if(hyp(m.x-stairs.x,m.z-stairs.y)>7)warn('distant-master',xy(id(m)));
      press(g,stairs,'bound');
      requireIt(S.depth===d&&nightBlocked()&&S.seen.bound,'seal-bypass');
    }else if(nightBlocked()||S.road.seal||guard.length)issue('spurious-seal');
    if(d===2)dispatchDaniel(g);
    if(S.rooster&&open&&target(g,S.rooster,'rooster'))takeRooster();
    if(open&&S.prison){
      for(let i=0;i<3&&monsters.some(m=>m.jailer)&&!S.prison.keyDropped;i++)
        for(const m of monsters.slice())if(m.jailer)defeat(m);
      if(collectKey(g,'cellkey')){
        const t=target(g,S.prison,'cell');
        if(t){pose(...t);releasePrisoner(!S.comp);}
        if(!S.prison.open||S.P.cellKey||!S.comp)issue('prison-release');
        else if(!physical(board(),g.start).has(id(S.prison)))issue('isolated-released-cell',xy(id(S.prison)));
      }
    }
    if(open){
      for(const sp of S.special)if(sp.act&&!sp.act.used){
        const before=items.length;
        if(!press(g,sp.act,'special',t=>t.sp===sp,false)){issue('action-lost-after-rescue',sp.kind);continue;}
        if(!sp.act.used)issue('action-failed',sp.kind);
        if(sp.kind==='crypt'){
          if(META.grave)issue('grave-not-cleared');
          const rewards=items.slice(before),neck=rewards.find(x=>x.kind==='neck');
          if(!neck||!target(g,neck,'gear',t=>t.it===neck))issue('cannot-collect-inheritance',sp.act);
          if(!rewards.some(i=>i.kind==='gold'&&hyp(i.x-S.P.x,i.z-S.P.z)<.55))issue('cannot-collect-grave-gold',sp.act);
        }
      }
    }
    for(const m of monsters.slice())if(m.boundToExit||open&&m.mini)defeat(m);
    if(nightBlocked()){
      warn('master-split',monsters.filter(m=>m.boundToExit).map(m=>m.model));
      for(const m of monsters.slice())if(m.boundToExit)defeat(m);
    }
    requireIt(!nightBlocked(),'seal-stuck');
    if(open&&S.treasury&&collectKey(g,'key')){
      const gate=[...S.gates.values()].find(c=>target(g,c,'gate'));
      if(!gate)issue('gate-ignores-key');
      else {
        const before=S.P.keys;
        press(g,gate,'gate');
        if([...S.gates.values()].some(t=>!t.open)||S.P.keys!==before-1)issue('gate-remains-locked');
      }
    }
    if(open&&S.secret&&!S.secret.open){
      const s=S.secret;
      if(g.has(idx(s.fx,s.fy))){
        pose(s.fx,s.fy,Math.atan2(s.fx-s.x,s.fy-s.y));
        if(!trySecret()||!s.open||!map[id(s)])issue('secret-does-not-open',s);
        const cg=physical(board(),g.start);
        const c=chests.find(c=>c.cache);
        if(!c||!cg.has(id(c))||!press(cg,c,'chest',t=>t.c===c,false)||chests.includes(c))issue('cannot-loot-cache',s);
      }
    }
    if(open&&S.treasury){
      const pg=physical(board(),g.start);
      for(const c of chests.slice())if(c.treasure&&!press(pg,c,'chest',t=>t.c===c,false))warn('cannot-loot-vault-chest',c);
    }
    // A chest on a one-tile passage must be removable from its near side.
    if(row.requiresChest){
      for(const c of g.canOpen)if(chests.includes(c)){
        const cg=physical(board(),g.start);
        if(!press(cg.direct,c,'chest',t=>t.c===c,false)&&c.mimic)revealMimic(c);
      }
      requireIt(four.some(delta=>physical(board(),g.start).direct.has(id(stairs)+delta)),
        'blocked-by-chest',stairs);
    }
    requireIt(target(g,stairs,'stairs'),'no-stair-input',stairs);
    remember();
    press(g,stairs,'stairs');
    requireIt(S.depth===d+1&&!S.over&&nightHistory[d],'failed-descent',S.depth);
  }
  function finishBoss(g){
    const a=S.arena,m=monsters.find(m=>m.boss);
    requireIt(a&&m&&g.has(id(m)),'boss-not-in-arena');
    const gate=S.gates.get(idx(a.gx,a.gy));
    requireIt(gate?.arena&&gate.open&&g.has(id(gate)),'no-arena-gate');
    pose(a.x+1,a.gy);updateArena(.03);
    const sealed=flood(board(),id(S.P));
    requireIt(!gate.open&&a.shut&&!sealed.has(id(S.road.entry))&&sealed.has(id(m)),'arena-leak',a);
    if(S.comp&&!sealed.has(id(S.comp)))issue('companion-locked-out',xy(id(S.comp)));
    defeat(m);
    const amulet=items.find(i=>i.kind==='amulet');
    requireIt(gate.open&&S.bossKilled&&amulet,'no-amulet-or-arena-locked');
    remember();
    press(g,amulet,'decision');choose(1);
    requireIt(nightIsReturning()&&!S.over&&items.includes(amulet),'failed-return-choice');
  }
  // Serialize stable gameplay data only. Sleep/target acquisition/FOV change
  // intentionally on resume, the layout and rewards must stay identical.
  function signature(){
    return JSON.stringify({
      geometry:[S.depth,S.road.entry,stairs,S.arch,S.nightYard,nightData(S.propBlock),[...S.reserved]],
      gates:[...S.gates],objects:[S.merchant,S.altar,S.prison,S.rooster,S.treasury,S.secret,S.special,S.traps,S.props],
      loot:[items,chests],hazards,
      actors:monsters.filter(m=>!m.echo).map(m=>[m.id,m.model,m.x,m.z,m.hp,!!m.mini,!!m.boundToExit,!!m.boss,!!m.jailer])
    },(k,v)=>['seen','found'].includes(k)?undefined:v);
  }
  function remember(){old[S.depth]={map:map.slice(),sig:signature()};}
  function checkReturn(){
    if(S.road.shaft)return;
    const orig=old[S.depth],before=orig.map,changes=new Map();
    if(signature()!==orig.sig){const s=signature();let i=0;while(s[i]===orig.sig[i])i++;issue('changed-floor-state',[orig.sig.slice(i-16,i+30),s.slice(i-16,i+30)]);}
    for(const [pts,v] of [[S.road.falls,0],[S.road.cuts,1]])for(const p of pts){
      const i=id(p);
      if(changes.has(i)||before[i]===v||map[i]!==v)issue('invalid-collapse',p);
      if(S.reserved.has(i)||S.arch?.voids?.[i]||typeof roadSpan==='function'&&roadSpan(i))
        issue('collapse-on-protected-tile',p);
      changes.set(i,v);
    }
    for(let i=0;i<N;i++)if(map[i]!==before[i]&&!changes.has(i)){issue('unnamed-map-change',xy(i));break;}
    if(S.road.falls.length>(S.depth===1?1:2))issue('too-many-falls',S.road.falls.length);
    if(monsters.some(m=>m.boundToExit||m.boss))issue('master-resurrected');
    if(monsters.filter(m=>m.echo).length>1)issue('duplicate-echo');
    if(nightDanielActive())issue('daniel-repeated');
  }
  function checkpoint(){
    real.nightCheckpoint();const data=store.get(RUN_KEY);
    requireIt(data,'no-checkpoint');
    result.saveMax=Math.max(result.saveMax,Buffer.byteLength(data));
    return {data,meta:JSON.stringify(META)};
  }
  function resume(s){
    META=JSON.parse(s.meta);store.set(RUN_KEY,s.data);setMode('play');
    requireIt(continueRun(),'resume-failed');
    result.resumes++;
  }
  function reload(){
    const snap=signature(),tiles=nightData(map),road=nightEncode(S.road),
      story=nightEncode(S.nightDaniel),keys=Object.keys(nightHistory).join(',');
    const data=store.get(RUN_KEY);
    requireIt(data,'floor-not-autosaved');
    result.saveMax=Math.max(result.saveMax,Buffer.byteLength(data));
    resume({data,meta:JSON.stringify(META)});
    requireIt(signature()===snap&&nightData(map)===tiles&&road===nightEncode(S.road)&&
      story===nightEncode(S.nightDaniel)&&keys===Object.keys(nightHistory).join(','),'reload-mismatch');
  }
  function ascend(g,shaft){
    const d=S.depth,expected=d===1?0:S.road.shaft?5:d-1;
    const used=shaft&&d===8;
    press(g,S.road.entry,'ascent');
    if(d===8)choose(used?1:0);
    if(expected){
      requireIt(S.depth===expected&&S.road.shaft===used&&nightIsReturning(),'bad-ascent',
        {expected,actual:S.depth,shaft:S.road.shaft});
      return;
    }
    const last=META.lastRun;
    requireIt(S.over&&last?.won&&last?.back&&last?.depth===MAXD&&!readRun(),'failed-ending',last);
    if(result.daniel){
      requireIt(META.nightDaniel?.pending&&!META.ach.daniel,'daniel-missing-promise');
      enterHub(true);
      requireIt(!META.ach.daniel&&META.nightDaniel.pending,'daniel-preview-award');
      enterHub(false);
      requireIt(META.ach.daniel&&!META.nightDaniel.pending,'daniel-missing-award');
    }
    result.wins++;
  }
  function exercise(o){
    old={};branch='';phase='start';qaButtons=[];qaDialog=null;
    result={seed:o.seed,cycle:o.cycle||0,open:!!o.open,issues:[],rows:[],wins:0,saveMax:0,resumes:0,daniel:false};
    try{
      start(o);
      requireIt(S.seed===o.seed&&S.depth===1&&nightEnabled(),'start-failed');
      result.prison=S.prisonDepth;result.rooster=S.nikitaDepth;
      for(let d=1;d<MAXD;d++)descent(checkFloor());
      finishBoss(checkFloor());
      for(let d=MAXD;d>8;d--){const g=checkFloor();checkReturn();ascend(g,false);}
      const alt=o.both?checkpoint():null;
      for(const shaft of o.both?[false,true]:[!!o.shaft]){
        if(shaft&&alt)resume(alt);
        branch=shaft?'short':'long';
        for(let i=0;i<9;i++){
          const d=S.depth,g=checkFloor();checkReturn();ascend(g,shaft);if(d===1)break;
        }
      }
      requireIt(result.wins===(o.both?2:1),'unfinished');
    }catch(e){if(e.message!=='invariant')issue('exception',String(e.stack||e).split('\n').slice(0,6));}
    return result;
  }
  // Extension points for the small action tests below. No WebGL required.
  function material(o){
    start({...o,save:true});nextLevel();
    const p=S.P,l=S.props.length;
    if(!S.arch)throw Error('Missing floor II');
    const before=S.propBlock.slice();
    let c;
    outer:for(const obj of S.props){
      for(const [a,b] of DIRS.slice(0,4)){
        const x=T(obj.x)+a,z=T(obj.z)+b;
        if(!walkable(x,z))continue;
        pose(x,z,Math.atan2(x-obj.x,z-obj.z));
        if(timber.hit()===obj){c=obj;break outer}
      }
    }
    if(!c)return false;
    const k=idx(c.x,c.z);
    const check=(v,w)=>{if(!v)throw Error(o.seed+' '+w)};
    check(before[k]&&timber.strike()&&S.props.length===l-1&&!S.propBlock[k]&&walkable(...xy(k)),'crate');
    const closed=i=>!!S.propBlock[i];
    check(before.every((v,n)=>n===k||!!v===closed(n)),'stray collision');
    const down=JSON.parse(nightEncode(nightFloor()));
    nextLevel();nightRestore(down);
    check(S.arch.wrack.length===1&&!closed(k)&&S.props.length===l-1&&walkable(...xy(k)),'snapshot');
    S.depth=5;META.lastRun={won:false};memorial.finish(false,true,'QA');
    check(!META.memLost,'retreat');memorial.finish(false,false,'test');
    check(META.memLost?.hero===S.cls&&META.memLost.depth===5,'defeat');
    S.memCarry={...META.memLost};memorial.finish(true,false,'');
    check(!memorial.home()&&!META.memLights,'too soon');
    S.hub=true;META.lastRun.won=true;
    check(memorial.home()&&META.memLights.length===1&&!memorial.home(),'bank');
    return c.t;
  }
  return {exercise,material};
}
function options(argv){
  const opt={count:1,both:false,offset:0,walk:false,cycle:0,saveEvery:0,
    file:process.env.GAME||path.join(root,'index.html')};
  const values={'--game':'file','--seed':'seed','--cycle':'cycle','--offset':'offset','--save-every':'saveEvery',
    '--prison':'prison','--rooster':'rooster','--grave':'grave','--hero':'hero','--prefix':'prefix',
    '--variant':'variant','--report':'report'};
  for(let i=0;i<argv.length;i++){
    const a=argv[i];
    if(/^\d+$/.test(a))opt.count=Number(a);
    else if(values[a]){
      const key=values[a],value=argv[++i];
      if(!value)throw Error('Missing value for '+a);
      opt[key]=['file','seed','hero','prefix','report'].includes(key)?value:Number(value);
    }else if(['wheel','both','walk','short','long','strict','stress','trace','help','guarantee','open','closed','quiet'].includes(a.slice(2)))opt[a.slice(2)]=true;
    else if(/\.html$/i.test(a))opt.file=a;
    else throw Error('Unknown option '+a);
  }
  for(const [k,v] of Object.entries(opt))if(typeof v==='number'&&(!Number.isInteger(v)||v<0))throw Error('Invalid '+k);
  if(!opt.count||opt.seed&&opt.count!==1)throw Error('Use either --seed or a positive run count');
  return opt;
}
function run(opt){
  const start=performance.now(),{api,sha256}=loadGame(opt.file);
  const report={game:path.resolve(opt.file),sha256,options:opt,runs:0,wins:0,visits:0,daniel:0,
    maxBytes:0,resumes:0,errors:0,warnings:0,floors:{},issues:{},runsWithIssues:[],traces:[]};
  const add=(o,k,n=1)=>o[k]=(o[k]||0)+n;
  const minMax=(o,k,n)=>{
    const a=o[k]??=[n,n];
    a[0]=Math.min(a[0],n);a[1]=Math.max(a[1],n);
  };
  for(let i=0;i<opt.count;i++){
    const n=opt.offset+i;
    const o={seed:opt.seed??(n===0&&!opt.prefix?'svecha':(opt.prefix||'yard-')+String(n).padStart(2,'0')),
      variant:opt.variant||0,cycle:opt.cycle,hero:opt.hero,wheel:opt.wheel,walk:opt.walk,trace:opt.trace,
      save:!!opt.saveEvery&&n%opt.saveEvery===0,open:opt.open||(!opt.closed&&n%2===0),
      shaft:opt.short||(!opt.long&&n%4>=2),both:opt.both,
      grave:opt.grave??(opt.stress?2+n%8:0),prison:opt.prison??(opt.stress?4+n%6:0),
      rooster:opt.rooster??(opt.stress?1+n%9:0),guarantee:!!(opt.guarantee||opt.stress)};
    const r=api.exercise(o);add(report,'runs');add(report,'wins',r.wins);add(report,'visits',r.rows.length);
    add(report,'resumes',r.resumes);if(r.daniel)add(report,'daniel');
    report.maxBytes=Math.max(report.maxBytes,r.saveMax);
    if(opt.trace)report.traces.push({input:o,...r});
    if(r.issues.length)report.runsWithIssues.push({input:o,prison:r.prison,rooster:r.rooster,issues:r.issues});
    for(const e of r.issues){
      add(report,e.severity+'s');
      const set=report.issues[e.code]??={severity:e.severity,count:0,phase:{},examples:[]};
      add(set,'count');add(set.phase,e.phase);
      if(set.examples.length<3)set.examples.push({seed:r.seed,phase:e.phase,detail:e.detail});
    }
    for(const f of r.rows){
      const o=report.floors[f.phase.split('/')[0]]??={};
      add(o,'visits');
      for(const k of ['area','open','physical','steps','engineSteps','foes','voids','trees','props','hazards'])
        if(Number.isFinite(f[k]))minMax(o,k,f[k]);
      for(const k of ['vault','prison','merchant','altar','rooster','secret','seal','daniel','requiresChest','echo','falls','cuts','cameras','occludedShots'])
        if(f[k])add(o,k,Number(f[k]));
      for(const k of f.special)add(o,k);
    }
  }
  report.seconds=Number(((performance.now()-start)/1000).toFixed(3));
  if(opt.report||opt.trace){
    const dir=path.join(root,'tmp');fs.mkdirSync(dir,{recursive:true});
    report.output=path.join(dir,path.basename(opt.report||'topology.json'));
    fs.writeFileSync(report.output,JSON.stringify(report,null,2)+'\n');
  }
  return report;
}
module.exports={loadGame,options,run};
if(require.main===module){
  const o=options(process.argv.slice(2));
  if(o.help){
    console.log(`node tests/topology.cjs [count] [--game file.html] [--seed seed | --prefix yard- --offset 0]
  --both                 Fork save on VIII, test the full return and shaft.
  --short | --long       Choose one return. Default alternates in pairs.
  --open | --closed      Visit rooms, open gates and rescue prisoners or leave
                         optional objects intact. Default alternates each run.
  --walk                 Sweep collision radius along an independent route.
  --save-every n         Continue actual floor autosaves on every nth seed.
  --stress               Rotate prison, grave, rooster and guarantee Daniel.
  --prison d --grave d --rooster d --guarantee --hero id --cycle n --variant n
  --trace --report name.json   Store trace or aggregate under tmp/.
  --strict --quiet       Fail on warnings or print compact JSON only.
No game files are modified. Combat is resolved via game death callbacks.
Routes are structural, independent of AI, damage, framerate or player skill.`);
  }else{
    const r=run(o);
    const {runs,wins,visits,daniel,errors,warnings,seconds,resumes,maxBytes,sha256,output}=r;
    console.log(JSON.stringify({runs,wins,visits,daniel,errors,warnings,seconds,resumes,maxBytes,sha256,output}));
    if(!o.quiet)for(const [k,v] of Object.entries(r.issues))console.log(v.severity,k,v.count,JSON.stringify(v.examples[0]));
    process.exitCode=r.errors||o.strict&&r.warnings?1:0;
  }
}
