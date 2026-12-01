export type SceneKind = "moon" | "falls" | "dawn" | "snow" | "pond" | "willow" | "lake" | "gorge" | "landscape";

const scenes: [string, SceneKind][] = [
  ["静夜思", "moon"], ["望庐山瀑布", "falls"], ["春晓", "dawn"], ["江雪", "snow"],
  ["小池", "pond"], ["送元二使安西", "willow"], ["望洞庭", "lake"], ["早发白帝城", "gorge"],
];
export const sceneNames: Record<SceneKind, string> = {
  moon: "窗棂与月光", falls: "山间飞瀑", dawn: "春雨初歇", snow: "寒江孤舟",
  pond: "小荷初露", willow: "客舍新柳", lake: "洞庭秋月", gorge: "轻舟过峡", landscape: "远岫云烟",
};
export function sceneFor(title: string): SceneKind {
  return scenes.find(([name]) => title.includes(name))?.[1] ?? "landscape";
}

type Ctx = CanvasRenderingContext2D;
type Point = [number, number];
const width = 1100, height = 470;
const palettes: Record<SceneKind, string[]> = {
  moon: ["#10172b", "#445565", "#2c4655", "#152d38", "#101e2a", "#fcdfa5"],
  falls: ["#17283d", "#b3898c", "#6e6c84", "#365561", "#17383f", "#ffe3b7"],
  dawn: ["#495258", "#d6ae8d", "#a39888", "#657d75", "#344f50", "#ffe1b4"],
  snow: ["#526675", "#bbcbd0", "#a1b5bf", "#778f9e", "#405d6d", "#e1e8ec"],
  pond: ["#203c42", "#aabfa0", "#7c9e8d", "#517d71", "#264f4f", "#e6ddaa"],
  willow: ["#455b61", "#bac2a3", "#919f91", "#5e817a", "#345a58", "#d8d7af"],
  lake: ["#18253b", "#79939c", "#6c8496", "#455e74", "#20394d", "#f4d8a1"],
  gorge: ["#2a394a", "#e4b293", "#9f9490", "#647c7c", "#315560", "#ffddb0"],
  landscape: ["#213143", "#a6a799", "#939b96", "#57777a", "#2c525a", "#f2dfb4"],
};
function seeded(seed: number) {
  let state = seed >>> 0;
  return () => { state = (Math.imul(state, 1664525) + 1013904223) >>> 0; return state / 4294967296; };
}
function shape(ctx:Ctx, points:Point[], fill:string, stroke?:string) {
  ctx.beginPath(); points.forEach(([x,y],i) => i ? ctx.lineTo(x,y) : ctx.moveTo(x,y)); ctx.closePath();
  ctx.fillStyle=fill; ctx.fill();
  if (stroke) {ctx.strokeStyle=stroke; ctx.lineWidth=1; ctx.stroke();}
}
function stroke(ctx:Ctx,points:Point[],color:string,size=1) {
  ctx.beginPath(); points.forEach(([x,y],i)=>i ? ctx.lineTo(x,y):ctx.moveTo(x,y));
  ctx.strokeStyle=color;ctx.lineWidth=size;ctx.stroke();
}
function dot(ctx:Ctx,x:number,y:number,r:number,color:string) {
  ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fillStyle=color;ctx.fill();
}
function haze(ctx:Ctx,x:number,y:number,rx:number,ry:number,color:string) {
  ctx.save();ctx.translate(x,y);ctx.scale(1,ry/rx);
  const g=ctx.createRadialGradient(0,0,0,0,0,rx);g.addColorStop(0,color);g.addColorStop(1,"transparent");
  ctx.fillStyle=g;ctx.fillRect(-rx,-rx,rx*2,rx*2);ctx.restore();
}
// Piecewise mountain contours keep the broader composition while the seeded
// subdivisions give the edges the broken texture of dry ink.
function ridge(ctx:Ctx,knots:Point[],color:string,seed:number,noise:number,face=false) {
  const rand=seeded(seed), edge:Point[]=[];
  for(let i=1;i<knots.length;i++) {
    const [x0,y0]=knots[i-1],[x1,y1]=knots[i],n=Math.max(2,Math.ceil((x1-x0)/4));
    let offset=0;
    for(let j=0;j<n;j++) {
      const u=j/n;
      offset=offset*.72+(rand()-.5)*noise;
      edge.push([x0+(x1-x0)*u,y0+(y1-y0)*u+offset*Math.sin(u*Math.PI)]);
    }
  }
  edge.push(knots[knots.length-1]);shape(ctx,[...edge,[width+10,height+3],[-10,height+3]],color);
  if(!face)return;
  for(let i=2;i<edge.length-4;i+=Math.floor(rand()*4+2)){
    const [x,y]=edge[i],dx=-rand()*34,dy=rand()*63+5;
    shape(ctx,[[x,y+2],[x+dx*.5-2,y+dy*.6],[x+dx,y+dy],[x+3,y+7]],"rgba(220,222,195,.10)");
    if(rand()>.6)stroke(ctx,[[x+3,y+7],[x+dx*.7,y+dy]],"rgba(15,46,55,.23)",.7);
  }
}
function boat(ctx:Ctx,x:number,y:number,s:number,snow=false) {
  ctx.save();ctx.translate(x,y);ctx.scale(s,s);
  shape(ctx,[[-42,-6],[-24,-2],[10,0],[39,-8],[31,1],[12,5],[-22,4],[-35,1]],"#293d43");
  stroke(ctx,[[-37,-5],[-16,-1],[15,0],[37,-7]],snow?"#dbe2dd":"#d3b380",1.4);
  shape(ctx,[[-6,-1],[-4,-12],[0,-15],[6,-7],[10,-1]],snow?"#41535a":"#6b5644");
  dot(ctx,0,-16,2.8,"#35464c");shape(ctx,[[-7,-16],[0,-22],[9,-15]],"#5b6059");
  if(snow) {stroke(ctx,[[4,-11],[30,-28],[43,-29]],"#45575c",1);stroke(ctx,[[43,-29],[46,7]],"#657c80",.6);}
  else stroke(ctx,[[4,-10],[28,9]],"#745e45",1.6);
  ctx.restore();
}
function willow(ctx:Ctx,x:number,y:number,scale:number){
  const rand=seeded(164);ctx.save();ctx.translate(x,y);ctx.scale(scale,scale);ctx.lineCap="round";
  for(let i=0;i<66;i++) {
    const tx=(rand()-.52)*262,ty=rand()*44, length=35+rand()*80;
    ctx.beginPath();ctx.moveTo(0,58);ctx.quadraticCurveTo(tx*.38,-30,tx,ty);ctx.strokeStyle="#3e5853";ctx.lineWidth=i%7===0?2.8:1;ctx.stroke();
    ctx.beginPath();ctx.moveTo(tx,ty);ctx.quadraticCurveTo(tx+7,ty+length*.36,tx-5,ty+length);ctx.strokeStyle="#668370";ctx.lineWidth=1;ctx.stroke();
    for(let k=0;k<length;k+=6) {
      const xx=tx+Math.sin(k/length*Math.PI)*4-5*k/length, yy=ty+k;
      stroke(ctx,[[xx,yy],[xx+(k%2?4:-4),yy+6]],"#77917a",1.6);
    }
  }
  ctx.beginPath();ctx.moveTo(7,146);ctx.quadraticCurveTo(-13,89,4,58);ctx.quadraticCurveTo(9,43,41,24);ctx.strokeStyle="#45594f";ctx.lineWidth=6;ctx.stroke();ctx.restore();
}
function blossom(ctx:Ctx,x:number,y:number,s:number) {
  const rand=seeded(99);ctx.save();ctx.translate(x,y);ctx.scale(s,s);
  function branch(bx:number,by:number,len:number,angle:number,depth:number) {
    const ex=bx+Math.cos(angle)*len,ey=by+Math.sin(angle)*len;
    stroke(ctx,[[bx,by],[(bx+ex)/2+3,(by+ey)/2],[ex,ey]],depth<2?"#6c5f53":"#4d4e48",Math.max(.7,depth*1.65));
    if(depth<=1) for(let k=0;k<7;k++){const u=rand();dot(ctx,bx+(ex-bx)*u+rand()*9-4,by+(ey-by)*u+rand()*8-4,1.3+rand()*2.7,rand()>.45?"#cfb3a7":"#dcbdad");}
    if(depth>0){branch(ex,ey,len*(.56+rand()*.19),angle+.1+rand()*.48,depth-1);branch(ex,ey,len*(.52+rand()*.2),angle-.25-rand()*.6,depth-1);}
  }
  branch(0,0,108,2.91,5);ctx.restore();
}
function lotus(ctx:Ctx,x:number,y:number,s:number) {
  ctx.save();ctx.translate(x,y);ctx.scale(s,s);
  ctx.beginPath();ctx.ellipse(0,0,42,10,-.12,0,2*Math.PI);ctx.fillStyle="#5d8475";ctx.fill();ctx.strokeStyle="#b2b59a";ctx.lineWidth=1;ctx.stroke();
  for(let i=0;i<9;i++){
    const a=i*.69;stroke(ctx,[[-7,0],[Math.cos(a)*38,Math.sin(a)*7]],"rgba(190,192,156,.35)",.8);
  }
  ctx.restore();
}
function scenery(ctx:Ctx,kind:SceneKind) {
  const p=palettes[kind],rand=seeded(38),day=!["moon","lake"].includes(kind);
  const sky=ctx.createLinearGradient(0,0,0,height);sky.addColorStop(0,p[0]);sky.addColorStop(.69,p[1]);sky.addColorStop(1,p[3]);
  ctx.fillStyle=sky;ctx.fillRect(0,0,width,height);
  if(!day)for(let i=0;i<160;i++)dot(ctx,rand()*width,rand()*280,rand()*1.1+.2,`rgba(241,233,206,${rand()*.52+.15})`);
  if(kind!=="snow"&&kind!=="willow"&&kind!=="pond") {
    const x=kind==="moon"?820:kind==="lake"?853:775,y=kind==="moon"?105:108,r=kind==="moon"?36:kind==="lake"?23:25;
    haze(ctx,x,y,r*4,r*3.5,p[5]+"48");dot(ctx,x,y,r,p[5]);
    if(!day) for(let i=0;i<36;i++){const a=rand()*Math.PI*2,z=Math.sqrt(rand())*(r-4);dot(ctx,x+Math.cos(a)*z,y+Math.sin(a)*z,rand()*2+.5,"rgba(116,112,105,.085)");}
  }
  const far:Point[]=[[-6,307],[141,250],[240,275],[346,208],[422,253],[546,180],[605,222],[689,202],[736,162],[792,200],[890,142],[965,212],[1020,191],[1110,223]];
  ridge(ctx,far,p[2],9,7,true);
  haze(ctx,745,264,525,38,"rgba(213,218,204,.34)");
  let middle:Point[]=[[-5,305],[135,273],[239,306],[365,265],[498,304],[593,279],[686,297],[795,225],[842,253],[932,208],[1003,240],[1110,200]];
  if(kind==="falls")middle=[[-5,250],[114,193],[275,205],[414,295],[538,281],[616,213],[686,158],[734,142],[792,175],[827,131],[892,125],[917,159],[971,131],[1037,100],[1110,125]];
  if(kind==="gorge")middle=[[-5,158],[110,112],[208,127],[288,156],[350,189],[465,231],[529,285],[633,301],[712,283],[765,252],[823,234],[882,180],[936,156],[1006,136],[1110,101]];
  ridge(ctx,middle,p[3],54,11,true);
  const horizon=kind==="falls"?367:329;
  const water=ctx.createLinearGradient(0,horizon,0,height);water.addColorStop(0,p[2]);water.addColorStop(1,p[4]);
  ctx.fillStyle=water;ctx.fillRect(0,horizon,width,height-horizon);
  for(let i=0;i<420;i++){const y=horizon+rand()*(height-horizon),x=rand()*width;stroke(ctx,[[x,y],[x+rand()*24+2,y]],`rgba(211,220,199,${rand()*.17})`,.6+rand());}
  if(kind==="lake"||kind==="moon") for(let i=0;i<55;i++){const y=horizon+i*1.9,x=848+Math.sin(i*35)*i*.53;stroke(ctx,[[x-i*.48,y],[x+i*.48,y]],`rgba(242,218,176,${.3*(1-i/55)})`,1);}
  if(kind==="snow") {
    ridge(ctx,[[-5,267],[170,266],[288,301],[340,290],[489,331],[580,338],[665,327],[734,337],[805,335],[929,284],[1031,264],[1110,253]],p[4],86,6,true);
    shape(ctx,[[493,338],[578,342],[681,332],[757,340],[835,331],[918,300],[1010,271],[1102,261],[1110,283],[1037,277],[934,316],[849,339],[759,346],[589,347]],"#c7d3d5");
    boat(ctx,813,393,1.05,true);
  } else if(kind==="falls") {
    for(let i=0;i<65;i++) {
      const x=844+rand()*17,y=136+rand()*4;ctx.beginPath();ctx.moveTo(x,y);ctx.bezierCurveTo(x+7,179,x-11,266,x-12-rand()*15,355+rand()*15);
      ctx.strokeStyle=`rgba(204,224,225,${rand()*.5+.1})`;ctx.lineWidth=rand()*2+.3;ctx.stroke();
    }
    haze(ctx,834,363,88,25,"rgba(216,233,228,.7)");
    ridge(ctx,[[-5,226],[78,205],[136,267],[242,263],[322,306],[402,321],[485,379],[550,392],[583,397],[580,470],[1110,490]],"#29464c",487,9,true);
  } else if(kind==="gorge") {
    ridge(ctx,[[-5,182],[86,189],[127,206],[192,192],[284,220],[370,271],[412,299],[493,321],[543,345],[607,351],[700,375],[1110,495]],p[4],66,10,true);
    ridge(ctx,[[-5,503],[724,470],[805,359],[857,349],[896,313],[946,292],[988,209],[1050,170],[1110,153]],"#284a54",82,13,true);boat(ctx,779,383,.78);
  } else if(kind==="willow") {
    ridge(ctx,[[-5,334],[170,327],[280,315],[460,323],[602,319],[762,323],[857,311],[960,325],[1110,320]],"#546d60",6,4);
    ctx.fillStyle="#b5b8a1";ctx.fillRect(716,290,78,29);ctx.fillStyle="#50625a";ctx.fillRect(729,300,9,19);ctx.fillRect(757,297,18,12);
    shape(ctx,[[699,292],[716,285],[731,270],[781,270],[799,286],[812,288],[790,295],[717,295]],"#475c57");
    willow(ctx,950,197,1);willow(ctx,1050,173,1.15);
  } else if(kind==="pond"){
    lotus(ctx,873,390,1.2);lotus(ctx,1005,375,.82);lotus(ctx,664,358,.52);
    ctx.beginPath();ctx.moveTo(804,410);ctx.quadraticCurveTo(808,366,790,304);ctx.strokeStyle="#a5ae86";ctx.lineWidth=2.3;ctx.stroke();
    shape(ctx,[[790,307],[774,292],[777,278],[783,286],[787,290],[788,268],[795,286],[799,284],[800,278],[799,296]],"#b4b28a");
  } else if(kind==="dawn"){blossom(ctx,1128,80,1.19);}
  else if(kind==="moon") {
    // The offset lattice reveals the moon through a scholar's window.
    ctx.fillStyle="#19282d";ctx.fillRect(0,0,27,height);ctx.fillRect(1026,0,13,height);ctx.fillRect(1055,0,6,height);
    for(let y=17;y<height;y+=65){ctx.fillRect(1038,y,60,7);ctx.fillRect(1052,y-14,34,4);}
    shape(ctx,[[0,433],[1019,409],[1100,415],[1100,470],[0,470]],"#233238");
    stroke(ctx,[[0,435],[1021,410],[1100,416]],"#7d8074",2);
  } else if(kind==="lake"){
    ridge(ctx,[[-7,347],[192,347],[320,350],[448,345],[569,340],[638,320],[687,311],[728,323],[763,331],[813,339],[906,343],[1004,337],[1110,342]],"#4d6671",64,3);
    const lake=ctx.createLinearGradient(0,347,0,470);lake.addColorStop(0,"#769099");lake.addColorStop(1,"#2c4758");ctx.fillStyle=lake;ctx.fillRect(0,348,width,122);
    for(let i=0;i<160;i++){const x=rand()*width,y=348+rand()*122;stroke(ctx,[[x,y],[x+rand()*27+1,y]],"rgba(196,210,197,.22)",.8);}
    for(let i=0;i<34;i++){const x=851+(rand()-.5)*i*2,y=351+i*2;stroke(ctx,[[x-i*.48,y],[x+i*.48,y]],"rgba(228,210,172,.34)",1);}
  }
  for(let i=0;i<9_000;i++){
    const x=rand()*width,y=rand()*height;
    ctx.fillStyle=i%2?"rgba(231,225,199,.035)":"rgba(25,36,40,.045)";
    ctx.fillRect(x,y,rand()*1.8+.4,rand()*1.4+.5);
  }
}
function moving(ctx:Ctx,kind:SceneKind,t:number) {
  const rand=seeded(245);
  if(kind==="snow"||kind==="dawn"||kind==="willow"){
    const n=kind==="snow"?92:kind==="willow"?94:17;
    for(let i=0;i<n;i++){
      const v=rand()*.7+.25,x=(rand()*width+t*(kind==="willow"?-10:8)*v+width*8)%width;
      const y=(rand()*height+t*(kind==="willow"?180:kind==="dawn"?9:25)*v)%height;
      if(kind==="willow")stroke(ctx,[[x,y],[x-2,y+10]],"rgba(223,231,214,.23)",.8);
      else if(kind==="dawn"){
        ctx.save();ctx.translate(x+Math.sin(t*v+i)*9,y);ctx.rotate(t*v+i);ctx.beginPath();ctx.ellipse(0,0,3.1,1.3,0,0,2*Math.PI);ctx.fillStyle="#d6ae9a";ctx.fill();ctx.restore();
      }else dot(ctx,x+Math.sin(t*v+i)*7,y,v*2+.4,`rgba(246,247,241,${v*.61+.2})`);
    }
    if(kind==="dawn")for(let i=0;i<3;i++){const x=665+i*26+Math.sin(t*.12)*13,y=124-i*8+Math.cos(t*.3+i)*3;stroke(ctx,[[x-4,y-2],[x,y],[x+5,y-3]],"#56625a",1.6);}
  }
  if(kind==="falls")for(let i=0;i<37;i++){
    const u=(rand()+t*(.31+rand()*.23))%1,x=843+rand()*15-u*u*18,y=145+u*201;
    stroke(ctx,[[x,y],[x-1,y+rand()*13+2]],"rgba(232,242,233,.67)",.65);
  }
  if(kind==="pond"){
    const xx=790+Math.sin(t*.6)*6,yy=267+Math.cos(t*.7)*2;
    stroke(ctx,[[xx-5,yy+1],[xx+8,yy-2]],"#725343",1.8);
    for(const m of [-1,1]){stroke(ctx,[[xx,yy],[xx-6,yy+m*7],[xx-2,yy+m*5],[xx,yy],[xx+6,yy+m*6]],"#d3c7a0",1);}
  }
  if(["pond","gorge","lake","landscape","moon"].includes(kind)){
    for(let i=0;i<9;i++){
      const x=rand()*width,y=350+rand()*59,u=(t*.15+rand())%1;
      ctx.beginPath();ctx.ellipse(x,y,3+u*29,.5+u*3,0,0,Math.PI*2);ctx.strokeStyle=`rgba(222,222,193,${(1-u)*.34})`;ctx.lineWidth=.8;ctx.stroke();
    }
  }
  if(kind==="gorge"||kind==="landscape"||kind==="falls") haze(ctx,650+Math.sin(t*.13)*40,272,220,13,"rgba(221,224,209,.23)");
}
export function mountLandscape(canvas:HTMLCanvasElement,kind:SceneKind,animate:boolean) {
  const ctx=canvas.getContext("2d");if(!ctx)return ()=>{};
  const staticArt=document.createElement("canvas");staticArt.width=width;staticArt.height=height;
  const paper=staticArt.getContext("2d");if(!paper)return ()=>{};
  scenery(paper,kind);
  let frame=0,previous=-100,visible=true;
  const draw=(t:number)=>{
    if(t-previous>=42||!animate) {
      previous=t;
      const w=canvas.width,h=canvas.height,scale=Math.max(w/width,h/height);
      // On a portrait screen the crop follows the illustrated subject.
      const ox=Math.max(w-width*scale,Math.min(0,w*.65-830*scale));
      ctx.setTransform(scale,0,0,scale,ox,(h-height*scale)/2);
      ctx.drawImage(staticArt,0,0);moving(ctx,kind,t/1000);
    }
    if(animate&&visible)frame=requestAnimationFrame(draw);
  };
  const resize=()=>{
    const r=canvas.getBoundingClientRect(),dpr=Math.min(window.devicePixelRatio||1,1.6);
    canvas.width=Math.max(1,Math.round(r.width*dpr));canvas.height=Math.max(1,Math.round(r.height*dpr));
    cancelAnimationFrame(frame);previous=-100;draw(0);
  };
  const observer=new ResizeObserver(resize);observer.observe(canvas);
  const visibility=new IntersectionObserver(entries=>{visible=entries[0]?.isIntersecting??true;cancelAnimationFrame(frame);if(visible)draw(performance.now());});visibility.observe(canvas);
  resize();
  return ()=>{cancelAnimationFrame(frame);observer.disconnect();visibility.disconnect();};
}
