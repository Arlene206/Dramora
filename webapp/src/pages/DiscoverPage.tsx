import {useEffect,useState} from "react";
import {useQuery} from "@tanstack/react-query";
import {Link,useSearchParams} from "react-router-dom";
import {getCategoryVideos,getVideoCategories,getVideos} from "../api/client";
import VideoGrid from "../components/VideoGrid";
const filters=[{value:"hot",label:"正在热播"},{value:"new",label:"最近上新"},{value:"",label:"全部作品"}];
export default function DiscoverPage(){
 const [params,setParams]=useSearchParams(),[sort,setSort]=useState(params.get("sort")||"hot");
 const category=params.get("category")||"";
 useEffect(()=>setSort(params.get("sort")||"hot"),[params]);
 const categories=useQuery({queryKey:["categories"],queryFn:({signal})=>getVideoCategories(signal)});
 const videos=useQuery({queryKey:["videos",category||sort,1],queryFn:({signal})=>category?getCategoryVideos(category,signal):getVideos({page:1,size:36,sort,signal})});
 function changeSort(value:string){setSort(value);setParams(value?{sort:value}:{});}
 return <div className="listing-page"><section className="page-intro"><span className="eyebrow">THE DRAMORA LIBRARY</span><h1>发现下一部喜欢的短剧</h1><p>按热度和更新时间浏览作品，找到适合此刻的故事。</p></section>
  {categories.data?.length?<div className="category-strip">{categories.data.filter(c=>c.route==="ai-duanju"||c.route==="ai-manju").map(c=><Link key={c.id} to={"/discover?category="+encodeURIComponent(c.route)} className={category===c.route?"category-chip selected":"category-chip"}><span>{c.name}</span><small>{c.intro}</small></Link>)}</div>:null}
  <div className="filter-row"><div className="filter-tabs" role="tablist" aria-label="作品排序">{filters.map(f=><button type="button" role="tab" aria-selected={sort===f.value&&!category} className={sort===f.value&&!category?"filter-tab active":"filter-tab"} key={f.value||"all"} onClick={()=>changeSort(f.value)}>{f.label}</button>)}</div>
   <span className="result-count">{videos.data?.total?"共 "+videos.data.total+" 部作品":"持续更新中"}</span></div>
  {videos.isError&&<div className="inline-error">{videos.error.message}</div>}<VideoGrid videos={videos.data?.items||[]} loading={videos.isLoading}/>
 </div>;
}