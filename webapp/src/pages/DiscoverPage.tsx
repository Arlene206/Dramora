import {useQuery} from "@tanstack/react-query";
import {useSearchParams} from "react-router-dom";
import {getCategoryVideos,getVideoCategories,getVideos} from "../api/client";
import VideoGrid from "../components/VideoGrid";
import Pagination from "../components/Pagination";

const filters=[{value:"hot",label:"正在热播"},{value:"new",label:"最近上新"},{value:"score",label:"评分最高"},{value:"",label:"全部作品"}];

export default function DiscoverPage(){
  const [params,setParams]=useSearchParams();
  const category=params.get("category")||"";
  const sort=params.has("sort")?(params.get("sort")||""):"hot";
  const parsedPage=Number(params.get("page")||"1");
  const page=Number.isFinite(parsedPage)&&parsedPage>0?Math.floor(parsedPage):1;

  const categories=useQuery({queryKey:["categories"],queryFn:({signal})=>getVideoCategories(signal)});
  const videos=useQuery({
    queryKey:["videos",category?"category:"+category:"feed",sort,page],
    queryFn:({signal})=>category
      ?getCategoryVideos(category,{page,size:36,sort,signal})
      :getVideos({page,size:36,sort,signal})
  });

  function updateParams(change:(next:URLSearchParams)=>void){
    const next=new URLSearchParams(params);
    change(next);
    setParams(next);
  }
  function changeSort(value:string){
    updateParams(next=>{next.set("sort",value);next.delete("page");});
  }
  function changeCategory(route:string){
    updateParams(next=>{if(route)next.set("category",route);else next.delete("category");next.delete("page");});
  }
  function changePage(nextPage:number){
    updateParams(next=>{if(nextPage<=1)next.delete("page");else next.set("page",String(nextPage));});
  }

  return <div className="listing-page">
    <section className="page-intro">
      <span className="eyebrow">THE DRAMORA LIBRARY</span>
      <h1>发现下一部喜欢的短剧</h1>
      <p>按题材、热度和更新时间浏览作品，找到适合此刻的故事。</p>
    </section>
    {categories.data?.length? <div className="category-picker" aria-label="作品分类">
      <button type="button" className={!category?"category-pill active":"category-pill"} onClick={()=>changeCategory("")}>全部分类</button>
      {categories.data.map(item=><button type="button" key={item.id||item.route}
        className={category===item.route?"category-pill active":"category-pill"}
        onClick={()=>changeCategory(item.route)}>{item.name}</button>)}
    </div>:null}
    <div className="filter-row">
      <div className="filter-tabs" role="tablist" aria-label="作品排序">
        {filters.map(filter=><button type="button" role="tab"
          aria-selected={sort===filter.value}
          className={sort===filter.value?"filter-tab active":"filter-tab"}
          key={filter.value||"all"} onClick={()=>changeSort(filter.value)}>{filter.label}</button>)}
      </div>
      <span className="result-count">{videos.data?.total?"共 "+videos.data.total+" 部作品":"持续更新中"}</span>
    </div>
    {videos.isError&&<div className="inline-error">{videos.error.message}</div>}
    <VideoGrid videos={videos.data?.items||[]} loading={videos.isLoading}/>
    {videos.data&&<Pagination page={videos.data.page} pages={videos.data.pages} onChange={changePage}/>}
  </div>;
}