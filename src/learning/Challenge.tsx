import { useState } from "react";
import { Check, CornerDownLeft, Feather, Lightbulb, RotateCcw, Sparkles, Undo2 } from "lucide-react";
import { lightPoem } from "./progress";
import { makeQuestion, normalizeAnswer, quizKinds, type Poem, type Question, type QuizKind } from "./quiz";
import { VerseLandscape } from "./VerseLandscape";

function Exercise({q,onNext,onPoem}:{q:Question;onNext:()=>void;onPoem:(id:string)=>void}) {
  const [complete,setComplete]=useState(false),[feedback,setFeedback]=useState(""),[text,setText]=useState("");
  const [sequence,setSequence]=useState<string[]>([]),[left,setLeft]=useState(""),[matched,setMatched]=useState<string[]>([]);
  function correct(){setComplete(true);setFeedback("");lightPoem(q.poemId);}
  function check(value:string){
    if(q.kind==="text"||q.kind==="pick"){
      if(normalizeAnswer(value)===normalizeAnswer(q.answer))correct();
      else setFeedback(q.kind==="text"?"再读一遍这句诗，看看字形和顺序。":"再想一想，也可以先打开这首诗找线索。");
    }else if(q.kind==="order"){
      const next=[...sequence,value];setSequence(next);
      if(next.length===q.answer.length){
        if(next.every((item,i)=>item===q.answer[i]))correct();else setFeedback("顺序还可以调整。用下方撤回键重新排列。");
      }
    }else if(q.kind==="match"){
      if(!left){setFeedback("先点选左边的一项。");return;}
      if(q.pairs.find(pair=>pair.left===left)?.right===value){
        const next=[...matched,left];setMatched(next);setLeft("");setFeedback("");
        if(next.length===q.pairs.length)correct();
      }else setFeedback("这两项没有对应。可以试试另一项。");
    }
  }
  return <div className="learn-exercise">
    {q.kind==="pick"&&q.art&&<div className="learn-painting"><VerseLandscape kind={q.art} motion={!window.matchMedia("(prefers-reduced-motion: reduce)").matches} description={false}/></div>}
    <h3>{q.prompt}</h3>
    {q.kind==="pick"&&<div className="learn-options">{q.options.map(option=><button key={option} disabled={complete} className={complete&&option===q.answer?"chosen":""} onClick={()=>check(option)}>{option}</button>)}</div>}
    {q.kind==="text"&&<form className="learn-answer" onSubmit={e=>{e.preventDefault();if(text.trim()&&!complete)check(text);}}><input aria-label="填写缺少的汉字" autoComplete="off" value={text} onChange={e=>setText(e.target.value)} disabled={complete} placeholder={`填写缺少的${q.answer.length}个字`}/><button disabled={!text.trim()||complete}>核对 <CornerDownLeft size={15}/></button></form>}
    {q.kind==="order"&&<><div className="learn-order" aria-label="当前排序">{q.answer.map((_,i)=><span key={i}>{sequence[i]??"·"}</span>)}</div><div className="learn-options">{q.options.map(option=><button key={option} disabled={complete||sequence.includes(option)} onClick={()=>check(option)}>{option}</button>)}<button disabled={complete||!sequence.length} onClick={()=>{setSequence(sequence.slice(0,-1));setFeedback("");}}><Undo2 size={15}/>撤回一步</button></div></>}
    {q.kind==="match"&&<div className="learn-match"><div>{q.pairs.map(pair=><button key={pair.left} onClick={()=>{setLeft(pair.left);setFeedback("");}} disabled={complete||matched.includes(pair.left)} aria-pressed={pair.left===left} className={matched.includes(pair.left)?"matched":left===pair.left?"chosen":""}>{matched.includes(pair.left)&&<Check size={15}/>} {pair.left}</button>)}</div><div>{q.rights.map(right=>{const solved=q.pairs.some(pair=>pair.right===right&&matched.includes(pair.left));return <button key={right} className={solved?"matched":""} disabled={complete||solved} onClick={()=>check(right)}>{right}</button>;})}</div></div>}
    <div aria-live="polite">{feedback&&<p className="learn-feedback"><Lightbulb size={16}/>{feedback}</p>}{complete&&<div className="learn-success"><Sparkles size={18}/><div><strong>已点亮《{q.title}》</strong><p>{q.evidence}</p></div></div>}</div>
    <div className="learn-question-tools"><button className="learn-inline" onClick={()=>onPoem(q.poemId)}><Feather size={15}/>读原诗</button><button className="learn-inline" onClick={onNext}><RotateCcw size={15}/>{complete?"再试一题":"换一题"}</button></div>
  </div>;
}
export function Challenge({pool,onPoem}:{pool:Poem[];onPoem:(id:string)=>void}) {
  const [kind,setKind]=useState<QuizKind>("诗句寻人"),[question,setQuestion]=useState(()=>makeQuestion("诗句寻人",pool)),[round,setRound]=useState(0);
  function next(value:QuizKind){setKind(value);setQuestion(makeQuestion(value,pool));setRound(round+1);}
  return <div className="learn-challenge"><div className="learn-pill-row" aria-label="题型">{quizKinds.map(value=><button key={value} aria-pressed={kind===value} className={kind===value?"active":""} onClick={()=>next(value)}>{value}</button>)}</div>
    {question?<Exercise key={round} q={question} onNext={()=>next(kind)} onPoem={onPoem}/>:<p className="learn-empty">当前范围缺少这种题型需要的作品。请选择其他题型，或将年级切换为全部。</p>}
  </div>;
}
