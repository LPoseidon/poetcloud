import { useEffect, useMemo, useState } from "react";
import { BookMarked, BookOpen, Check, ChevronLeft, ChevronRight, Feather, Layers, ListFilter, Orbit, Search, Sparkles, Stars, X } from "lucide-react";
import { poems } from "../poetry/poems";
import { Challenge } from "./Challenge";
import { useLitPoems } from "./progress";
import { sceneFor } from "./poemArt";
import { VerseLandscape } from "./VerseLandscape";
import "./learning.css";

interface LearningProps {
  onPoem:(id:string)=>void;
  onPoet:(id:string)=>void;
  initialGrade?:number;
  onGrade?:(grade:number)=>void;
  onTheme?:(theme:string)=>void;
}
const gradeLabels=["全部年级","一年级","二年级","三年级","四年级","五年级","六年级"];
const channels=[{name:"分册学习",icon:BookOpen},{name:"主题学习",icon:Layers},{name:"知识挑战",icon:Sparkles},{name:"学习星图",icon:Orbit}] as const;
type Channel=typeof channels[number]["name"];
const pageSize=12;
function ProgressMap({ids,onPoem}:{ids:string[];onPoem:(id:string)=>void}) {
  const items=poems.filter(p=>ids.includes(p.id));
  return <div className="learn-progress"><div><Stars size={27}/><h3>我的诗歌星图</h3><p>{items.length?`你已在挑战中点亮 ${items.length} 首诗。点击星名可以重读。`:"每答对一道知识挑战，对应的诗歌星就会亮起。进度保存在当前浏览器。"}</p></div>
    <div className="learn-constellation">{items.map((p,i)=><button key={p.id} onClick={()=>onPoem(p.id)} style={{marginTop:(i%3)*8}}><span>✧</span>{p.title}</button>)}</div></div>;
}
export default function Learning({onPoem,onPoet,initialGrade=0,onGrade,onTheme}:LearningProps) {
  const [channel,setChannel]=useState<Channel>("分册学习"),[grade,setGrade]=useState(initialGrade),[term,setTerm]=useState("全部"),[theme,setTheme]=useState("");
  const [search,setSearch]=useState(""),[page,setPage]=useState(0),lit=useLitPoems();
  useEffect(()=>{setGrade(initialGrade);setPage(0);},[initialGrade]);
  const books=useMemo(()=>poems.filter(p=>p.grade>0),[]);
  const themes=useMemo(()=>[...new Set(books.flatMap(p=>p.themes))], [books]);
  const pool=useMemo(()=>books.filter(p=>(grade===0||p.grade===grade)&&(term==="全部"||p.term===term)),[books,grade,term]);
  const filtered=useMemo(()=>{
    const q=search.trim().toLocaleLowerCase();
    return pool.filter(p=>(channel!=="主题学习"||!theme||p.themes.includes(theme))&&(!q||[p.title,p.poetId,...p.lines].some(text=>text.toLocaleLowerCase().includes(q))));
  },[pool,channel,theme,search]);
  const pageCount=Math.ceil(filtered.length/pageSize),activePage=Math.min(page,Math.max(0,pageCount-1));
  const feature=filtered.find(p=>sceneFor(p.title)!=="landscape");
  function switchView(view:Channel){setChannel(view);setPage(0);if(view!=="主题学习"&&theme){setTheme("");onTheme?.("");}}
  function changeGrade(value:number){setGrade(value);setPage(0);onGrade?.(value);}
  return <section className="learning-hub learning-surface" aria-label="教材学习">
    <div className="learn-heading">
      <div className="learn-emblem"><BookMarked size={24}/></div><div><h2>教材学习</h2><p>循着课本里的诗句，寻找熟悉的诗人和山河。</p></div>
    </div>
    <nav className="learn-nav" aria-label="教学模式">{channels.map(({name,icon:Icon})=><button className={name===channel?"active":""} aria-pressed={name===channel} key={name} onClick={()=>switchView(name)}><Icon size={16}/>{name}</button>)}</nav>
    {channel==="学习星图"?<ProgressMap ids={lit} onPoem={onPoem}/>:<>
      <div className="learn-filters"><div className="learn-grade-row"><span><ListFilter size={15}/>年级</span><div className="learn-pill-row">{gradeLabels.map((name,i)=><button key={i} aria-pressed={grade===i} className={grade===i?"active":""} onClick={()=>changeGrade(i)}>{name}</button>)}</div></div>
      <div className="learn-grade-row"><span><BookOpen size={15}/>册次</span><div className="learn-pill-row">{["全部","上","下"].map(t=><button key={t} aria-pressed={term===t} className={term===t?"active":""} onClick={()=>{setTerm(t);setPage(0);}}>{t==="全部"?"上下册":t+"册"}</button>)}</div></div>
      {channel==="主题学习"&&<div className="learn-grade-row"><span><Layers size={15}/>主题</span><div className="learn-pill-row">{["",...themes].map(t=><button key={t} aria-pressed={theme===t} className={theme===t?"active":""} onClick={()=>{setTheme(t);onTheme?.(t);setPage(0);}}>{t||"全部主题"}</button>)}</div></div>}</div>
      {channel==="知识挑战"?<Challenge key={grade+term} pool={pool} onPoem={onPoem}/>:<>
        {feature&&!search&&<button className="learn-feature" onClick={()=>onPoem(feature.id)}><VerseLandscape key={feature.id} kind={sceneFor(feature.title)} motion={false}/><span className="learn-feature-shade"/><span className="learn-feature-content"><small><Feather size={14}/>诗歌意境</small><strong>{feature.title}</strong><em>{feature.poetId} · {feature.lines[0]}</em></span><span className="learn-feature-open"><BookOpen size={15}/>阅读</span></button>}
        <div className="learn-catalogue-head"><h3>{channel==="主题学习"&&theme?theme:grade?gradeLabels[grade]+(term==="全部"?"":term+"册"):"教材篇目"}<small>{filtered.length} 首</small></h3><label className="learn-search"><Search size={15}/><input value={search} onChange={e=>{setSearch(e.target.value);setPage(0);}} placeholder="在篇目中搜索" aria-label="在当前教材篇目中搜索"/>{search&&<button onClick={()=>{setSearch("");setPage(0);}} aria-label="清除搜索"><X size={14}/></button>}</label></div>
        {filtered.length?<><div className="learn-list">{filtered.slice(activePage*pageSize,(activePage+1)*pageSize).map(p=><div className="learn-entry" key={p.id}><button className="learn-poem-name" onClick={()=>onPoem(p.id)}><span className="learn-entry-mark">{lit.includes(p.id)?<Check size={15}/>:<BookOpen size={15}/>}</span><span><strong>{p.title}</strong><small>{gradeLabels[p.grade]}{p.term}册 · {p.section}</small></span></button><button className="learn-poet-name" onClick={()=>onPoet(p.poetId)}>{p.poetId}</button></div>)}</div>
        {pageCount>1&&<div className="learn-pager"><button disabled={!activePage} onClick={()=>setPage(activePage-1)} aria-label="上一页"><ChevronLeft size={17}/></button><span>{activePage+1} / {pageCount}</span><button disabled={activePage+1>=pageCount} onClick={()=>setPage(activePage+1)} aria-label="下一页"><ChevronRight size={17}/></button></div>}</>:<p className="learn-empty">这个范围内没有匹配的作品。可更换年级、主题或搜索词。</p>}
      </>}
    </>}
  </section>;
}
