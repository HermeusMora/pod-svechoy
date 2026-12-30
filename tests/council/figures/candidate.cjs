'use strict';
// Two processions. Keep every programmed room, niche, arch, camera and stair.
// The broad (public) walk and the narrow (service) walk take opposing flanks.
// Either can reach the transept. The two end screens decide which turn saves
// distance. The grade and all encounter rolls remain owned by the game.
module.exports=function({p,a,map,rnd,W,H,d}){
  if(d!==5)return;
  const toss=()=>rnd()<.5, int=(lo,hi)=>lo+Math.floor(rnd()*(hi-lo+1));
  const stone=map.slice();
  const old=(x,z)=>stone[z*W+x];
  const box=(x0,z0,x1,z1)=>p.rect(Math.min(x0,x1),Math.min(z0,z1),Math.abs(x0-x1)+1,Math.abs(z0-z1)+1);
  const pier=(x0,z0,x1,z1)=>p.rock(x0,z0,x1-x0+1,z1-z0+1);
  map.fill(0);
  // Preserve the actual room footprints, including the side vaults that
  // receive the treasure, a grave, a deal altar, a prisoner or a library.
  for(const r of a.rooms)if(!r.pillars)p.rect(r.x,r.y,r.w,r.h);
  for(let z=10;z<=24;z++)for(let x=21;x<=40;x++)map[z*W+x]=old(x,z);
  box(3,15,8,19);box(8,16,20,18);box(11,13,17,21);
  box(41,14,42,14);box(41,20,42,20);box(42,13,46,21);
  box(46,16,49,18);box(49,13,54,21);box(55,17,55,17);
  for(const z of [14,20])p.rock(50,z);

  const high=toss()?-1:1,west=toss()?high:-high,east=toss()?high:-high;
  // A pierced screen in the narthex and another beyond the apse. They have
  // different proportions. The broad opening can flip independently. A second
  // narrow passage is occasionally retained at the opposite end of the screen.
  const cut=rnd(),baffles=[];
  function screen(x,width,side,blind){
    if(blind){baffles.push([x,13,x+width-1,21]);return;}
    const lower=int(2,3),upper=int(2,3),free=rnd()<.42;
    const A=side<0||free?13+upper:13,B=side>0||free?21-lower:21;
    pier(x,A,x+width-1,B);
    if(width>1&&B-A>=4){
      if(A>13)p.rect(x,A,1,1);
      if(B<21)p.rect(x+width-1,B,1,1);
    }
  }
  screen(int(12,15),int(1,2),west,cut<.59);
  screen(int(43,44),int(1,2),east,cut>.29&&cut<.88);

  for(const side of [-1,1]){
    const up=side<0,broad=side===high,lip=up?13:21;
    const step=up?8:26,outer=step+side;
    const A=int(12,15),B=int(42,44),span=broad?2:1;
    // The uninterrupted passage runs past the doors of all the original
    // side chapels. Between those doors a narrower walk turns around one bay.
    const left=up?int(20,22):int(25,26),right=up?int(31,33):int(28,29);
    const detour=!broad&&rnd()<.8;
    box(A,lip,A+span-1,step);box(B,step,B+span-1,lip);
    box(A,step,45,broad?outer:step);
    box(29,step,31,up?9:25);
    if(broad){
      // A paired ambulatory with changing shoulder widths and deep side apses.
      box(12,step,14,step+side*int(3,4));
      box(43,step,45,step+side*int(2,3));
      for(const x of [int(12,13),int(44,45)])p.rock(x,step+side*2);
      if(up){
        box(31,step,33,int(2,4));p.rock(32,5);
        box(27,7,30,7);
      }else{
        box(25,step,29,int(30,31));pier(27,28,27,29);
        box(39,step,43,int(29,30));pier(41,28,42,29);
      }
    }else{
      // An interrupted single-file gallery; the tight bend passes BETWEEN
      // crypts, never through an interior that might be locked on this seed.
      if(up){
        box(left,7,26,7);box(32,7,right,7);
        box(23,8,23,4);box(31,8,33,3);
        if(detour){
          pier(32,7,32,8);box(31,3,33,int(4,5));
        }
      }else{
        box(30,27,33,27);
        if(detour){
          pier(left+1,26,right-1,27);
          const z=int(30,33);
          box(left,26,left,z);box(left,z,right,z);box(right,26,right,z);
        }
      }
    }

    // One doorway per listed chamber. No route depends on opening a vault.
    if(up){
      box(10,8,12,8);box(12,8,15,8);
      const x0=int(17,20),x1=int(26,28),x2=int(36,40);
      box(x0,6,x0,8);box(x1,5,x1,8);box(x2,6,x2,8);
      box(44,8,47,8);
    }else{
      box(11,26,15,26);
      const x0=int(18,22),x1=int(32,35);
      box(x0,26,x0,28);box(x1,26,x1,29);
      box(45,26,46,26);
    }

    // Dog-leg the long sight lines around the buttresses on the crypt side.
    // The widened parts exchange sides in a broad walk. The small walk turns
    // twice inside the same footprint and returns to the transept gallery.
    for(const [lo,hi] of [[16,23],[34,41]]){
      const inset=int(lo,lo+2),outset=int(hi-2,hi);
      box(inset,outer,outset,outer);
      if(!broad||outset-inset<4||toss())pier(inset+1,step,outset-1,step);
      else {
        const mid=(inset+outset)>>1;
        if(!p.open(inset,outer+side))p.rock(inset,outer);
        p.rock(mid,step);
        if(!p.open(outset,outer+side))p.rock(outset,outer);
      }
    }

    // Short, oblique feeder routes change where one decides whether to take
    // the nave, the long walk or the crossing. Three turnouts are possible
    // at either end. Their two forms share no collision with the portals.
    const entry=side===west||rnd()<.19,exit=side===east||rnd()<.19;
    if(entry){
      const throat=int(4,7),y=up?int(11,12):22;
      box(throat,y,throat+span-1,up?15:19);
      box(throat,y,A,y);box(A,y,A,step);
      if(broad)box(A,y,A+1,step);
    }else if(!broad){
      const x=int(17,18);box(x,step,x,up?13:21);
      box(16,lip,x,lip);
    }
    if(exit){
      const throat=int(51,53),y=up?11:int(22,23);
      box(throat,y,throat+span-1,up?13:21);
      box(B,y,throat,y);box(B,y,B,step);
      if(broad)box(B,y,B+1,step);
    }else if(!broad){
      const x=int(42,44);box(x,step,x,lip);box(x,lip,45,lip);
    }
  }
  // The crypt camera is at (28,8). A show landing and blind pockets retain
  // their original walls on the boundaries of the nave.
  p.rect(28,8,4,1);
  for(const b of baffles)pier(...b);
  // Progressively clipped end chambers signal a return to the main axis.
  // Leave the entire landing in front of the descent free for its guardian.
  for(const side of [-1,1]){
    const z=17+4*side;
    p.rock(3,17+2*side);p.rock(8,17+2*side);
    p.rock(49,z);p.rock(49,z-side);p.rock(50,z);
    p.rock(54,z);p.rock(54,z-side);
    if(!p.open(53,z+side)&&toss())p.rock(53,z);
  }
};
