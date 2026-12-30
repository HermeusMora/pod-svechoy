/* Склеп. «Две процессии». Прямые углы, широкие пролёты и боковые
   камеры с одним входом. Владелец ритуального ядра по-прежнему roadCathedral. */
module.exports=function({p,a,rnd,W,H,d}){
  if(d!==5)return;
  const die=(lo,hi)=>lo+Math.floor((hi-lo+1)*rnd());
  // Protect the complete nave including the four blind altar niches. Retain
  // every authored chamber, arch, central aisle, entrance, camera and stair.
  p.rock(1,1,20,H-2).rock(41,1,W-42,H-2).rock(21,1,20,9).rock(21,25,20,H-26);
  for(const r of a.rooms)if(!r.nave)p.rect(r.x,r.y,r.w,r.h);
  p.rect(8,16,13,3).rect(46,16,5,3).rect(55,17,1,1);
  // A stone screen leaves two return paths around the entrance. Changing
  // both its off-centre position and the reach of its wings changes the turn.
  const west=die(5,7),east=die(50,51);
  const lip=west>5?3:die(2,3),near=die(0,1)?-1:1;
  p.rect(lip,15,west-lip,5);
  for(const s of [-1,1]){
    const up=s===-1,k=s===near?die(2,3):die(4,up?5:4);
    const y=17+s*k-(up?1:0);
    p.rect(lip,y,10-lip,2);
    p.rect(lip,Math.min(y,16),west-lip,Math.abs(y-16)+2);
    p.rect(8,Math.min(y,16),2,Math.abs(y-16)+2);
    // Clip the corners of the vestibule. Its two pillars stay in place.
    p.rock(11,17+s*4,2,1).rock(16,17+s*4,2,1);
  }
  const short=die(1,3),long=die(2,3);
  p.rock(east,17-short+1,1,short+long-1);
  for(const z of [13,21])p.rock(49,z,2,1).rock(53,z,2,1);
  if(rnd()<.5)p.rock(53,die(0,1)?14:20);
  // Each procession has a head in the vestibule, a rear behind the altar
  // and a third passage at the transept. One outer route always stays open.
  const full=die(0,1)?-1:1,inner=die(-1,1);
  for(const s of [-1,1]){
    const up=s===-1,r=up?7:26,v=up?14:19;
    const A=die(12,14),B=die(43,44),C=die(12,16);
    const back=die(42,45),turn=die(0,3),cross=die(42,43);
    const barrier=full===s?0:die(0,2);
    // A broad landing around the crossing. Side galleries may stop at a
    // closed screen here, preserving access to chambers from the other side.
    p.rect(28,r,5,2).rect(29,up?8:25,3,2);
    if(barrier!==1)p.rect(A,r,29-A,2);
    else p.rect(A,r,27-A,2);
    if(barrier!==2)p.rect(32,r,B-30,2);
    else p.rect(34,r,B-32,2);
    p.rect(12,r,A-10,2).rect(B,r,46-B,2);
    // The four corners vary independently between compressed doglegs,
    // a clipped chancel, and a small cloister around an intact stone core.
    const bay=(x,width,left)=>{
      const style=die(0,2),z=up?7:23;
      if(style===0)return;
      p.rect(x,z,width,5);
      if(style===1)p.rock(left?x:x+width-1,up?11:23);
      else p.rock(x+(left?2:width-3),z+2);
    };
    bay(up?11:12,die(4,5),true);
    bay(42,4,false);
    const elbow=up?die(9,11):die(23,25);
    p.path([[A,r],[A,elbow],[C,elbow],[C,v]],2);
    // Both arms can be reached from behind the apse. An open transept
    // has a fast shortcut; otherwise one walks past the side tombs.
    const y=v+s*turn;
    p.path([[B,r],[B,up?10:23],[back,up?10:23],[back,y],[45,y],[45,16]],2);
    if(inner===s){
      p.path([[41,v],[cross,v],[cross,y],[45,y]],2);
    }
    // One mouth to each tomb. The corner chambers can face either an outer
    // ambulatory or an end of the nave, changing where the detour begins.
    if(up){
      if(rnd()<.5)p.rect(10,8,3,1);else p.rect(4,10,1,6);
      if(rnd()<.5)p.rect(45,8,3,1);else p.rect(52,10,1,3);
      const n=die(17,20),m=barrier===1?26+2*die(0,1):die(26,28),q=die(36,40);
      p.rect(n,6,1,1).rect(m,5,1,2).rect(q,6,1,1);
    }else{
      if(rnd()<.5)p.rect(11,26,2,1);else p.rect(8,19,1,5);
      if(rnd()<.5)p.rect(45,26,2,1);else p.rect(51,22,1,3);
      p.rect(die(18,22),28,1,1).rect(barrier===2?die(34,35):die(32,35),28,1,2);
    }
  }
  p.rock(14,15).rock(14,19);
};
