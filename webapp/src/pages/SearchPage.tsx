import {useEffect,useState,type FormEvent} from "react";
import {useInfiniteQuery,useQuery} from "@tanstack/react-query";
import {Search as SearchIcon,TrendingUp} from "lucide-react";
import {useSearchParams} from "react-router-dom";
import {getHotSearchWords,searchVideos} from "../api/client";
import {sortSearchResults,type SearchSort} from "../api/videoSorting";
import VideoGrid from "../components/VideoGrid";
const sortOptions:{value:SearchSort;label:string}[]=[
  {value:"relevance",label:"综合排序"},{value:"score",label:"评分最高"},
  {value:"new",label:"最近更新"},{value:"hot",label:"热度最高"}
];
export default function SearchPage(){
  const [params,setParams]=useSearchParams();
  const queryText=params.get("q")||"";
  const requestedSort=params.get("sort")||"relevance";
  const sort:SearchSort=requestedSort==="score"||requestedSort==="new"||requestedSort==="hot"?requestedSort:"relevance";
  const [input,setInput]=useState(queryText);
  useEffect(()=>setInput(queryText),[queryText]);
  const hot=useQuery({queryKey:["search","hot"],queryFn:({signal})=>getHotSearchWords(signal),staleTime:600_000});
  const results=useInfiniteQuery({
    queryKey:["search",queryText,sort],
    initialPageParam:1,
    queryFn:({signal,pageParam})=>searchVideos(queryText,pageParam,signal,sort),
    getNextPageParam:lastPage=>lastPage.page<lastPage.pages?lastPage.page+1:undefined,
    enabled:queryText.length>0
  });
  const videos=sortSearchResults(results.data?.pages.flatMap(page=>page.items)||[],sort);
  const total=results.data?.pages[0]?.total||0;
  function submit(event:FormEvent){
    event.preventDefault();
    const value=input.trim();
    setParams(value?{q:value}:{});
  }
  function changeSort(value:SearchSort){
    setParams(queryText?{q:queryText,...(value!=="relevance"?{sort:value}:{})}:{});
  }
  return <div className="listing-page search-page">
    <section className="search-hero">
      <span className="eyebrow">FIND YOUR NEXT STORY</span>
      <h1>想看什么？</h1>
      <p>搜索剧名、题材或关键词，直达你想看的故事。</p>
      <form className="large-search" onSubmit={submit}>
        <SearchIcon size={22}/>
        <input autoFocus value={input} onChange={event=>setInput(event.target.value)}
          placeholder="试试「重生」「都市」「逆袭」…" aria-label="搜索关键词"/>
        <button className="button button-primary" type="submit">搜索作品</button>
      </form>
    </section>
    {!queryText&&<section className="hot-search-section">
      <div className="section-heading compact">
        <div><span className="eyebrow">POPULAR SEARCHES</span><h2><TrendingUp size={20}/> 大家都在搜</h2></div>
      </div>
      <div className="hot-words">{(hot.data||[]).map((word,index)=>
        <button type="button" key={word} onClick={()=>{setInput(word);setParams({q:word});}}>
          <small>{String(index+1).padStart(2,"0")}</small>{word}
        </button>)}</div>
    </section>}
    {queryText&&<>
      <div className="section-heading search-result-heading">
        <div><span className="eyebrow">SEARCH RESULTS</span><h2>“{queryText}” 的搜索结果</h2>
          <p>{results.isLoading?"正在检索内容…":total?"找到 "+total+" 部作品":"暂未找到匹配作品"}</p>
        </div>
      </div>
      <div className="search-results-toolbar">
        <div className="search-sort-options" role="group" aria-label="搜索结果排序">
          {sortOptions.map(option=><button type="button" key={option.value}
            className={sort===option.value?"search-sort-button active":"search-sort-button"}
            aria-pressed={sort===option.value} onClick={()=>changeSort(option.value)}>{option.label}</button>)}
        </div>
        {results.data&&<span className="result-count">已展示 {videos.length} / {total} 部</span>}
      </div>
      {results.isError&&<div className="inline-error">{results.error.message}</div>}
      <VideoGrid videos={videos} loading={results.isLoading}
        emptyText="没有找到匹配的作品，试试更短的关键词。"/>
      {results.hasNextPage&&<div className="search-load-more">
        <button className="button button-glass" type="button" disabled={results.isFetchingNextPage}
          onClick={()=>{void results.fetchNextPage();}}>
          {results.isFetchingNextPage?"正在加载…":"加载更多结果"}
        </button>
        <span>不用翻页，继续向下探索</span>
      </div>}
      {!results.hasNextPage&&results.data&&videos.length>0&&<p className="search-end-note">已经看到全部 {total} 部作品</p>}
      {results.isFetchNextPageError&&<div className="inline-error">下一批结果加载失败，请重试。</div>}
    </>}
  </div>;
}
