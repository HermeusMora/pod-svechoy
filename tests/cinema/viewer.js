function screenScenes(){
  const booth=projectionBooth(),select=$('scenePick'),play=$('projector'),seek=$('seekShot'),message=$('state');
  const catalogue=[
    ['Спуск',[['well','Колодец Приюта'],...THEMES.slice(1,10).map((theme,i)=>['down'+(2+i),ROMAN(2+i)+' · '+theme.name])]],
    ['Бой',[['keeper','Хранитель глубин'],['fallen','После боя']]],
    ['Исходы забега',[['death','Последний огонь'],['retreat','Отступление']]],
    ['Финалы · спойлеры',[['amulet','Амулет у вас'],['cycle','Следующий цикл'],['refuse','Оставить амулет'],['home','С пустыми руками']]],
    ['Обратная дорога',[...THEMES.slice(0,9).map((theme,i)=>['up'+(i+1),ROMAN(i+1)+' · '+theme.name]).reverse(),['shaft','Колодец цепей']]]
  ];
  for(const [name,opts] of catalogue){
    const group=document.createElement('optgroup');group.label=name;
    for(const [id,title] of opts)group.append(new Option(title,id));
    select.append(group);
  }
  let duration=0,t=0,last=null,repaint=false,paused=true,pending=0;
  function showTime(){
    seek.value=t/duration;
    $('tc').textContent=(t.toFixed(1)+' / '+duration.toFixed(1)).replaceAll('.',',');
    play.textContent=paused?(t>=duration?'Ещё раз':'Смотреть'):'Пауза';
  }
  function change(){
    const n=++pending;paused=true;duration=0;
    message.textContent='Готовим сцену…';
    play.disabled=$('again').disabled=seek.disabled=true;
    requestAnimationFrame(()=>requestAnimationFrame(()=>{
      if(n!==pending)return;
      try{
        const id=select.value;
        duration=booth.begin(id,isTouch?'low':'medium').duration;
        last=null;t=0;paused=false;repaint=true;
        message.textContent='';
        play.disabled=$('again').disabled=seek.disabled=false;
        showTime();
      }catch(e){message.textContent='Сцену открыть не удалось. Выберите другую или вернитесь к роликам.';console.warn(e)}
    }));
  }
  function restart(){t=0;paused=false;last=null;repaint=true;showTime()}
  function toggle(){if(!duration)return;if(t>=duration){restart();return}paused=!paused;last=null;showTime()}
  seek.oninput=()=>{paused=true;t=duration*Number(seek.value);repaint=true;showTime()};
  select.onchange=change;play.onclick=toggle;$('again').onclick=restart;cv.onclick=toggle;
  window.addEventListener('keydown',e=>{
    if(e.code==='Space'&&e.target===document.body){e.preventDefault();toggle()}
  });
  document.addEventListener('visibilitychange',()=>{last=null});
  window.addEventListener('resize',()=>{repaint=true;last=null});
  function step(now){
    if(duration&&!document.hidden&&(!paused||repaint)){
      if(!paused&&last!==null)t=Math.min(duration,t+clamp((now-last)*.001,0,.15));
      last=now;booth.draw(t);repaint=false;
      if(t>=duration)paused=true;
      showTime();
    }
    requestAnimationFrame(step);
  }
  const id=location.hash.slice(1);
  if([...select.options].some(o=>o.value===id))select.value=id;
  change();requestAnimationFrame(step);
}
