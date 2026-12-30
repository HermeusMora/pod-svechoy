// An isolated rehearsal. The actual game never imports this module.
const Studies=(()=>{
  let trial=false,started=false,t=0,duration=0,previous=0,speed=1,paused=false,redraw=false,ready=false;
  const sel=$('chapter'),take=$('take'),stop=$('pauseFilm'),slow=$('slowFilm'),hint=$('studyText'),
    progress=$('studyTime'),bar=progress.firstElementChild,menu=$('studyMenu'),mini=$('studyMini');
  const scenes={
    bell:['II · Люстра','Два гоблина заходят в круг под люстрой.','Дождись блика на рычаге и нажми E или «Обрушить».'],
    parry:['VIII · Отражение','Первый выстрел Страж блокирует, второй возвращает.','Держи мага по центру. Вскинь щит (Q) перед попаданием.'],
    moth:['V · На огонь','Мотыльки вылетают из шва и кружат над фитилём.','Замри у трещины. Подойди на шаг и ударь в стену.'],
    surface:['VI · Под водой','Следи за отражением свечи.','Подойди прямо к краю, остановись и смотри на отражение.'],
    fork:['VII · Камертон','Смотри на жилу за левым плечом голема.','Вымани голема к жиле и отступи при замахе.'],
    crate:['II · Щепки','Пустой ящик больше не преграждает путь.','Разбей ящик и шагни вперёд.'],
    steel:['V · Двуручник','Сравни дугу клинка и возврат кисти.','Попробуй несколько ударов подряд.'],
    shield:['II · Щит','Репетиция вскидывания щита и отдачи.','Удерживай Q или кнопку щита.'],
    valve:['III · Вентиль','Наблюдай за рукоятью и противовесом.','Нажми E или «Вентиль».'],
    ebb:['VI · Отлив','Вода уходит с камней. Пройти можно по дну.','Перейди пролив по камням.'],
    shade:['II · Чужая тень','Смотри на кладку над полом.'],
    grasp:['III · У кромки','Следи за водой возле настила.'],
    trail:['V · Встречный огонь','Сцена повторяет записанный проход Стража через неф.'],
    niche:['V · Последняя свеча','Здесь показана пробная запись о гибели Стража на VII этаже.','Нажми E или «Зажечь», чтобы поделиться огнём.'],
    hub:['Приют · Летопись','Так выглядит огонь, принесённый после победы.'],
    wax:['V · Фитиль','Ускоренное выгорание свечи и повторный розжиг.']
  };
  function hide(y){mini.hidden=!y;menu.hidden=y;document.activeElement?.blur()}
  function label(){
    stop.textContent=t>=duration?'Ещё раз':paused?'Смотреть':'Пауза';
    slow.textContent=speed===1?'1×':'½×';
  }
  function launch(own=false){
    const key=sel.value,info=scenes[key];
    trial=own&&!!info[2];t=0;previous=0;redraw=true;paused=false;
    document.body.classList.toggle('acting',trial);
    stop.hidden=slow.hidden=progress.hidden=trial;
    take.hidden=!info[2];take.setAttribute('aria-pressed',String(trial));
    take.textContent=trial?'Показ':'Мой ход';
    hint.textContent=trial?info[2]+(isTouch?'':'   WASD · ЛКМ · взгляд с зажатой ЛКМ'):info[1];
    if(isTouch&&key==='parry'&&trial)hint.textContent='Держи мага по центру. Нажми кнопку щита перед попаданием.';
    if(started)document.activeElement?.blur();
    drag=null;keys.clear();blockHeld=mouseHeld=false;
    const r=lanternShow.begin(key,isTouch?'low':'medium',240,trial);
    duration=r.duration;
    if(trial){
      S.P.hp=S.P.maxhp=999;
      S.P.sta=100;
      S.traps=[];S.P.tile=-1;
      if(key==='fork')demoFork.g.cd=1.1;
      // Do not open the skill card or take mandatory story transitions.
      S.P.xp=-10000;S.comp=null;
      refresh();
    }
    started=true;bar.style.transform='scaleX(0)';label();
  }
  function loop(ms){
    const dt=previous?Math.min(.055,Math.max(0,(ms-previous)*.001)):0;previous=ms;
    if(!paused||redraw){
      let step=dt;
      if(trial){
        S.P.hp=S.P.maxhp;
        time+=dt;
        if(mode==='play'&&!S.over)update(dt);
        if(tilesDirty){syncTiles();tilesDirty=false}
        if(++frameNo%QUAL[qLevel].every===0)renderer.shadowMap.needsUpdate=true;
        syncWorld(dt);updateCamera(dt);stepGrade(dt);updateDust(dt);
        const sceneKey=sel.value;
        const show=text=>{if(hint.textContent!==text)hint.textContent=text};
        if(sceneKey==='bell'){
          const {ready,spent,hits}=bellStudy.check();
          if(spent)show(hits===2?'Оба гоблина под обломками. Пройди вперёд.':hits?'Один попался. Второй ускользнул.':'Мимо. Ещё одна попытка по кнопке «Заново».');
          else if(ready)show(isTouch?'Сейчас! Нажми «Обрушить».':'Сейчас! Нажми E.');
          else show(scenes.bell[2]);
        }
        if(sceneKey==='moth'&&S.secret?.open)show('Проход открыт. За стеной виден сундук.');
        if(sceneKey==='parry'&&parryStudy.check().ok)show('Выстрел вернулся в некроманта.');
        if(sceneKey==='surface'&&surfaceStudy.check().ok)show('Вода успокоилась.');
        if(isTouch){
          const it=interactTarget(),use=$('tUse');
          use.classList.toggle('on',!!it?.label);
          if(it?.label&&use.textContent!==it.label)use.textContent=it.label;
        }
        if(sel.value==='fork'&&tuning.spot()?.open)hint.textContent='Проход открыт. Пройди сквозь пролом.';
        if(sel.value==='crate'&&S.arch.wrack?.length)hint.textContent='Проход свободен. Пройдись по щепкам.';
        if(sel.value==='valve'&&S.road.sluice)hint.textContent='Вода перекрыта. Выбери «VI · Отлив».';
        if(sel.value==='niche'&&S.memCarry)hint.textContent='Ниша зажглась. В забеге нужно вернуться с победой.';
      }else{
        step=paused?0:Math.min(duration-t,dt*speed);t+=step;
        lanternShow.frame(step);bar.style.transform='scaleX('+t/duration+')';
        if(t>=duration){paused=true;label()}
      }
      if(postOn){gradePass.uniforms.time.value=time;composer.render(step)}else renderer.render(scene,camera);
      redraw=false;
    }
    requestAnimationFrame(loop);
  }
  function start(){
    document.title='Под свечой · Репетиции';
    for(const [k,v] of Object.entries(scenes))sel.add(new Option(v[0],k));
    const key=location.hash.slice(1);
    if(Object.hasOwn(scenes,key))sel.value=key;
    sel.onchange=()=>{
      if(location.protocol!=='file:')history.replaceState(null,'','#'+sel.value);
      launch();
    };
    $('replay').onclick=()=>launch(trial);
    $('studyHide').onclick=()=>hide(true);mini.onclick=()=>hide(false);
    stop.onclick=()=>{if(t>=duration)launch();else {paused=!paused;label()}};
    slow.onclick=()=>{speed=speed===1 ? .5 : 1;label()};
    take.onclick=()=>launch(!trial);
    window.addEventListener('keydown',e=>{
      if(e.altKey||e.ctrlKey||e.metaKey)return;
      if(e.target.tagName==='SELECT'){e.stopImmediatePropagation();return}
      if(e.code==='Escape'||e.code==='KeyH'){hide(!menu.hidden);e.stopImmediatePropagation();return}
      if(e.target.tagName==='BUTTON'&&(e.code==='Space'||e.code==='Enter')){e.stopImmediatePropagation();return}
      if(e.code==='KeyR'){if(!e.repeat)launch(trial);e.stopImmediatePropagation();return}
      if(!trial||!['KeyW','KeyS','KeyA','KeyD','KeyE','KeyQ','ShiftLeft','ShiftRight','Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code)){
        e.stopImmediatePropagation();
        if(!trial&&e.code==='Space'){e.preventDefault();if(!e.repeat)stop.click()}
      }
    },true);
    window.addEventListener('resize',()=>{redraw=true});
    window.addEventListener('orientationchange',()=>{redraw=true});
    window.addEventListener('visibilitychange',()=>{previous=0});
    launch();ready=true;requestAnimationFrame(loop);
  }
  return {start,live:()=>trial,ready:()=>ready};
})();
