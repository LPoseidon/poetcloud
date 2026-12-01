import { useEffect, useRef } from 'react'
import { SkipForward } from 'lucide-react'
import { random } from './model'
const verses=['千年前，有人仰望明月。','有人独坐江边，有人远行万里。','他们将思念、山河与人生写进诗里。','今天，让我们循着星光，与他们相遇。']
export default function Prelude({onFinish,onReduce}:{onFinish:()=>void;onReduce:()=>void}){
  const canvas=useRef<HTMLCanvasElement>(null),caption=useRef<HTMLSpanElement>(null),finish=useRef(onFinish);finish.current=onFinish
  useEffect(()=>{
    const c=canvas.current!,g=c.getContext('2d')!,mask=document.createElement('canvas');mask.width=c.width=610;mask.height=c.height=84
    const m=mask.getContext('2d')!;m.font='600 51px "STSong","SimSun",serif';m.textAlign='center';m.textBaseline='middle';m.fillText('诗云 · 千年诗海',305,42)
    const raw=m.getImageData(0,0,610,84).data,rng=random(27),pts:{x:number;y:number;dx:number;dy:number;o:number}[]=[]
    for(let y=0;y<84;y+=2)for(let x=0;x<610;x+=2)if(raw[(y*610+x)*4+3]>80)pts.push({x,y,dx:(rng()-.5)*420,dy:(rng()-.5)*130,o:.4+rng()*.6})
    let raf=0;const start=performance.now()
    function frame(t:number){const age=(t-start)/1000,progress=1-Math.pow(1-Math.min(age/1.3,1),3);g.clearRect(0,0,610,84);g.fillStyle='#e8d7a7'
      for(const p of pts){g.globalAlpha=p.o;g.fillRect(p.x+p.dx*(1-progress),p.y+p.dy*(1-progress),1.8,1.8)}
      if(caption.current){
        const index=Math.min(3,Math.floor(age/1.9))
        const progressInLine=age-index*1.9
        caption.current.textContent=verses[index]
        caption.current.style.opacity=String(Math.min(1,progressInLine/.35,(1.9-progressInLine)/.3))
      }
      if(age>=7.7){finish.current();return}raf=requestAnimationFrame(frame)}
    raf=requestAnimationFrame(frame);return()=>cancelAnimationFrame(raf)
  },[])
  return <div className="prelude"><canvas ref={canvas} aria-label="诗云·千年诗海"/><span ref={caption}/><div><button onClick={onReduce}>减少动态</button><button onClick={onFinish}>跳过序章 <SkipForward size={12}/></button></div></div>
}
