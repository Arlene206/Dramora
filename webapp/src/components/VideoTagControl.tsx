import {useState,type FormEvent} from "react";
import {Check,Plus,Tags} from "lucide-react";
import type {VideoCard as VideoModel} from "../api/types";
import {createPersonalTag,toggleVideoPersonalTag,usePersonalLibrary} from "../api/personalLibrary";
export default function VideoTagControl({video,className=""}:{video:VideoModel;className?:string}){
  const library=usePersonalLibrary();
  const [open,setOpen]=useState(false),[draft,setDraft]=useState("");
  const assigned=library.videoTags[String(video.id)]||[];
  function createAndAssign(event:FormEvent){
    event.preventDefault();
    const tag=createPersonalTag(draft);
    if(tag)toggleVideoPersonalTag(video,tag);
    setDraft("");
  }
  return <div className={"video-tag-control "+className}>
    <button className="video-tag-trigger" type="button" aria-expanded={open}
      aria-label={"为 "+video.title+" 添加个人标签"} onClick={()=>setOpen(value=>!value)}>
      <Tags size={13}/><span>标签</span>{assigned.length>0&&<small>{assigned.length}</small>}
    </button>
    {open&&<div className="video-tag-panel">
      <strong>添加到我的标签</strong>
      {library.tags.length>0?<div className="video-tag-options">{library.tags.map(tag=>{
        const active=assigned.includes(tag);
        return <button type="button" key={tag} className={active?"video-tag-option active":"video-tag-option"}
          aria-pressed={active} onClick={()=>toggleVideoPersonalTag(video,tag)}>
          {active?<Check size={12}/>:<Plus size={12}/>}<span>{tag}</span>
        </button>;
      })}</div>:<p>还没有标签，先创建一个吧。</p>}
      <form className="video-tag-create" onSubmit={createAndAssign}>
        <input value={draft} maxLength={24} onChange={event=>setDraft(event.target.value)}
          placeholder="新建标签…" aria-label="新建个人标签"/>
        <button type="submit" disabled={!draft.trim()} aria-label="创建并添加标签"><Plus size={15}/></button>
      </form>
      <small className="video-tag-hint">标签只保存在当前浏览器</small>
    </div>}
  </div>;
}
