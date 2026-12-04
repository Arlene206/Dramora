import {useState,type FormEvent} from "react";
import {Tags,Trash2} from "lucide-react";
import {useSearchParams} from "react-router-dom";
import {createPersonalTag,deletePersonalTag,usePersonalLibrary,videosForTag} from "../api/personalLibrary";
import VideoGrid from "../components/VideoGrid";
export default function MyTagsPage(){
  const library=usePersonalLibrary(),[params,setParams]=useSearchParams(),[draft,setDraft]=useState("");
  const requestedTag=params.get("tag")||"",activeTag=library.tags.includes(requestedTag)?requestedTag:"";
  const videos=activeTag?videosForTag(library,activeTag):[];
  function chooseTag(tag:string){
    const next=new URLSearchParams(params);
    if(tag)next.set("tag",tag);else next.delete("tag");
    setParams(next);
  }
  function submit(event:FormEvent){
    event.preventDefault();
    const tag=createPersonalTag(draft);
    if(tag){setDraft("");chooseTag(tag);}
  }
  function removeTag(tag:string){deletePersonalTag(tag);if(activeTag===tag)chooseTag("");}
  return <div className="listing-page personal-tags-page">
    <section className="page-intro">
      <span className="eyebrow">YOUR PERSONAL LIBRARY</span>
      <h1>我的标签片单</h1>
      <p>自己创建分类，把想看的、看过的、值得重刷的作品整理起来。数据保存在当前浏览器。</p>
    </section>
    <form className="personal-tag-create-form" onSubmit={submit}>
      <input value={draft} maxLength={24} onChange={event=>setDraft(event.target.value)}
        placeholder="创建一个标签，例如：高分必看、下饭短剧、已看完…" aria-label="新标签名称"/>
      <button className="button button-primary" type="submit" disabled={!draft.trim()}>创建标签</button>
    </form>
    <section className="personal-tag-section">
      <div className="section-heading compact"><div><span className="eyebrow">YOUR COLLECTIONS</span><h2><Tags size={19}/> 我的分类 <small>{library.tags.length}</small></h2></div></div>
      {library.tags.length?<div className="personal-tag-list">{library.tags.map(tag=>
        <div className={activeTag===tag?"personal-tag-item active":"personal-tag-item"} key={tag}>
          <button type="button" className="personal-tag-select" aria-pressed={activeTag===tag} onClick={()=>chooseTag(activeTag===tag?"":tag)}>
            <span>{tag}</span><small>{videosForTag(library,tag).length} 部</small>
          </button>
          <button className="personal-tag-delete" type="button" aria-label={"删除标签 "+tag} title={"删除标签 "+tag} onClick={()=>removeTag(tag)}><Trash2 size={14}/></button>
        </div>)}</div>:<div className="empty-state">还没有个人分类，先创建一个标签。</div>}
    </section>
    {activeTag&&<section className="personal-tag-results">
      <div className="section-heading"><div><span className="eyebrow">TAGGED VIDEOS</span><h2>{activeTag}</h2><p>共整理了 {videos.length} 部作品</p></div></div>
      <VideoGrid videos={videos} emptyText="这个标签下还没有影片。打开任意影片卡片，点击“标签”即可添加。"/>
    </section>}
    {!activeTag&&library.tags.length>0&&<div className="personal-tag-tip">选择一个分类查看作品；也可以在发现页或搜索结果的影片卡片下直接添加标签。</div>}
  </div>;
}
