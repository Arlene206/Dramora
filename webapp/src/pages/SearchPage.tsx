import {useEffect,useState,type FormEvent} from "react";
import {useQuery} from "@tanstack/react-query";
import {Search as SearchIcon,TrendingUp} from "lucide-react";
import {useSearchParams} from "react-router-dom";
import {getHotSearchWords,searchVideos} from "../api/client";
import VideoGrid from "../components/VideoGrid";
export default function SearchPage(){
 const [params,setParams]=useSearchParams(),queryText=params.get("q")||"";
 const [input,setInput]=useState(queryText);useEffect(()=>setInput(queryText),[queryText]);
 const hot=useQuery({queryKey:["search","hot"],queryFn:({signal})=>getHotSearchWords(signal),staleTime:600_000});
 const results=useQuery({queryKey:["search",queryText],queryFn:({signal})=>searchVideos(queryText,1,signal),enabled:queryText.length>0});
 function submit(e:FormEvent){e.preventDefault();const value=input.trim();setParams(value?{q:value}:{});}
 return <div className="listing-page search-page"><section className="search-hero"><span className="eyebrow">FIND YOUR NEXT STORY</span><h1>想看什么？</h1><p>搜索剧名、题材或关键词，直达你想看的故事。</p>
  <form className="large-search" onSubmit={submit}><SearchIcon size={22}/><input autoFocus value={input} onChange={e=>setInput(e.target.value)} placeholder="试试「重生」「都市」「逆袭」…" aria-label="搜索关键词"/><button className="button button-primary" type="submit">搜索作品</button></form></section>
  {!queryText&&<section className="hot-search-section"><div className="section-heading compact"><div><span className="eyebrow">POPULAR SEARCHES</span><h2><TrendingUp size={20}/> 大家都在搜</h2></div></div><div className="hot-words">{(hot.data||[]).map((word,i)=><button type="button" key={word} onClick={()=>{setInput(word);setParams({q:word});}}><small>{String(i+1).padStart(2,"0")}</small>{word}</button>)}</div></section>}
  {queryText&&<><div className="section-heading search-result-heading"><div><span className="eyebrow">SEARCH RESULTS</span><h2>“{queryText}” 的搜索结果</h2><p>{results.data?"找到 "+results.data.total+" 部作品":"正在检索内容…"}</p></div></div>{results.isError&&<div className="inline-error">{results.error.message}</div>}
   <VideoGrid videos={results.data?.items||[]} loading={results.isLoading} emptyText="没有找到匹配的作品，试试更短的关键词。"/></>}</div>;
}