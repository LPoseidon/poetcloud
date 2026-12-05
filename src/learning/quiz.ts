import { poems, searchKey } from "../poetry/poems";
import { relations } from "../history/history";
import { sceneFor } from "./poemArt";

export const quizKinds=["诗句寻人","诗人寻诗","上下句连线","古诗填空","朝代排序","诗人关系连线","诗中寻地","看画猜诗"] as const;
export type QuizKind=typeof quizKinds[number];
export type Poem=typeof poems[number];
type QuizBase={poemId:string;title:string;prompt:string;evidence:string};
export type Question=
  | (QuizBase & {kind:"pick";options:string[];answer:string;art?:ReturnType<typeof sceneFor>})
  | (QuizBase & {kind:"text";answer:string})
  | (QuizBase & {kind:"order";options:string[];answer:string[]})
  | (QuizBase & {kind:"match";pairs:{left:string;right:string}[];rights:string[]});

const eras=["先秦","秦汉","魏晋南北朝","隋唐","五代十国","宋","元","明","清"];
function shuffled<T>(items:readonly T[]) {
  const copy=[...items];for(let i=copy.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[copy[i],copy[j]]=[copy[j],copy[i]];}
  return copy;
}
function pick<T>(items:readonly T[]) {return items[Math.floor(Math.random()*items.length)];}
function choices(answer:string,others:string[]) {return shuffled([answer,...shuffled([...new Set(others.filter(x=>x!==answer))]).slice(0,3)]);}
function couplets(p:Poem) {
  const out:{left:string;right:string}[]=[];
  const parts=p.lines.join("").split(/[。！？；!?;]/).filter(Boolean);
  for(const line of parts) {const pieces=line.split(/[，,]/).filter(Boolean);if(pieces.length===2&&pieces.every(x=>x.length>=3&&x.length<=18))out.push({left:pieces[0],right:pieces[1]});}
  if(out.length)return out;
  const singles=p.lines.flatMap(line=>line.split(/[，。！？；,!?;]/)).filter(x=>x.trim().length>=3&&x.trim().length<=18);
  for(let i=1;i<singles.length;i+=2)out.push({left:singles[i-1],right:singles[i]});
  return out;
}
export function normalizeAnswer(value:string) {return value.replace(/[\p{P}\p{Z}\s]/gu,"").trim();}
const isVerse = (poem: Poem) => /诗|绝句|律诗|词|楚辞|乐府|歌|曲/.test(poem.genre)
const excerpts = (poem: Poem) => poem.lines.flatMap(line => line.split(/[。？！；]/u)).map(s=>s.trim()).filter(s=>s.length>=6&&s.length<=34)
export function makeQuestion(kind:QuizKind,pool:Poem[]):Question|null {
  if(!pool.length)return null;
  let p=pick(pool);
  if(kind==="看画猜诗"){const items=pool.filter(item=>sceneFor(item.title)!=="landscape");if(!items.length)return null;p=pick(items);}
  if(kind==="古诗填空"||kind==="上下句连线"){const items=pool.filter(item=>isVerse(item)&&couplets(item).length>=(kind==="古诗填空"?1:2));if(!items.length)return null;p=pick(items);}
  if(kind==="诗中寻地"){const items=pool.filter(item=>item.places.length);if(!items.length)return null;p=pick(items);}
  const base={title:p.title,poemId:p.id,evidence:`《${p.title}》出自${p.poetId}。`};
  if(kind==="诗句寻人"){
    const candidates=pool.filter(poem=>excerpts(poem).length);
    if(!candidates.length)return null;
    p=pick(candidates);
    const line=pick(excerpts(p));
    const key=searchKey(line);
    const authorsWithLine=new Set(poems.filter(poem=>searchKey(poem.lines.join("")).includes(key)).map(poem=>poem.poetId));
    const others=poems.map(poem=>poem.poetId).filter(id=>!authorsWithLine.has(id));
    return {title:p.title,poemId:p.id,evidence:`这句话见于《${p.title}》，作者或出处为${p.poetId}。`,kind:"pick",
      prompt:`“${line.replace(/[。！？；，]$/,"")}”见于哪位作者或总集的作品？`,answer:p.poetId,options:choices(p.poetId,others)};
  }
  if(kind==="诗人寻诗"||kind==="看画猜诗"){
    const validTitles=new Set(poems.filter(poem=>kind==="看画猜诗"?sceneFor(poem.title)===sceneFor(p.title):poem.poetId===p.poetId).map(poem=>poem.title));
    const others=poems.map(poem=>poem.title).filter(title=>!validTitles.has(title));
    return {...base,kind:"pick",prompt:kind==="看画猜诗"?"画中的景物让你想起哪一首诗？":`哪一首作品出自${p.poetId}？`,art:kind==="看画猜诗"?sceneFor(p.title):undefined,answer:p.title,options:choices(p.title,others),evidence:kind==="看画猜诗"?p.lines.join(""):base.evidence};
  }
  if(kind==="诗中寻地"){
    const answer=pick(p.places),others=poems.flatMap(poem=>poem.places).filter(place=>!p.places.includes(place));
    return {...base,kind:"pick",prompt:`本图谱把哪个地点与《${p.title}》关联？`,answer,options:choices(answer,others),evidence:`《${p.title}》关联${p.places.join("、")}，可以在山河足迹中查阅地点线索。`};
  }
  if(kind==="古诗填空"){
    const pair=pick(couplets(p)),chars=Array.from(pair.right),length=chars.length>6?3:2,start=Math.floor(Math.random()*(chars.length-length+1));
    const answer=chars.slice(start,start+length).join("");
    return {...base,kind:"text",prompt:`${pair.left}，${chars.slice(0,start).join("")}${"□".repeat(length)}${chars.slice(start+length).join("")}。`,answer,evidence:`${pair.left}，${pair.right}。`};
  }
  if(kind==="上下句连线"){
    const pairs=shuffled(couplets(p)).filter((pair,i,all)=>all.findIndex(q=>q.left===pair.left||q.right===pair.right)===i).slice(0,3);
    return {...base,kind:"match",prompt:`把《${p.title}》的上句和下句连起来。`,pairs,rights:shuffled(pairs.map(pair=>pair.right)),evidence:p.lines.join("")};
  }
  if(kind==="朝代排序"){
    const dated=pool.filter(item=>eras.includes(item.dynasty));
    if(!dated.length)return null;
    p=pick(dated);
    const present=p.dynasty,others=shuffled(eras.filter(era=>era!==present)).slice(0,2),answer=[present,...others].sort((a,b)=>eras.indexOf(a)-eras.indexOf(b));
    return {title:p.title,poemId:p.id,kind:"order",prompt:"依次点选朝代，从最早排到最晚。",answer,options:shuffled(answer),evidence:`${answer.join(" → ")}。《${p.title}》归在${p.dynasty}星云。`};
  }
  const poetSet=new Set(pool.map(poem=>poem.poetId));
  const available=shuffled(relations.filter(rel=>poetSet.has(rel.from)||poetSet.has(rel.to)));
  const selected:typeof relations[number][]=[];
  for(const relation of available) {
    if(selected.some(r=>r.from===relation.from||r.to===relation.to||r.from===relation.to||r.to===relation.from))continue;
    // An option must not also answer another prompt with the same relationship.
    if(selected.some(r=>relations.some(other=>(other.type===r.type&&[other.from,other.to].includes(r.from)&&[other.from,other.to].includes(relation.to))||(other.type===relation.type&&[other.from,other.to].includes(relation.from)&&[other.from,other.to].includes(r.to)))))continue;
    selected.push(relation);if(selected.length===2)break;
  }
  if(!selected.length)return null;
  const first=selected[0];
  p=pool.find(item=>item.poetId===first.from||item.poetId===first.to)??p;
  const pairs=selected.map(rel=>({left:`${rel.from} · ${rel.type}`,right:rel.to}));
  return {kind:"match",poemId:p.id,title:p.title,prompt:"选中左边的诗人和关系，再点右边对应的人物。",pairs,rights:shuffled(pairs.map(pair=>pair.right)),evidence:selected.map(rel=>rel.story).join(" ")};
}
