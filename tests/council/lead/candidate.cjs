// Pivot the approach around two independent thresholds. Retain the nave
// and its crossing, and make the first and last views read differently.
module.exports=function({p,a,map,rnd}){
 const between=(x,y)=>x+Math.floor(rnd()*(y-x+1));
 const enter=rnd()<.5?-1:1,exit=rnd()<.5?-1:1;
 // Keep the 3-wide vestibule intact immediately under its two arches.
 const start=between(4,7),stop=between(11,14),row=17+enter*between(4,6);
 const wide=between(1,2),z=enter===1?row-1:row;
 p.rock(8,16,1,3);
 p.rect(start,Math.min(z,17),wide,Math.abs(z-17)+1)
   .rect(start,z,stop-start+1,2)
   .rect(stop,Math.min(z,17),2,Math.abs(z-17)+1);
 if(rnd()<.5)p.rect(9,Math.min(16,z),2,Math.abs(z-16)+1);
 if(rnd()<.55)p.rect(start,enter===1?21:10,1,4);
 // The chapter house is still visible through the last arch. Entry is via
 // the upper or lower cloister, sometimes through a dogleg.
 const w=between(1,2),turn=between(43,45),ez=17+exit*between(4,6);
 p.rock(48,16,1,3);
 p.rect(turn,Math.min(ez,17),w,Math.abs(ez-17)+1)
   .rect(turn,ez,53-turn,w)
   .rect(51,Math.min(ez,17),2,Math.abs(ez-17)+1);
 if(rnd()<.68)p.rock(41,17+exit*3,1,1);
 // Before the nave opens, a second course of stairs can go through the
 // burial aisle or back towards the entrance. No treasure-room wall moves.
 if(rnd()<.64){
    const x=between(16,19);p.rect(x,enter<0?19:8,1,enter<0?8:9);
    if(enter<0&&x>17)p.rect(x,18,1,2);
 }
}
