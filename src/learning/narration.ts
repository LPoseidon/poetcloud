import { useEffect, useRef, useState } from 'react'

const storageKey = 'poetcloud.narration.v1'
const sample = '清风徐来，水波不兴。明月出天山，苍茫云海间。'
export const narrationRates = [
  { value:.72,label:'慢读' },
  { value:.9,label:'舒缓' },
  { value:1,label:'标准' },
  { value:1.15,label:'稍快' },
]
export const narrationPitches = [
  { value:.88,label:'偏低' },
  { value:1,label:'原音' },
  { value:1.12,label:'偏高' },
]

type Preferences = { voice: string; rate: number; pitch: number }
type Playback = 'reading' | 'preview'
type Segment = { text:string; line:number }
const defaults: Preferences = { voice:'',rate:.9,pitch:1 }

function loadPreferences(): Preferences {
  try {
    const stored = JSON.parse(localStorage.getItem(storageKey) ?? '{}') as Partial<Preferences> | null
    return {
      voice:typeof stored?.voice==='string'?stored.voice:defaults.voice,
      rate:narrationRates.find(item=>item.value===stored?.rate)?.value??defaults.rate,
      pitch:narrationPitches.find(item=>item.value===stored?.pitch)?.value??defaults.pitch,
    }
  } catch { return defaults }
}

const asLanguage = (voice: SpeechSynthesisVoice) => voice.lang.toLowerCase().replaceAll('_','-')
const isChinese = (voice: SpeechSynthesisVoice) => /^(zh|cmn|yue)(-|$)/.test(asLanguage(voice))
function voiceRank(voice: SpeechSynthesisVoice) {
  const language = asLanguage(voice)
  const locale = /^(zh-cn|zh-hans|cmn)(-|$)/.test(language) ? 6 : /^(zh-tw|zh-hant-tw)(-|$)/.test(language) ? 3 : /^yue|^zh-(hk|mo)/.test(language) ? 0 : 2
  return locale + (/natural|neural|online|自然|神经/i.test(voice.name) ? 2 : 0) + (voice.default ? 1 : 0)
}

export function voiceLabel(voice: SpeechSynthesisVoice) {
  const language = asLanguage(voice)
  const region = /^yue|^zh-(hk|mo)/.test(language) ? '粤语或港澳中文' : /(^zh-tw|tw$)/.test(language) ? '台湾华语' : /^(zh-cn|zh-hans|cmn)(-|$)/.test(language) ? '普通话' : '中文'
  const localized: Record<string,string> = { huihui:'慧慧',kangkang:'康康',yaoyao:'瑶瑶' }
  const name = voice.name.match(/^Microsoft (Huihui|Kangkang|Yaoyao)\b/i)?.[1].toLowerCase()
  return (name?localized[name]:voice.name) + ' · ' + region + (voice.localService ? '' : ' · 联机')
}

export function speechSegments(text: string): string[] {
  const phrases = text.match(/[^，。！？；：、\n]+[，。！？；：、]*/g) ?? []
  const chunks: string[] = []
  let current = ''
  for (const phrase of phrases) {
    if (current && current.length + phrase.length > 105) { chunks.push(current); current = '' }
    current += phrase
  }
  if (current) chunks.push(current)
  return chunks
}

export function useNarration(report: (notice: string) => void) {
  const supported = typeof window.speechSynthesis !== 'undefined' && typeof window.SpeechSynthesisUtterance === 'function'
  const [voices,setVoices] = useState<SpeechSynthesisVoice[]>([])
  const [preferences,setPreferences] = useState(loadPreferences)
  const [playback,setPlayback] = useState<Playback>()
  const [highlight,setHighlight] = useState(-1)
  const run = useRef(0)
  const active = useRef<SpeechSynthesisUtterance | undefined>(undefined)
  const synth = supported ? window.speechSynthesis : undefined

  useEffect(()=>{
    if (!synth) return
    const refresh = () => setVoices([...new Map(synth.getVoices().filter(isChinese).map(voice=>[voice.voiceURI,voice])).values()]
      .sort((a,b)=>voiceRank(b)-voiceRank(a)||a.name.localeCompare(b.name,'zh')))
    refresh()
    synth.addEventListener('voiceschanged',refresh)
    return ()=>{
      const wasSpeaking = active.current
      run.current++
      active.current=undefined
      if (wasSpeaking) synth.cancel()
      synth.removeEventListener('voiceschanged',refresh)
    }
  },[synth])

  function stop() {
    run.current++
    const wasSpeaking = active.current
    active.current=undefined
    setPlayback(undefined)
    setHighlight(-1)
    if (wasSpeaking) synth?.cancel()
  }

  function update(change: Partial<Preferences>) {
    stop()
    report('')
    const next = {...preferences,...change}
    setPreferences(next)
    try { localStorage.setItem(storageKey,JSON.stringify(next)) } catch { /* Applies for the open reader. */ }
  }

  function play(mode: Playback, segments: Segment[]) {
    stop()
    if (!synth) { report('当前浏览器没有提供朗读功能。'); return }
    const voice = voices.find(voice=>voice.voiceURI===preferences.voice)??voices[0]
    if (!voice && synth.getVoices().length) {
      report('没有发现中文语音。添加系统中文语音后重新打开页面，即可选择并试听。')
      return
    }
    report('')
    setPlayback(mode)
    const session = run.current
    function read(index: number) {
      if (session!==run.current) return
      const segment = segments[index]
      if (!segment) {
        active.current=undefined
        setPlayback(undefined)
        setHighlight(-1)
        return
      }
      const utterance = new SpeechSynthesisUtterance(segment.text)
      active.current=utterance
      utterance.lang=voice?.lang??'zh-CN'
      utterance.voice=voice??null
      utterance.rate=preferences.rate
      utterance.pitch=preferences.pitch
      utterance.onstart=()=>{if(session===run.current)setHighlight(segment.line)}
      utterance.onend=()=>read(index+1)
      utterance.onerror=()=>{
        if(session!==run.current)return
        active.current=undefined
        stop()
        report('这个声音暂时无法播放。请更换中文声音，或检查系统语音和网络设置。')
      }
      synth?.speak(utterance)
    }
    read(0)
  }

  return {
    voices,supported,preferences,playback,highlight,update,stop,
    voiceChoice:voices.some(voice=>voice.voiceURI===preferences.voice)?preferences.voice:'',
    preview:()=>play('preview',[{ text:sample,line:-1 }]),
    read:(title:string,lines:string[])=>play('reading',[
      {text:title,line:-1},
      ...lines.flatMap((line,index)=>speechSegments(line).map(text=>({text,line:index}))),
    ]),
  }
}
