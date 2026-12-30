// A real sealed cache in the crypt. Walk up to it, swing, walk inside.
const mothStudy=(()=>{
  let start,seen,opened=0,through;
  function pose(live){
    const s=S.secret,nx=s.fx-s.x,nz=s.fy-s.y;
    monsters.length=0;opened=0;through=false;seen=false;
    const d=live?2.23:2.46;
    start=[s.x+nx*d,s.y+nz*d,Math.atan2(nx,nz),-.063];return start;
  }
  const motion=(t,l,r)=>{const a=clamp((t-l)/(r-l),0,1);return a*a*(3-2*a)};
  function step(dt,t){
    const p=S.P,s=S.secret,F=x=>1.23*motion(x,2.77,3.54)+2.35*motion(x,4.52,6.32);
    const ds=F(t)-F(t-dt);
    p.atkCd=Math.max(0,p.atkCd-dt);
    if(ds>0)moveEnt(p,-Math.sin(p.yaw)*ds,-Math.cos(p.yaw)*ds,PR);
    S.moving=ds/dt;
    p.pitch=start[3]+.042*Math.sin(1.7*t)-.24*motion(t,3.64,4.38)+.042*motion(t,4.62,5.75)-.173*motion(t,5.78,6.44);
    if(!opened&&t>=3.65){playerAttack();opened=t}
    through=s.open&&hyp(p.x-start[0],p.z-start[1])>3;
  }
  function check(){
    const a=levelGroup.getObjectByName('На огонь'),b=levelGroup.getObjectByName('Камни тайника');
    if(a?.visible)seen=true;
    return {ok:seen&&!!b&&S.secret.open&&through,seen,open:S.secret.open,stones:b?.count||0,through};
  }
  return {depth:5,hero:'novice',seed:'svecha',duration:6.5,start:pose,step,check};
})();
