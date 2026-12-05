import { useEffect, useImperativeHandle, useRef, forwardRef } from 'react'
import * as T from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { BloomEffect, EffectComposer, EffectPass, RenderPass } from 'postprocessing'
import { eras, knownRelations, random, stars } from './model'

export interface MapControl { zoom:(factor:number)=>void; reset:()=>void; focus:(id:string)=>void }
interface Props {
  selected:string; visible:Set<string>; visiblePoems:Set<string>; motion:boolean; roaming:boolean; labels:boolean; trails:boolean; lit:string[]
  onPoet:(id:string)=>void; onPoem:(id:string)=>void; onRelation:(id:string)=>void; onRenderer:(name:string)=>void
}
type Hit = {x:number;y:number;r:number;id:string;type:'poet'|'poem'}
const tau=Math.PI*2
const palette = ['#c5daee','#bdd7ff','#d5c8e6','#f5dfac']
const starVectors=stars.map(s=>new T.Vector3(...s.pos))
const byId=new Map(stars.map((s,i)=>[s.id,i]))
function rgba(hex:string,a:number) {
  const n=parseInt(hex.slice(1),16); return `rgba(${n>>16},${(n>>8)&255},${n&255},${a})`
}
function createDust() {
  const rng=random(7319), pos:number[]=[], color:number[]=[], radii:number[]=[]
  function add(x:number,y:number,z:number,hex:string,intensity:number,r:number) {
    const c=new T.Color(hex).multiplyScalar(intensity)
    pos.push(x,y,z);color.push(c.r,c.g,c.b);radii.push(r)
  }
  for (let i=0;i<2300;i++) add((rng()-.5)*290,(rng()-.5)*195,(rng()-.5)*110,palette[i%4],.22+rng()*.7,.6+rng()*1.4)
  for (const e of eras) {
    const weight=Math.max(30,Math.min(4000,stars.filter(s=>s.dynasty===e.name).length*95))
    for(let i=0;i<weight;i++){
      const radius=Math.pow(rng(),.56)* (e.name==='隋唐'?29:12)
      const angle=radius*.105+(i%3)*tau/3+(rng()-.5)*1.48
      const dx=Math.cos(angle)*radius,dy=Math.sin(angle)*radius*.36+(rng()-.5)*3
      add(e.x+dx,e.y+dy+dx*.27,(rng()-.5)*4,e.color,.17+rng()*.7,.55+rng()*1.25)
    }
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  geo.setAttribute('color',new T.Float32BufferAttribute(color,3))
  geo.setAttribute('radius',new T.Float32BufferAttribute(radii,1))
  const mat=new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,vertexColors:true,
    uniforms:{ratio:{value:1},time:{value:0}},vertexShader:`
    attribute float radius; varying vec3 tint;uniform float ratio;uniform float time;
    void main(){tint=color;vec3 p=position;p.x+=.12*sin(time*.07+p.y);vec4 mv=modelViewMatrix*vec4(p,1.);
    gl_PointSize=clamp(radius*ratio*94./max(20.,-mv.z),1.,5.*ratio);gl_Position=projectionMatrix*mv;}`,
    fragmentShader:`varying vec3 tint;void main(){float d=length(gl_PointCoord-.5)*2.;if(d>1.)discard;gl_FragColor=vec4(tint,.85*(1.-d*d));}`})
  return new T.Points(geo,mat)
}
function createStarCores() {
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute(stars.flatMap(s=>s.pos), 3))
  geometry.setAttribute('color', new T.Float32BufferAttribute(stars.flatMap(s=>new T.Color(s.color).toArray()), 3))
  geometry.setAttribute('strength', new T.BufferAttribute(new Float32Array(stars.length), 1))
  const material = new T.ShaderMaterial({
    transparent:true, depthWrite:false, blending:T.AdditiveBlending, vertexColors:true,
    uniforms:{ratio:{value:1}},
    vertexShader:`
      attribute float strength; varying vec3 tint; varying float level; uniform float ratio;
      void main(){vec4 mv=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*mv;
      gl_PointSize=clamp(800./max(17.,-mv.z),4.,18.)*ratio;tint=color;level=strength;}`,
    fragmentShader:`
      varying vec3 tint; varying float level;
      void main(){float t=length(gl_PointCoord-.5)*2.;if(t>1.)discard;
      gl_FragColor=vec4(tint*(2.6*level),exp(-t*t*9.)*.8*level);}`
  })
  return new T.Points(geometry,material)
}
function glowStamp(color:string){
  const c=document.createElement('canvas');c.width=c.height=128
  const g=c.getContext('2d')!; const grad=g.createRadialGradient(64,64,0,64,64,64)
  ;[[0,'#ffffff'],[.047,'#ffffef'],[.095,color],[.15,rgba(color,.8)],[.25,rgba(color,.33)],[.55,rgba(color,.08)],[1,rgba(color,0)]].forEach(([n,s])=>grad.addColorStop(Number(n),String(s)))
  g.fillStyle=grad;g.fillRect(0,0,128,128)
  return c
}
function flare(ctx:CanvasRenderingContext2D,x:number,y:number,length:number,width:number,color:string,angle:number){
  ctx.save();ctx.translate(x,y);ctx.rotate(angle)
  const gradient=ctx.createLinearGradient(-length,0,length,0)
  gradient.addColorStop(0,rgba(color,0));gradient.addColorStop(.46,rgba(color,.7));gradient.addColorStop(.5,'#fffcdf');gradient.addColorStop(.54,rgba(color,.7));gradient.addColorStop(1,rgba(color,0))
  ctx.fillStyle=gradient;ctx.beginPath();ctx.moveTo(-length,0);ctx.lineTo(-width,width*.48);ctx.lineTo(0,width);ctx.lineTo(width,width*.48);ctx.lineTo(length,0);ctx.lineTo(width,-width*.48);ctx.lineTo(0,-width);ctx.lineTo(-width,-width*.48);ctx.fill();ctx.restore()
}
export default forwardRef<MapControl,Props>(function StellarMap(props,ref) {
  const host=useRef<HTMLDivElement>(null),web=useRef<HTMLCanvasElement>(null),surface=useRef<HTMLCanvasElement>(null)
  const current=useRef(props);current.current=props
  const api=useRef<MapControl>({zoom:()=>{},focus:()=>{},reset:()=>{}})
  useImperativeHandle(ref,()=>({zoom:v=>api.current.zoom(v),focus:id=>api.current.focus(id),reset:()=>api.current.reset()}),[])
  useEffect(()=>{
    const el=host.current!,canvas=surface.current!,ctx=canvas.getContext('2d')!
    const camera=new T.PerspectiveCamera(40,1,.1,600),scene=new T.Scene(),dust=createDust(),cores=createStarCores()
    scene.add(dust,cores)
    let renderer:T.WebGLRenderer|null=null
    let composer:EffectComposer|null=null
    try {
      const context=web.current!.getContext('webgl2',{alpha:true,antialias:false,premultipliedAlpha:true})
      if(context) renderer=new T.WebGLRenderer({canvas:web.current!,context,alpha:true,antialias:false})
    } catch { /* The projected star atlas also supports canvas-only devices. */ }
    current.current.onRenderer(renderer?'WebGL 3D':'二维星图')
    if(renderer) {
      renderer.setClearColor(0,1)
      try {
        composer=new EffectComposer(renderer,{frameBufferType:T.HalfFloatType})
        composer.addPass(new RenderPass(scene,camera))
        composer.addPass(new EffectPass(camera,new BloomEffect({intensity:.38,luminanceThreshold:.64,mipmapBlur:true,levels:4})))
      } catch { composer?.dispose();composer=null }
    }
    const controls=new OrbitControls(camera,canvas);controls.enableDamping=true;controls.dampingFactor=.09
    controls.minDistance=17;controls.maxDistance=225;controls.rotateSpeed=.58;controls.zoomSpeed=.85;controls.autoRotateSpeed=.28
    const world=new T.Vector3(),projected=new T.Vector3()
    let width=1,height=1,dpr=1,homeDistance=100,elapsed=0,raf=0,last=0,lastDraw=0,sampleTime=0,sampleFrames=0,degraded=false
    let target:T.Vector3|null=null,eye:T.Vector3|null=null,hits:Hit[]=[],segments:{x:number;y:number;xx:number;yy:number;id:string}[]=[]
    const astro=new Map<string,HTMLCanvasElement>(),savedPoints={x:0,y:0},fallbackStars=Array.from({length:650},(_,i)=>{const rng=random(i*27449+73);return new T.Vector3((rng()-.5)*146,(rng()-.5)*96,(rng()-.5)*42)})
    let hovered='',hasInteracted=false
    function stamp(color:string){if(!astro.has(color))astro.set(color,glowStamp(color));return astro.get(color)!}
    const rescale=()=>{const rect=el.getBoundingClientRect();width=Math.max(1,rect.width);height=Math.max(1,rect.height)
      homeDistance=Math.max(67,Math.min(175,100/(2*Math.tan(20*Math.PI/180)*width/height)))
      dpr=Math.min(window.devicePixelRatio||1,degraded?1:1.6)
      canvas.width=Math.round(width*dpr);canvas.height=Math.round(height*dpr);ctx.setTransform(dpr,0,0,dpr,0,0)
      renderer?.setPixelRatio(dpr);renderer?.setSize(width,height,false);composer?.setSize(width,height,false)
      dust.material.uniforms.ratio.value=dpr;cores.material.uniforms.ratio.value=dpr
      camera.aspect=width/height;camera.updateProjectionMatrix()
      if(!hasInteracted){camera.position.set(0,0,homeDistance);controls.target.set(0,0,0);controls.update()}
    }
    const observer=new ResizeObserver(rescale);observer.observe(el);rescale()
    function toScreen(v:T.Vector3){projected.copy(v).project(camera);return{x:(projected.x+1)*width*.5,y:(1-projected.y)*height*.5,on:projected.z>-1&&projected.z<1}}
    api.current={
      zoom(f){hasInteracted=true;target=controls.target.clone();const dir=camera.position.clone().sub(target);eye=dir.setLength(T.MathUtils.clamp(dir.length()/f,17,220)).add(target)},
      focus(id){const i=byId.get(id);if(i===undefined)return;hasInteracted=true;target=starVectors[i].clone();eye=camera.position.clone().sub(controls.target).setLength(homeDistance*.69).add(target)},
      reset(){hasInteracted=false;target=new T.Vector3();eye=new T.Vector3(0,0,homeDistance)}
    }
    const cancelFlight=()=>{target=null;eye=null;hasInteracted=true}
    controls.addEventListener('start',cancelFlight)
    const gradientLine=(x:number,y:number,xx:number,yy:number,color:string,alpha:number,dashed=false)=>{
      ctx.strokeStyle=rgba(color,alpha);ctx.lineWidth=.85;ctx.setLineDash(dashed?[3,5]:[]);ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(xx,yy);ctx.stroke();ctx.setLineDash([])
    }
    let visibleCores:Set<string>|null=null, selectedCore=''
    function render(now:number){
      raf=requestAnimationFrame(render)
      if(document.hidden||now-lastDraw<(degraded?32:21))return
      const dt=Math.min(.12,(now-(last||now))/1000);last=now;lastDraw=now
      const state=current.current
      if(state.motion)elapsed+=dt
      if(eye&&target){const fraction=state.motion?1-Math.exp(-dt*5.8):1;camera.position.lerp(eye,fraction);controls.target.lerp(target,fraction)
        if(camera.position.distanceToSquared(eye)<.00025){eye=null;target=null}}
      controls.autoRotate=state.roaming&&state.motion&&!eye;controls.update(dt)
      camera.updateMatrixWorld()
      dust.rotation.z=state.motion?Math.sin(elapsed*.022)*.021:dust.rotation.z
      dust.material.uniforms.time.value=elapsed
      if(visibleCores!==state.visible||selectedCore!==state.selected){
        const strength=cores.geometry.getAttribute('strength')
        for(const s of stars)strength.setX(s.index,state.visible.has(s.id)?(s.id===state.selected?.95:s.featured?.60:.24):.05)
        strength.needsUpdate=true;visibleCores=state.visible;selectedCore=state.selected
      }
      if(composer&&!degraded)composer.render(dt);else renderer?.render(scene,camera)
      ctx.clearRect(0,0,width,height);hits=[];segments=[]
      if(!renderer){ctx.fillStyle='#c5d4eb';for(let i=0;i<fallbackStars.length;i++){const p=toScreen(fallbackStars[i]);ctx.globalAlpha=.19+(i%5)*.13;ctx.fillRect(p.x,p.y,i%6===0?1.4:.8,1)}ctx.globalAlpha=1}
      const screen=starVectors.map(toScreen),zoom=homeDistance/camera.position.distanceTo(controls.target)
      for(const rel of knownRelations){
        const i=byId.get(rel.from),j=byId.get(rel.to);if(i===undefined||j===undefined)continue
        const a=screen[i],b=screen[j];if(!a.on||!b.on)continue
        const relevant=rel.from===state.selected||rel.to===state.selected
        const color=/相遇/.test(rel.type)?'#edc477':/亲属/.test(rel.type)?'#d49b99':/师/.test(rel.type)?'#91c9a0':/唱和|赠/.test(rel.type)?'#c2a1da':/同代|同地|影响/.test(rel.type)?'#afb4c3':'#93bfdc'
        const visible=state.visible.has(rel.from)&&state.visible.has(rel.to)
        if(state.trails){gradientLine(a.x,a.y,b.x,b.y,color,visible?(relevant?.62:.29):.065,/同代|同地|影响/.test(rel.type))
          if(visible)segments.push({x:a.x,y:a.y,xx:b.x,yy:b.y,id:rel.id})
          if(state.motion&&visible){const t=(elapsed*.078+(i+j)*.137)%1;const x=a.x+(b.x-a.x)*t,y=a.y+(b.y-a.y)*t;ctx.fillStyle=rgba(color,relevant?.8:.45);ctx.beginPath();ctx.arc(x,y,relevant?1.6:1,0,tau);ctx.fill()}
        }
      }
      const candidates:{id:string;text:string;x:number;y:number;color:string;priority:number;active:boolean;small:boolean}[]=[]
      const circles:{x:number;y:number;r:number}[]=[]
      for(const s of stars){
        const p=screen[s.index];if(!p.on||p.x< -50||p.x>width+50||p.y< -50||p.y>height+50)continue
        const i=s.index,active=s.id===state.selected,over=hovered===s.id,visible=state.visible.has(s.id)
        const relevant=knownRelations.some(r=>(r.from===state.selected&&r.to===s.id)||(r.to===state.selected&&r.from===s.id))
        const dimUnrelated=zoom>1.25&&!relevant&&!active&&!over
        const lum=visible?(active||over?1:relevant?.99:dimUnrelated?.37:s.featured?.86:.57):.14
        const size=(active?6.3:s.size)*(s.featured?1:.63)*Math.pow(zoom,.45)
        const breath=state.motion?1+Math.sin(elapsed*1.1+i)*.055:1
        const radius=Math.max(5,size*(active?8:5.6))*breath
        ctx.globalAlpha=lum; ctx.globalCompositeOperation='lighter';ctx.drawImage(stamp(s.color),p.x-radius,p.y-radius,radius*2,radius*2)
        if(s.featured||active){flare(ctx,p.x,p.y,radius*(active?1.13:.88),Math.max(.6,size*.29),s.color,-.12);flare(ctx,p.x,p.y,radius*(active?.88:.66),Math.max(.55,size*.23),s.color,1.45)}
        ctx.globalCompositeOperation='source-over';ctx.globalAlpha=1
        if(active){const focusRadius=radius*.59;ctx.strokeStyle=rgba(s.color,.73);ctx.lineWidth=.8;ctx.beginPath();ctx.arc(p.x,p.y,focusRadius,0,tau);ctx.stroke()
          ctx.setLineDash([1.5,4.5]);ctx.strokeStyle=rgba(s.color,.47);ctx.beginPath();ctx.arc(p.x,p.y,focusRadius+5,0,tau);ctx.stroke();ctx.setLineDash([])}
        hits.push({x:p.x,y:p.y,r:active?19:Math.max(7,size*2.1),id:s.id,type:'poet'})
        if(visible&&(active||s.featured))circles.push({x:p.x,y:p.y,r:active?20:8})
        if(state.labels&&visible&&(active||over||s.featured||zoom>1.22))candidates.push({id:s.id,text:s.name,x:p.x,y:p.y+(active?radius*.68:Math.max(10,radius*.33)),color:s.color,priority:active?-5:over?-4:i,active,small:false})
        for(let k=0;k<s.works.length;k++){
          const poem=s.works[k],lit=state.lit.includes(poem.id),visiblePoem=state.visiblePoems.has(poem.id)
          const a=tau*(k*.381966+i*.267)+elapsed*.032/(1+(k%3)*.3),r=2.75+Math.sqrt(k)*1.18
          function orbit(t:number){world.copy(starVectors[i]);world.x+=r*Math.cos(t);world.y+=r*(Math.sin(t)*.43+Math.cos(t)*.2);world.z+=r*Math.sin(t)*.72;return toScreen(world)}
          const o=orbit(a)
          if(active&&k<3){ctx.beginPath();for(let n=0;n<=64;n++){const q=orbit(tau*n/64);if(n===0)ctx.moveTo(q.x,q.y);else ctx.lineTo(q.x,q.y)}ctx.strokeStyle=rgba(s.color,.14);ctx.lineWidth=.8;ctx.stroke()}
          ctx.fillStyle=lit&&visiblePoem?'#95f5cd':rgba(s.color,(visiblePoem?(active?.9:.68):.19)*lum)
          ctx.beginPath();ctx.arc(o.x,o.y,lit&&visiblePoem?2.9:active?2:1.45,0,tau);ctx.fill()
          if(state.motion&&active){const prev=orbit(a-.12);gradientLine(prev.x,prev.y,o.x,o.y,s.color,.42)}
          hits.push({x:o.x,y:o.y,r:active?6:4,id:poem.id,type:'poem'})
          if(state.labels&&visiblePoem&&(hovered===poem.id||active&&zoom>1.35))candidates.push({id:poem.id,text:poem.title,x:o.x,y:o.y+10,color:'#d9d8c5',priority:hovered===poem.id?-4:60+k,active:false,small:true})
        }
      }
      const occupied:{x:number;y:number;w:number;h:number}[]=[]
      for(const l of candidates.sort((a,b)=>a.priority-b.priority)){
        const fs=l.active?19:l.small?12:15
        ctx.font=`${l.active?'600':'500'} ${fs}px "STSong","SimSun",serif`
        const measure=ctx.measureText(l.text).width+8,w=measure+(l.active?16:0),h=fs+7
        const x=l.x-w/2,y=l.y
        if(x<1||x+w>width||y<2||y+h>height)continue
        if(occupied.some(b=>x<b.x+b.w&&x+w>b.x&&y<b.y+b.h&&y+h>b.y)||(!l.active&&circles.some(c=>c.x+c.r>x&&c.x-c.r<x+w&&c.y+c.r>y&&c.y-c.r<y+h)))continue
        occupied.push({x:x-2,y:y-2,w:w+4,h:h+4})
        if(l.active){ctx.fillStyle='rgba(27,28,29,.84)';ctx.fillRect(x,y,w,h);ctx.lineWidth=.7;ctx.strokeStyle=rgba(l.color,.58);ctx.strokeRect(x+.5,y+.5,w-1,h-1)}
        ctx.textAlign='center';ctx.textBaseline='middle';ctx.strokeStyle='rgba(6,11,20,.92)';ctx.lineWidth=3.3;ctx.lineJoin='round'
        ctx.strokeText(l.text,l.x,y+h*.52);ctx.fillStyle=l.active?l.color:l.small?'#c3cace':'#e2e5e5';ctx.fillText(l.text,l.x,y+h*.52)
        hits.push({x:l.x,y:y+h*.54,r:Math.min(w/2,19),id:l.id,type:l.small?'poem':'poet'})
      }
      sampleTime+=dt;sampleFrames++
      if(!degraded&&sampleTime>4){if(sampleFrames/sampleTime<23){degraded=true;dust.geometry.setDrawRange(0,Math.floor(dust.geometry.attributes.position.count*.65));rescale()}sampleTime=0;sampleFrames=0}
    }
    const hit=(x:number,y:number)=>hits.map(h=>({h,d:Math.hypot(x-h.x,y-h.y)})).filter(v=>v.d<v.h.r).sort((a,b)=>a.d-b.d)[0]?.h
    const lineHit=(x:number,y:number)=>segments.find(s=>{const dx=s.xx-s.x,dy=s.yy-s.y,t=((x-s.x)*dx+(y-s.y)*dy)/(dx*dx+dy*dy||1);return t>.05&&t<.95&&Math.hypot(x-s.x-t*dx,y-s.y-t*dy)<5})
    function coords(e:PointerEvent){const box=canvas.getBoundingClientRect();return {x:e.clientX-box.left,y:e.clientY-box.top}}
    function down(e:PointerEvent){Object.assign(savedPoints,coords(e))}
    function up(e:PointerEvent){const {x,y}=coords(e);if(e.button!==0||Math.hypot(savedPoints.x-x,savedPoints.y-y)>5)return
      const h=hit(x,y);if(h){if(h.type==='poet')current.current.onPoet(h.id);else current.current.onPoem(h.id)}else{const l=lineHit(x,y);if(l)current.current.onRelation(l.id)}}
    function move(e:PointerEvent){const p=coords(e);const h=hit(p.x,p.y);hovered=h?.id??'';canvas.style.cursor=h||lineHit(p.x,p.y)?'pointer':'grab'}
    const leave=()=>{hovered=''}
    const contextLost=(e:Event)=>{e.preventDefault();composer?.dispose();composer=null;renderer?.dispose();renderer=null;current.current.onRenderer('二维星图')}
    const webCanvas=web.current!
    webCanvas.addEventListener('webglcontextlost',contextLost)
    canvas.addEventListener('pointerdown',down);canvas.addEventListener('pointerup',up);canvas.addEventListener('pointermove',move);canvas.addEventListener('pointerleave',leave)
    raf=requestAnimationFrame(render)
    return ()=>{cancelAnimationFrame(raf);controls.dispose();dust.geometry.dispose();dust.material.dispose();cores.geometry.dispose();cores.material.dispose();composer?.dispose();renderer?.dispose();observer.disconnect();canvas.removeEventListener('pointerdown',down);canvas.removeEventListener('pointerup',up);canvas.removeEventListener('pointermove',move);canvas.removeEventListener('pointerleave',leave);webCanvas.removeEventListener('webglcontextlost',contextLost)}
  },[])
  return <div ref={host} className="stellar-surface"><canvas ref={web} aria-hidden="true"/><canvas ref={surface} role="img" aria-label="三维诗词星图。拖动旋转、滚轮缩放、点击恒星探索诗人，也可通过顶部搜索定位。"/></div>
})


