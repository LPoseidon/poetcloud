import type { SceneKind } from "./poemArt";

// The continuous sound bed uses one looping noise buffer. Brief birdsong
// notes disconnect themselves when finished; closing the reader releases all audio.
export async function startAmbience(kind:SceneKind) {
  const audio=new AudioContext();
  try {await audio.resume();} catch(error){await audio.close();throw error;}
  const noise=audio.createBuffer(1,Math.floor(audio.sampleRate*2),audio.sampleRate);
  const samples=noise.getChannelData(0);let last=0;
  for(let i=0;i<samples.length;i++) {last=(last+(Math.random()*2-1)*.15)/1.12;samples[i]=last;}
  const source=audio.createBufferSource(),filter=audio.createBiquadFilter(),master=audio.createGain();
  const water=["falls","pond","lake","gorge"].includes(kind);
  source.buffer=noise;source.loop=true;filter.type=kind==="willow"?"highpass":"lowpass";
  filter.frequency.value=kind==="falls"?3100:kind==="willow"?780:water?1450:600;
  master.gain.setValueAtTime(0,audio.currentTime);master.gain.linearRampToValueAtTime(kind==="falls"?.52:.3,audio.currentTime+.65);
  source.connect(filter);filter.connect(master);master.connect(audio.destination);source.start();
  let timer=0;
  if(kind==="dawn"||kind==="pond") {
    const sing=()=>{
      if(audio.state!=="running")return;
      for(let i=0;i<3;i++){
        const tone=audio.createOscillator(),level=audio.createGain(),start=audio.currentTime+i*.13;
        tone.type="sine";tone.frequency.setValueAtTime((kind==="dawn"?1620:2450)+i*140,start);tone.frequency.exponentialRampToValueAtTime(1300+i*140,start+.11);
        level.gain.setValueAtTime(0,start);level.gain.linearRampToValueAtTime(.048,start+.035);level.gain.exponentialRampToValueAtTime(.0001,start+.12);
        tone.connect(level);level.connect(master);tone.start(start);tone.stop(start+.13);
        tone.onended=()=>{tone.disconnect();level.disconnect();};
      }
    };
    sing();timer=window.setInterval(sing,kind==="dawn"?5100:8300);
  }
  return ()=>{window.clearInterval(timer);source.stop();void audio.close().catch(()=>{});};
}
