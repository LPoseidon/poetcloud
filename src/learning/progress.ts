import { useSyncExternalStore } from "react";

const storageKey="poetcloud.learning.v1",eventName="poetcloud:learning-updated";
let inMemory="[]";
function snapshot() {
  try {return localStorage.getItem(storageKey)??inMemory;} catch {return inMemory;}
}
function ids(value:string):string[] {
  try {const data:unknown=JSON.parse(value);return Array.isArray(data)?data.filter((id):id is string=>typeof id==="string"):[];} catch{return [];}
}
export function lightPoem(id:string) {
  const entries=new Set(ids(snapshot()));
  if(entries.has(id))return;
  entries.add(id);inMemory=JSON.stringify([...entries]);
  try {localStorage.setItem(storageKey,inMemory);} catch { /* Progress remains available in this session. */ }
  window.dispatchEvent(new Event(eventName));
}
function subscribe(onChange:()=>void) {
  const onStorage=(event:StorageEvent)=>{if(!event.key||event.key===storageKey)onChange();};
  window.addEventListener(eventName,onChange);window.addEventListener("storage",onStorage);
  return ()=>{window.removeEventListener(eventName,onChange);window.removeEventListener("storage",onStorage);};
}
export function useLitPoems() {return ids(useSyncExternalStore(subscribe,snapshot,()=>"[]"));}
