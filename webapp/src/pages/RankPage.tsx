import {useState} from "react";
import {useQuery} from "@tanstack/react-query";
import {Flame,TrendingUp,WandSparkles} from "lucide-react";
import {getRanks} from "../api/client";
import VideoCard from "../components/VideoCard";
const tabs=[{key:"hot",label:"热播榜",icon:Flame,caption:"此刻最受欢迎"},{key:"recommend",label:"推荐榜",icon:TrendingUp,caption:"值得加入片单"},{key:"potential",label:"潜力榜",icon:WandSparkles,caption:"正在上升的新故事"}] as const;
export default function RankPage(){
 const [kind,setKind]=useState<(typeof tabs)[number]["key"]>("hot"),active=tabs.find(t=>t.key===kind)!;
 const query=useQuery({queryKey:["ranking",kind],queryFn:({signal})=>getRanks(kind,signal)});
 return <div className="listing-page"><section className="page-intro"><span className="eyebrow">TRENDING NOW</span><h1>大家都在看什么</h1><p>真实榜单来自当前黄果数据源，随内容热度持续变化。</p></section>
  <div className="rank-switcher">{tabs.map(({key,label,icon:Icon})=><button key={key} className={kind===key?"rank-switch active":"rank-switch"} type="button" onClick={()=>setKind(key)}><Icon size={18}/><span>{label}</span></button>)}</div>
  <div className="rank-context"><strong>{active.caption}</strong><span>{query.data?.length?"TOP "+query.data.length:"排行榜"}</span></div>
  {query.isError&&<div className="inline-error">{query.error.message}</div>}
  <div className="video-grid rank-grid">{query.isLoading?Array.from({length:12}).map((_,i)=><div className="poster-skeleton" key={i}/>):query.data?.map(item=><VideoCard key={item.id} video={item} rank={item.rank||undefined}/>)}</div>}
  {!query.isLoading&&!query.data?.length&&<div className="empty-state">当前榜单暂无数据</div>}</div>;
}