'use strict';
// Two ambulatory courts around sunken burial grounds. Each is a complete,
// walkable ring before a crossing, a stair or a treasure room is considered.
module.exports=function courts({p,a,map,rnd,W,H,d}){
  if(d!==5)return;
  const n=(lo,hi)=>lo+Math.floor(rnd()*(hi-lo+1));
  const rect=(l,t,r,b)=>p.rect(l,t,r-l+1,b-t+1);
  // Keep the entire nave, its piers, deep votive niches, transept, altar
  // approach and existing cameras. Re-register only rooms that still exist.
  for(let z=1;z<H-1;z++)for(let x=1;x<W-1;x++)
    if(x<21||x>40||z<10||z>24)map[z*W+x]=0;
  a.rooms.splice(0,a.rooms.length,...a.rooms.filter(r=>r.nave));
  a.marks=a.marks.filter(t=>t.type!=='vault'||t.x===19||t.x===30);
  function oct(x,z,w,h,cut,material){
    for(let i=-h;i<=h;i++){
      const j=Math.max(0,cut+Math.abs(i)-h);
      const left=x-w+j,len=2*(w-j)+1;
      if(material==='pit')p.void(left,z+i,len,1,'pit');
      else if(material==='rock')p.rock(left,z+i,len,1);
      else p.rect(left,z+i,len,1);
    }
  }
  // Alternate a broad sweep, a split gallery and a funeral causeway. The
  // bend in a crossing is drawn as a connected knee, never a diagonal seam.
  const west=n(0,2),east=west===0?n(1,2):n(0,2);
  function court(left,style){
    const x=left?n(11,13):n(46,48),z=n(16,18);
    const w=left?n(3,4):n(2,3),h=n(2,4),cut=n(1,Math.min(w,h,2));
    oct(x,z,w+2,h+2,cut+1);
    oct(x,z,w,h,cut,style===1?'rock':'pit');
    if(style!==1){
      const offset=n(-h+1,h-1),q=z+offset;
      const t=style===2?Math.max(z-h+1,Math.min(z+h-1,q+(rnd()<.5?-1:1))):q;
      const bend=x+n(-1,1);
      rect(x-w-1,q,bend,q);
      rect(bend,Math.min(q,t),bend,Math.max(q,t));
      rect(bend,t,x+w+1,t);
      if(style===0&&h>2)rect(x-w-1,q+1,x+w+1,q+1);
    }
    // Side entrances meet the full-height edges of both rings.
    if(left){
      rect(3,15,6,19);
      rect(6,16,x-w-1,18);
      rect(x+w+1,16,20,18);
    }else{
      // The apse has two lateral openings. Never cut the altar wall.
      for(const row of [14,20]){
        const py=Math.max(z-h-1,Math.min(z+h+1,row));
        rect(41,row,x-w-1,row);
        rect(x-w-1,Math.min(row,py),x-w-1,Math.max(row,py));
      }
      rect(x+w+1,16,54,18);
      rect(52,14,54,20);
      p.rect(55,17,1,1);
    }
    return {x,z,w,h};
  }
  const left=court(true,west),right=court(false,east);
  // A low landing, visible across the burial court, leads to a raised side
  // aisle. Preserve the two authored lifts and keep this one clear of the nave.
  p.lift(left.x-2,left.z+(rnd()<.5?-left.h-2:left.h+1),5,2,.48+n(0,3)*.1,4);

  // The north and south cloisters may meet or end blindly between two bays.
  // Each separated piece still has a processional door into a court or the
  // transept. Branches may be closed for loot without severing a through path.
  function cloister(north){
    const lane=north?7:26,outer=north?-1:1;
    const anchors=[left.x+n(-1,1),30,right.x+n(-1,1)];
    const segments=[[5,19],[22,38],[41,54]];
    const gap=n(0,3);
    if(gap!==1){segments[0][1]=21;segments[1][0]=21;}
    if(gap!==2){segments[1][1]=40;segments[2][0]=40;}
    for(let i=0;i<segments.length;i++){
      const [l,r]=segments[i],port=anchors[i];
      let y=lane,prev=lane;
      for(let x=l;x<=r;x++){
        if((x-l)%4===0)y=lane+(rnd()<.54?outer:0);
        const row=Math.abs(x-port)<2||x===28||x===l||x===r?lane:y;
        p.rect(x,row,1,2);
        // Keep the narrowest turn two cells wide.
        if(prev!==row)p.rect(x,Math.min(row,prev),1,3);
        prev=row;
      }
      const wing=i===0?left:right;
      const top=i===1?(north?9:25):wing.z+outer*(wing.h+1);
      rect(port-1,Math.min(lane,top),port+1,Math.max(lane+1,top));
    }
    // A little more stone in one wing, leaving space for the hidden chamber.
    const bins=[[2,9],[12,18],[23,29],[32,38],[42,48],[50,57]];
    bins.splice(n(0,bins.length-1),1);
    if(north===shorter)bins.splice(n(0,bins.length-1),1);
    for(const [l,r] of bins){
      const w=n(5,r-l+1),h=n(3,4),x=n(l,r-w+1),y=north?5-h:30;
      const door=Math.min(54,Math.max(5,n(x+1,x+w-2)));
      p.room(x,y,w,h);
      if(north)rect(door,5,door,7);
      else rect(door,27,door,29);
    }
  }
  const shorter=rnd()<.5;
  cloister(true);cloister(false);
};
