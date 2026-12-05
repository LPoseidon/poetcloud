import { useEffect, useRef, useState } from 'react'
import { X, ZoomIn, ZoomOut } from 'lucide-react'
import { photoUrl, type PlacePhoto, type Scenery } from './scenery'

export function PhotoCredit({photo}: {photo:PlacePhoto}) {
  return <div className="scenery-credit">
    <span>实景 · {photo.caption}</span>
    <span>{photo.date} · <a href={photo.source} target="_blank" rel="noreferrer">{photo.photographer} 摄</a> · <a href={photo.licenseUrl} target="_blank" rel="noreferrer">{photo.license}</a> · 已缩放</span>
  </div>
}

export default function SceneryViewer({photo,onClose}: {photo:Scenery; onClose:()=>void}) {
  const dialog = useRef<HTMLDialogElement>(null)
  const [zoomed,setZoomed] = useState(false)
  const [usePreview,setUsePreview] = useState(false)
  const [alternate,setAlternate] = useState(false)
  const shown = alternate&&photo.alternate ? photo.alternate : photo
  useEffect(()=>{
    const element=dialog.current!
    const previous=document.activeElement
    element.showModal()
    return ()=>{
      element.close()
      if(previous instanceof HTMLElement&&previous.isConnected)previous.focus({preventScroll:true})
    }
  },[])
  return <dialog ref={dialog} className="scenery-dialog" aria-labelledby="scenery-title" onCancel={e=>{e.preventDefault();onClose()}}>
    <header><h2 id="scenery-title">{shown.caption}</h2>
      <button className="scenery-control" aria-pressed={zoomed} aria-label={zoomed?'还原照片':'放大照片细节'} onClick={()=>setZoomed(!zoomed)}>
        {zoomed?<ZoomOut size={18}/>:<ZoomIn size={18}/>}
      </button>
      <button className="scenery-control" aria-label="关闭景观大图" onClick={onClose} autoFocus><X size={20}/></button>
    </header>
    <div className={'scenery-full'+(zoomed?' enlarged':'')}>
      <img src={photoUrl(shown,usePreview?'preview':'large')} alt={shown.alt} onError={()=>setUsePreview(true)}/>
    </div>
    <footer className="scenery-footer"><PhotoCredit photo={shown}/>
      {photo.alternate&&<button onClick={()=>{setAlternate(!alternate);setUsePreview(false);setZoomed(false)}}>{alternate?'返回全景':photo.alternate.label}</button>}
    </footer>
  </dialog>
}
