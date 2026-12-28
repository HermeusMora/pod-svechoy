window.story=async()=>{
  const {start,drop,descend,getPath,tp,saved,set,must}=ncheck;
  const report={};
  const real=window.setTimeout;window.setTimeout=()=>0;
  try{
    const open=()=>{interact();must(mode==='confirm','decision missing');};
    const pick=i=>{$('card').querySelectorAll('button.choice')[i].click();};
    function winToChoice(){
      start('svecha',false,true);
      const counts={gates:0,distances:[],ids:[]};
      for(let d=1;d<=9;d++){
        if(d===2){
          const a=S.nightDaniel?.spot;must(a,'grave');
          tp(a);interact();must(DLG?.id==='plot','plot');dlgPick(0);dlgPick(0);dlgEnd();
          must(S.nightDaniel.helped&&!META.ach.daniel,'rescue');
        }
        if(d===3){saved();must(S.nightDaniel?.helped,'lost progress');}
        descend(d,counts);
      }
      tp(monsters.find(m=>m.boss));updateArena(.03);drop(10);
      tp(items.find(i=>i.kind==='amulet'));update(.001);must(!S.over&&!META.stats.wins,'auto win');
      open();$('nightBack').click();must(!S.over&&mode==='play','stuck choice');open();
      must(!META.ach.daniel,'early unlock');
    }
    function finish(back){
      must(S.over&&META.stats.wins===1&&META.lastRun?.won&&!!META.lastRun.back===back,'end');
      must(META.lastRun.depth===10&&!readRun(),'end depth/save');
      must(META.nightDaniel.pending&&!META.ach.daniel,'pending');
      enterHub(true);must(!META.ach.daniel,'title award');
      enterHub();must(META.ach.daniel&&!hasRel('glasses')&&relicPool().some(o=>o.id==='glasses'),'no pool unlock');
    }
    winToChoice();pick(0);finish(false);report.amulet=true;
    for(const shaft of [true,false]){
      winToChoice();pick(1);
      const order=[];
      for(let j=0;j<10;j++){
        must(nightIsReturning()&&!S.over&&getPath().length&&!META.stats.wins&&!nightDanielTarget(),'no premature win');
        saved();order.push(S.road.shaft?'shaft':S.depth);
        tp(S.road.entry);
        const here=S.depth;
        if(here===8){open();$('nightBack').click();must(S.depth===8&&!S.over,'back');open();pick(shaft?1:0);}
        else interact();
        if(here===1)break;
      }
      must(order.join('.')===(shaft?'10.9.8.shaft.5.4.3.2.1':'10.9.8.7.6.5.4.3.2.1'),'incorrect order');
      finish(true);report[shaft?'shaft':'normal']=order;
    }
    winToChoice();pick(0);startCycle();closeMenu();
    must(S.depth===1&&S.cycle===1&&!S.bossKilled&&S.nightDaniel.helped&&!META.nightDaniel.pending&&!Object.keys(nightHistory).length,'new cycle');
    endGame(false,'Тьма');enterHub();must(!META.ach.daniel,'lost cycle');report.cycle=true;
    winToChoice();pick(1);openTitle();abandonSaved();enterHub();
    must(!META.ach.daniel&&!readRun()&&!META.lastRun.won&&META.lastRun.depth===10,'abandon');report.retreat=true;
    META=defaultMeta();S=makeState('novice','svecha');gearStartRun();saveRun();must(readRun()?.v===1,'old save');
    enterHub(true);must(continueRun()&&S.depth===1&&!nightEnabled()&&readRun()?.v===1,'legacy');report.legacy=true;
    return report;
  }finally{window.setTimeout=real;}
}
