import { useEffect, useRef, useState } from "react";
import { AudioLines, BookOpen, Check, Clock3, Expand, ExternalLink, Feather, Headphones, MapPin, Minimize, Pause, SlidersHorizontal, Sparkles, Square, SunMoon, Volume2, X } from "lucide-react";
import { placementLabel, poems } from "../poetry/poems";
import { genreGroup, type BookId } from "../poetry/secondary";
import { datingLabel } from "../poetry/dating";
import { VerseLandscape } from "./VerseLandscape";
import { sceneFor, sceneNames } from "./poemArt";
import { guides } from "./readingNotes";
import { startAmbience } from "./audio";
import { useLitPoems } from "./progress";
import { narrationPitches, narrationRates, useNarration, voiceLabel } from "./narration";
import "./learning.css";

interface ReaderProps {
  poemId:string;
  book?:BookId;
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
function ReaderBody({poem,book,onPoem,onPoet,onPlace,onYear,onClose,motion}:ReaderProps&{poem:Poem}) {
  const dialog=useRef<HTMLDialogElement>(null),scroll=useRef<HTMLDivElement>(null),closeRef=useRef(onClose);
  closeRef.current=onClose;
  const [tab,setTab]=useState<ReaderTab>("原文"),[anim,setAnim]=useState(motion),[ambience,setAmbience]=useState(false);
  const [highlight,setHighlight]=useState(-1),[voicePanel,setVoicePanel]=useState(false);
  const [full,setFull]=useState(false),[notice,setNotice]=useState("");
  const narrator=useNarration(setNotice),lit=useLitPoems();
  const kind=sceneFor(poem.title),guide=guides[kind],dating=poem.dating;
  const placeLinks=poem.placeLinks;
  const placement=poem.placements.find(item=>item.book.id===book)??poem.placements[0];
  const prose=genreGroup(poem.genre)==='文言文'||poem.genre.includes('赋');
  const related=poems.filter(p=>p.id!==poem.id).map(p=>({p,score:(p.poetId===poem.poetId?2:0)+p.themes.filter(t=>poem.themes.includes(t)).length})).filter(item=>item.score>0).sort((a,b)=>b.score-a.score).slice(0,3);
  useEffect(()=>{
    const el=dialog.current;if(!el)return;
    const previous=document.activeElement;el.showModal();
    const fullChange=()=>setFull(document.fullscreenElement===el);
    document.addEventListener("fullscreenchange",fullChange);
    return ()=>{document.removeEventListener("fullscreenchange",fullChange);el.close();if(previous instanceof HTMLElement&&previous.isConnected)previous.focus();};
  },[]);
  useEffect(()=>{
    if(tab==="原文"&&narrator.highlight>=0)scroll.current?.querySelector(`[data-verse-line="${narrator.highlight}"]`)?.scrollIntoView({block:"nearest"});
  },[tab,narrator.highlight]);
  useEffect(()=>{setAnim(motion);},[motion]);
  useEffect(()=>{
    if(!ambience)return;
    let stopped=false,release:(()=>void)|undefined;
    startAmbience(kind).then(stop=>{if(stopped)stop();else release=stop;}).catch(()=>{if(!stopped){setNotice("当前浏览器暂时无法播放环境声。");setAmbience(false);}});
    return ()=>{stopped=true;release?.();};
  },[ambience,kind]);
  function narrate(){
    if(narrator.playback==="reading"){narrator.stop();return;}
    changeTab("原文");
    narrator.read(poem.title+"。"+poem.poetId+"。",poem.lines);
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
        <div className="verse-controlbar"><span><Feather size={15}/>古典阅读</span><div>
          <button className="verse-icon" title={anim?"暂停画面":"开启画面动态"} aria-label={anim?"暂停画面":"开启画面动态"} aria-pressed={anim} onClick={()=>setAnim(!anim)}>{anim?<Pause/>:<SunMoon/>}</button>
          <button className="verse-icon" title={ambience?"关闭环境声":"开启环境声"} aria-label={ambience?"关闭环境声":"开启环境声"} aria-pressed={ambience} onClick={()=>setAmbience(!ambience)}><Headphones/></button>
          {document.fullscreenEnabled&&<button className="verse-icon" onClick={toggleFull} aria-label={full?"退出全屏阅读":"全屏阅读"} title={full?"退出全屏阅读":"全屏阅读"}>{full?<Minimize/>:<Expand/>}</button>}
          <button className="verse-icon" onClick={onClose} aria-label="关闭诗歌阅读" title="关闭诗歌阅读" autoFocus><X/></button>
        </div></div>
        <div className="verse-title">
          <span className="verse-class">{placement?placementLabel(placement):'拓展阅读'} {lit.includes(poem.id)&&<em><Check size={13}/>已点亮</em>}</span>
          <h2 id="verse-title">{poem.title}</h2>
          <p><b>{poem.dynasty==="隋唐"?"唐":poem.dynasty}</b><span className="verse-author" >{poem.poetId}</span><span>{poem.genre}</span></p>
        </div>
        <span className="verse-art-label">{sceneNames[kind]} · 诗意绘景</span>
      </div>
      <div className="verse-tabs" aria-label="阅读内容">{tabs.map(t=><button key={t} aria-pressed={tab===t} className={tab===t?"active":""} onClick={()=>changeTab(t)}>{t}</button>)}
        <div className="verse-voice-actions">
          <button className="verse-narrate" onClick={narrate} aria-pressed={narrator.playback==="reading"}>{narrator.playback==="reading"?<Square size={14}/>:<Volume2 size={16}/>}<span>{narrator.playback==="reading"?"停止朗读":"朗读"}</span></button>
          <button className="verse-voice-toggle" aria-label="朗读设置" title="朗读设置" aria-expanded={voicePanel} aria-controls={voicePanel?"verse-voice-controls":undefined} onClick={()=>setVoicePanel(!voicePanel)}><SlidersHorizontal size={16}/></button>
        </div>
      </div>
      {voicePanel&&<section className="verse-voice-panel" id="verse-voice-controls" aria-label="朗读设置">
        <label>中文声音<select aria-label="中文声音" value={narrator.voiceChoice} onChange={e=>narrator.update({voice:e.target.value})}>
          <option value="">{narrator.voices.length?"自动选择":"系统中文默认"}</option>
          {narrator.voices.map(voice=><option key={voice.voiceURI} value={voice.voiceURI}>{voiceLabel(voice)}</option>)}
        </select></label>
        <label>语速<select aria-label="语速" value={narrator.preferences.rate} onChange={e=>narrator.update({rate:Number(e.target.value)})}>
          {narrationRates.map(rate=><option key={rate.value} value={rate.value}>{rate.label}</option>)}
        </select></label>
        <label>音高<select aria-label="音高" value={narrator.preferences.pitch} onChange={e=>narrator.update({pitch:Number(e.target.value)})}>
          {narrationPitches.map(pitch=><option key={pitch.value} value={pitch.value}>{pitch.label}</option>)}
        </select></label>
        <button className="verse-preview" disabled={!narrator.supported} onClick={()=>narrator.playback==="preview"?narrator.stop():narrator.preview()}>
          {narrator.playback==="preview"?<Square size={14}/>:<Volume2 size={15}/>} {narrator.playback==="preview"?"停止试听":"试听"}
        </button>
        {narrator.voices.length<=1&&<p>中文声音由浏览器和系统提供。安装其他普通话语音后，重新打开页面即可选择。</p>}
      </section>}
      <div className="verse-content" ref={scroll}>
        {notice&&<p className="verse-notice" role="status"><AudioLines size={16}/>{notice}<button onClick={()=>setNotice("")} aria-label="收起提示"><X size={14}/></button></p>}
        {tab==="原文"&&<div className="verse-page verse-original"><div className={prose?"verse-text verse-prose":"verse-text"}>{poem.lines.map((line,i)=><p key={i} data-verse-line={i} className={narrator.highlight===i||highlight===i?"is-reading":""}><button onClick={()=>setHighlight(highlight===i?-1:i)} aria-pressed={highlight===i} title="点按高亮这一段">{line}</button></p>)}</div>
          <div className="verse-teacher"><BookOpen size={17}/><div><strong>一起读一读</strong><p>{guide?.notice??(prose?'选一段原文，先用自己的话复述，再对照注释看看有哪些文言词义值得记下。':`试着从《${poem.title}》中选一个让你看见画面或听见声音的词，再把那一句读给同学听。`)}</p></div></div></div>}
        {tab==="注释与译文"&&<div className="verse-page verse-notes"><section><h3>字词注释</h3>{poem.notes.length?<ul>{poem.notes.map((note,i)=><li key={i}>{note}</li>)}</ul>:<p>这首诗可以先按句朗读，再对照译文理解。</p>}</section>
          <section><h3>{prose?'分段译文':'逐句译文'}</h3>{poem.lines.map((line,i)=><div className="verse-translation" key={i}><strong>{line}</strong><p>{poem.translation[i]??"译文待校订"}</p></div>)}</section></div>}
        {tab==="背景与线索"&&<div className="verse-page verse-background">
          <section><h3>创作背景</h3><p>{poem.background}</p><div className="verse-tags">{Array.from(new Set([...(guide?[guide.tone]:[]),...poem.themes])).map(theme=><span key={theme}>{theme}</span>)}</div></section>
          <section><h3>循着诗句探索</h3><div className="verse-links"><button onClick={()=>{onClose();onPoet(poem.poetId);}}><Sparkles size={15}/>{poem.poetId}的星图</button>{dating&&<button onClick={()=>{onClose();onYear(dating.kind==="year"?dating.year:dating.years[0],poem.id);}}><Clock3 size={15}/>{datingLabel(dating)} · 时间长河</button>}{poem.places.map(place=><button key={place} onClick={()=>{onClose();onPlace(place);}}><MapPin size={15}/>{place} · {placeLinks.find(link=>link.id===place)?.role??"诗歌关联地点"}</button>)}</div>{!dating?<p className="verse-small">创作年份未确知。</p>:dating.kind!=="year"?<p className="verse-small">{dating.note}</p>:null}</section>
          {related.length>0&&<section><h3>延伸阅读</h3><div className="verse-links">{related.map(({p})=><button onClick={()=>onPoem(p.id)} key={p.id}><BookOpen size={15}/>{p.title} · {p.poetId}</button>)}</div></section>}
          <section className="verse-source"><h3>收录依据</h3><p>诗文参照　{poem.textualSource}</p>
            {poem.placements.length?<ul className="verse-placements">{poem.placements.map(item=><li key={item.book.id}>
              <span>{item.book.edition} · {placementLabel(item)}</span>
              <a href={item.source} target="_blank" rel="noreferrer">查看教材来源 <ExternalLink size={13}/></a>
            </li>)}</ul>:safeSource?<a href={poem.source} target="_blank" rel="noreferrer">查看资料来源 <ExternalLink size={13}/></a>:<p>{poem.source}</p>}
          </section>
        </div>}
      </div>
    </div>
  </dialog>;
}
export default function Reader(props:ReaderProps) {
  const poem=poems.find(p=>p.id===props.poemId);
  return poem?<ReaderBody {...props} key={poem.id} poem={poem}/>:null;
}



