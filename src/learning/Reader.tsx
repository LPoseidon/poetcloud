import { useEffect, useRef, useState } from "react";
import { AudioLines, BookOpen, Check, Clock3, Expand, ExternalLink, Feather, Headphones, MapPin, Minimize, Pause, Sparkles, Square, SunMoon, Volume2, X } from "lucide-react";
import { poems } from "../poetry/poems";
import { datingLabel } from "../poetry/dating";
import { VerseLandscape } from "./VerseLandscape";
import { sceneFor, sceneNames } from "./poemArt";
import { guides } from "./readingNotes";
import { startAmbience } from "./audio";
import { useLitPoems } from "./progress";
import "./learning.css";

interface ReaderProps {
  poemId:string;
  onPoem:(id:string)=>void;
  onPoet:(id:string)=>void;
  onPlace:(id:string)=>void;
  onYear:(year:number,poemId:string)=>void;
  onClose:()=>void;
  motion:boolean;
}
const tabs=["原文","注释与译文","背景与线索"] as const;
type ReaderTab=typeof tabs[number];
type Poem=typeof poems[number];
const grades=["拓展","一","二","三","四","五","六"];
function ReaderBody({poem,onPoem,onPoet,onPlace,onYear,onClose,motion}:ReaderProps&{poem:Poem}) {
  const dialog=useRef<HTMLDialogElement>(null),scroll=useRef<HTMLDivElement>(null),closeRef=useRef(onClose);
  closeRef.current=onClose;
  const [tab,setTab]=useState<ReaderTab>("原文"),[anim,setAnim]=useState(motion),[ambience,setAmbience]=useState(false);
  const [speaking,setSpeaking]=useState(false),[lineBeingRead,setLineBeingRead]=useState(-1),[highlight,setHighlight]=useState(-1);
  const [full,setFull]=useState(false),[notice,setNotice]=useState(""),[voiceReady,setVoiceReady]=useState(false);
  const speechSession=useRef(0),currentSpeech=useRef<SpeechSynthesisUtterance|null>(null),lit=useLitPoems();
  const kind=sceneFor(poem.title),guide=guides[kind],dating=poem.dating;
  const placeLinks=(poem as Poem&{placeLinks?:{id:string;role:string}[]}).placeLinks??[];
  const related=poems.filter(p=>p.id!==poem.id).map(p=>({p,score:(p.poetId===poem.poetId?2:0)+p.themes.filter(t=>poem.themes.includes(t)).length})).filter(item=>item.score>0).sort((a,b)=>b.score-a.score).slice(0,3);
  useEffect(()=>{
    const el=dialog.current;if(!el)return;
    const previous=document.activeElement;el.showModal();
    const fullChange=()=>setFull(document.fullscreenElement===el);
    document.addEventListener("fullscreenchange",fullChange);
    const synth=window.speechSynthesis;
    const voices=()=>setVoiceReady(!!synth&&(!synth.getVoices().length||synth.getVoices().some(v=>/^zh|^cmn/i.test(v.lang))));
    voices();synth?.addEventListener("voiceschanged",voices);
    return ()=>{speechSession.current++;if(currentSpeech.current)synth?.cancel();currentSpeech.current=null;synth?.removeEventListener("voiceschanged",voices);document.removeEventListener("fullscreenchange",fullChange);el.close();if(previous instanceof HTMLElement&&previous.isConnected)previous.focus();};
  },[]);
  useEffect(()=>{setAnim(motion);},[motion]);
  useEffect(()=>{
    if(!ambience)return;
    let stopped=false,release:(()=>void)|undefined;
    startAmbience(kind).then(stop=>{if(stopped)stop();else release=stop;}).catch(()=>{if(!stopped){setNotice("当前浏览器暂时无法播放环境声。");setAmbience(false);}});
    return ()=>{stopped=true;release?.();};
  },[ambience,kind]);
  function narrate(){
    if(speaking){speechSession.current++;window.speechSynthesis.cancel();currentSpeech.current=null;setSpeaking(false);setLineBeingRead(-1);return;}
    if(!voiceReady){setNotice("设备尚未提供中文朗读声音，可在系统语音设置中添加普通话语音。");return;}
    const synth=window.speechSynthesis,voice=synth.getVoices().find(v=>/^zh[-_]CN|^cmn[-_]Hans/i.test(v.lang))??synth.getVoices().find(v=>/^zh|^cmn/i.test(v.lang));
    const session=++speechSession.current;
    const lines=[poem.title+"。"+poem.poetId+"。",...poem.lines];
    setSpeaking(true);setNotice("");setTab("原文");
    const read=(index:number)=>{
      if(session!==speechSession.current)return;
      if(index===lines.length){currentSpeech.current=null;setSpeaking(false);setLineBeingRead(-1);return;}
      const utterance=new SpeechSynthesisUtterance(lines[index]);currentSpeech.current=utterance;
      utterance.lang=voice?.lang??"zh-CN";if(voice)utterance.voice=voice;utterance.rate=.82;
      utterance.onstart=()=>{if(session===speechSession.current)setLineBeingRead(index-1);};
      utterance.onend=()=>read(index+1);
      utterance.onerror=()=>{if(session===speechSession.current){currentSpeech.current=null;setSpeaking(false);setLineBeingRead(-1);setNotice("系统未能完成朗读，请检查设备的中文语音设置。");}};
      synth.speak(utterance);
    };
    read(0);
  }
  async function toggleFull(){
    try{if(document.fullscreenElement===dialog.current)await document.exitFullscreen();else await dialog.current?.requestFullscreen();}
    catch{setNotice("当前浏览器限制了全屏显示，可使用浏览器的全屏功能投屏。");}
  }
  function changeTab(value:ReaderTab){setTab(value);if(scroll.current)scroll.current.scrollTop=0;}
  const safeSource=/^https?:\/\/\S+$/i.test(poem.source);
  return <dialog ref={dialog} className="verse-dialog learning-surface" aria-labelledby="verse-title" onCancel={e=>{e.preventDefault();closeRef.current();}} onClick={e=>{if(e.target===dialog.current){const r=dialog.current.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)onClose();}}}>
    <div className="verse-shell">
      <div className="verse-hero">
        <VerseLandscape kind={kind} motion={anim}/>
        <div className="verse-hero-shade"/>
        <div className="verse-controlbar"><span><Feather size={15}/>诗歌意境</span><div>
          <button className="verse-icon" title={anim?"暂停画面":"开启画面动态"} aria-label={anim?"暂停画面":"开启画面动态"} aria-pressed={anim} onClick={()=>setAnim(!anim)}>{anim?<Pause/>:<SunMoon/>}</button>
          <button className="verse-icon" title={ambience?"关闭环境声":"开启环境声"} aria-label={ambience?"关闭环境声":"开启环境声"} aria-pressed={ambience} onClick={()=>setAmbience(!ambience)}><Headphones/></button>
          {document.fullscreenEnabled&&<button className="verse-icon" onClick={toggleFull} aria-label={full?"退出全屏阅读":"全屏阅读"} title={full?"退出全屏阅读":"全屏阅读"}>{full?<Minimize/>:<Expand/>}</button>}
          <button className="verse-icon" onClick={onClose} aria-label="关闭诗歌阅读" title="关闭诗歌阅读" autoFocus><X/></button>
        </div></div>
        <div className="verse-title">
          <span className="verse-class">{poem.grade?`${grades[poem.grade]}年级${poem.term}册 · ${poem.section}`:poem.section} {lit.includes(poem.id)&&<em><Check size={13}/>已点亮</em>}</span>
          <h2 id="verse-title">{poem.title}</h2>
          <p><b>{poem.dynasty==="隋唐"?"唐":poem.dynasty}</b><span className="verse-author" >{poem.poetId}</span><span>{poem.genre}</span></p>
        </div>
        <span className="verse-art-label">{sceneNames[kind]} · 诗意绘景</span>
      </div>
      <div className="verse-tabs" aria-label="阅读内容">{tabs.map(t=><button key={t} aria-pressed={tab===t} className={tab===t?"active":""} onClick={()=>changeTab(t)}>{t}</button>)}<button className="verse-narrate" onClick={narrate} aria-pressed={speaking}>{speaking?<Square size={14}/>:<Volume2 size={16}/>}<span>{speaking?"停止朗读":"朗读"}</span></button></div>
      <div className="verse-content" ref={scroll}>
        {notice&&<p className="verse-notice" role="status"><AudioLines size={16}/>{notice}<button onClick={()=>setNotice("")} aria-label="收起提示"><X size={14}/></button></p>}
        {tab==="原文"&&<div className="verse-page verse-original"><div className="verse-text">{poem.lines.map((line,i)=><p key={i} className={lineBeingRead===i||highlight===i?"is-reading":""}><button onClick={()=>setHighlight(highlight===i?-1:i)} aria-pressed={highlight===i} title="点按高亮这一联">{line}</button></p>)}</div>
          <div className="verse-teacher"><BookOpen size={17}/><div><strong>一起读一读</strong><p>{guide?.notice??`试着从《${poem.title}》中选一个让你看见画面或听见声音的词，再把那一句读给同学听。`}</p></div></div></div>}
        {tab==="注释与译文"&&<div className="verse-page verse-notes"><section><h3>字词注释</h3>{poem.notes.length?<ul>{poem.notes.map((note,i)=><li key={i}>{note}</li>)}</ul>:<p>这首诗可以先按句朗读，再对照译文理解。</p>}</section>
          <section><h3>逐句译文</h3>{poem.lines.map((line,i)=><div className="verse-translation" key={i}><strong>{line}</strong><p>{poem.translation[i]??"本句译文待校订"}</p></div>)}</section></div>}
        {tab==="背景与线索"&&<div className="verse-page verse-background">
          <section><h3>创作背景</h3><p>{poem.background}</p><div className="verse-tags">{Array.from(new Set([...(guide?[guide.tone]:[]),...poem.themes])).map(theme=><span key={theme}>{theme}</span>)}</div></section>
          <section><h3>循着诗句探索</h3><div className="verse-links"><button onClick={()=>{onClose();onPoet(poem.poetId);}}><Sparkles size={15}/>{poem.poetId}的星图</button>{dating&&<button onClick={()=>{onClose();onYear(dating.kind==="year"?dating.year:dating.years[0],poem.id);}}><Clock3 size={15}/>{datingLabel(dating)} · 时间长河</button>}{poem.places.map(place=><button key={place} onClick={()=>{onClose();onPlace(place);}}><MapPin size={15}/>{place} · {placeLinks.find(link=>link.id===place)?.role??"诗歌关联地点"}</button>)}</div>{!dating?<p className="verse-small">创作年份未确知。</p>:dating.kind!=="year"?<p className="verse-small">{dating.note}</p>:null}</section>
          {related.length>0&&<section><h3>再读一首</h3><div className="verse-links">{related.map(({p})=><button onClick={()=>onPoem(p.id)} key={p.id}><BookOpen size={15}/>{p.title} · {p.poetId}</button>)}</div></section>}
          <section className="verse-source"><h3>收录依据</h3><p>{poem.edition} · {poem.status}</p><p>诗文参照　{poem.textualSource}</p>{safeSource?<a href={poem.source} target="_blank" rel="noreferrer">查看资料来源 <ExternalLink size={13}/></a>:<p>{poem.source}</p>}</section>
        </div>}
      </div>
    </div>
  </dialog>;
}
export default function Reader(props:ReaderProps) {
  const poem=poems.find(p=>p.id===props.poemId);
  return poem?<ReaderBody {...props} key={poem.id} poem={poem}/>:null;
}



