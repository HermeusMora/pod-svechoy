// Standalone screening room only. No campaign input, save storage or game ticks.
// In the game the director receives its cue from live actors. Here we pose a
// repeatable snapshot so we can inspect the same tracks without a playthrough.
function projectionBooth(){
  let c=null,f=null;
  function close(){
    try{f?.dispose?.()}finally{c?.release();c=null;f=null}
  }
  function begin(id,quality='medium',pixel=240){
    close();
    const [_,key,num]=/^([a-z]+)(\d*)$/.exec(id);
    const d=+num||({well:0,death:5,retreat:4,keeper:10,fallen:10,home:1,amulet:10,refuse:10,cycle:1,shaft:7})[key];
    if(!Number.isInteger(d)||d<0||d>10)throw Error('Unknown reel');
    setMode('play');frontEnd=false;
    setPixel(pixel);if(quality!==qLevel)setQuality(quality);
    if(window.resetAuditRandom)window.resetAuditRandom(245002);
    if(d===0){
      enterHub(true);frontEnd=false;setMode('play');
    }else{
      S=makeState('novice','svecha');S.prisonDepth=6;S.nikitaDepth=0;
      nightNewRoad();nightDanielStart();gearStartRun();resetView();applyHeroView();
      S.depth=d-1;
      const leave=nightLeave;nightLeave=()=>{};
      try{nextLevel()}finally{nightLeave=leave}
    }
    frontEnd=false;setMode('play');bobPh=0;
    S.time=time=4;S.P.tile=-1;computeFOV();syncTiles();tilesDirty=false;syncWorld(.01);
    for(let i=0;i<32;i++){updateCamera(.04);stepGrade(.04)}
    const m=monsters.find(o=>o.boss);
    if(m){
      m.awake=true;
      if(key==='fallen'||key==='refuse'){
        m.hp=0;monsters=monsters.filter(o=>o!==m);S.bossKilled=true;arenaWon(m);
        for(let i=0;i<65;i++)syncWorld(.05);
      }
    }
    if(['home','amulet','retreat','death'].includes(key))S.over=true;
    if(key==='home'||key==='amulet')S.bossKilled=true;
    if(S.road)S.road.up=['refuse','home','up','shaft'].includes(key);
    if(key==='death')S.P.hp=0;
    mode='cinema';
    c=reelContext(key,m,{to:d});
    f=reelFor(c);
    if(!(f.duration>0))throw Error('Missing actor for '+id);
    return {duration:f.duration,key,id,d};
  }
  function draw(t){
    if(!f)return;
    const k=clamp(t,0,f.duration);f.pose(k,k/f.duration);
    if(QUAL[qLevel].shadows)renderer.shadowMap.needsUpdate=true;
    if(postOn){gradePass.uniforms.time.value=time+k;composer.render(0)}
    else renderer.render(scene,camera);
  }
  return {begin,draw,close};
}
