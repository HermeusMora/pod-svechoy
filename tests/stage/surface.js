// Rehearsal only. The pool in front of this uncut bank belongs to the real
// flooded hall. The effect has no preview switch and runs on its normal clock.
const surfaceStudy={
  depth:6,seed:'svecha',hero:'novice',duration:6,
  start(live){
    S.P.candle=.891*CANDLE_MAX;
    return live?[10.37,19.38,-Math.PI/2,-.763]:[9.66,19.245,-1.689,-.456];
  },
  step(dt,t){
    const p=S.P,e=memoryEase,approach=e(t,.027,1.304),back=e(t,4.52,5.059);
    const x=9.66+1.528*approach-.193*back;
    S.moving=Math.abs(x-p.x)/dt;
    p.x=x;p.z=19.245+.147*approach+.024*back;
    p.yaw=-1.689+.138*e(t,.346,1.557)-.195*e(t,2.44,3.54)+.058*e(t,4.58,5.31);
    p.pitch=-.456-.352*e(t,.201,1.52)+.129*e(t,2.46,3.606)
      -.123*e(t,3.775,4.432)+.096*e(t,4.59,5.14);
  },
  check(){
    const w=vault.wake;
    return {ok:w.released&&!w.front,age:w.front?S.time-w.front.start:null,
      start:w.spent,surge:w.uniforms.swHollow.value.z};
  }
};
