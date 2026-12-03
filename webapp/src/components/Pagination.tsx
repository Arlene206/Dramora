import {ChevronLeft,ChevronRight,ChevronsLeft,ChevronsRight} from "lucide-react";

export default function Pagination({page,pages,onChange}:{page:number;pages:number;onChange:(page:number)=>void}){
  if(pages<=1)return null;
  const current=Math.min(Math.max(1,page),pages);
  const start=Math.max(1,Math.min(current-2,pages-4));
  const end=Math.min(pages,start+4);
  const visible=Array.from({length:end-start+1},(_,index)=>start+index);
  return <nav className="pagination" aria-label="分页导航">
    <button type="button" aria-label="第一页" disabled={current===1} onClick={()=>onChange(1)}><ChevronsLeft size={15}/></button>
    <button type="button" aria-label="上一页" disabled={current===1} onClick={()=>onChange(current-1)}><ChevronLeft size={15}/></button>
    {visible.map(item=><button type="button" key={item} aria-current={item===current?"page":undefined}
      className={item===current?"active":""} onClick={()=>onChange(item)}>{item}</button>)}
    <button type="button" aria-label="下一页" disabled={current===pages} onClick={()=>onChange(current+1)}><ChevronRight size={15}/></button>
    <button type="button" aria-label="最后一页" disabled={current===pages} onClick={()=>onChange(pages)}><ChevronsRight size={15}/></button>
    <span>第 {current} / {pages} 页</span>
  </nav>;
}