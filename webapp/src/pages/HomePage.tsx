import {useEffect} from "react";
import {useQuery} from "@tanstack/react-query";
import {recordDiagnostic,sanitizeDiagnosticUrl} from "../diagnostics/store";
import {ArrowRight,Play,Sparkles} from "lucide-react";
import {Link} from "react-router-dom";
import {getHome,getVideos,mediaUrl} from "../api/client";
import {useImageRetry} from "../components/useImageRetry";
import VideoGrid from "../components/VideoGrid";
import VideoCard from "../components/VideoCard";
export default function HomePage(){
 const q=useQuery({queryKey:["home"],queryFn:({signal})=>getHome(signal)});
 const newest=useQuery({queryKey:["videos","new",1],queryFn:({signal})=>getVideos({page:1,size:12,sort:"new",signal})});
 const home=q.data,banner=home?.banners[0],featured=home?.featured||[];
 const hero= banner?featured.find(item=>item.id===banner.videoId)||featured[0]:featured[0];
 const title=banner?.title||hero?.title||"把今晚的好故事，留给自己",image=banner?.image||hero?.cover||"";
 const heroImage=mediaUrl(image),heroCover=useImageRetry(heroImage,"首页主视觉");
 const description=banner?.description||hero?.description||"从热播短剧到新鲜上架，发现下一部让你停不下来的作品。";
 const heroId=banner?.videoId||hero?.id,score=banner?.score||hero?.score||0;
 useEffect(()=>{
  if(!image||heroCover.failed)return;
  const probe=new Image();
  probe.onload=()=>recordDiagnostic("info","IMAGE","首页主视觉加载成功",{url:sanitizeDiagnosticUrl(heroCover.src)});
  probe.onerror=heroCover.onError;probe.src=heroCover.src;
  return ()=>{probe.onload=null;probe.onerror=null;};
 },[image,heroCover.src,heroCover.failed,heroCover.onError]);
 return <div className="home-page"><section className="hero-feature" style={image&&!heroCover.failed?{backgroundImage:"linear-gradient(90deg,rgba(8,10,14,.97) 0%,rgba(8,10,14,.83) 36%,rgba(8,10,14,.22) 75%),linear-gradient(0deg,rgba(8,10,14,.72),transparent 55%),url("+JSON.stringify(heroCover.src)+")"}:undefined}>
  <div className="hero-orbit"/><div className="hero-content"><div className="hero-kicker"><Sparkles size={15}/> 今晚值得看 <span>FEATURED STORY</span></div>
   <h1>{q.isLoading?"正在发现好故事…":title}</h1><p>{description}</p><div className="hero-tags">{(banner?.tags||hero?.tags||["热播推荐","短剧精选"]).slice(0,4).map(tag=><span key={tag}>{tag}</span>)}{score>0&&<strong>★ {score.toFixed(1)}</strong>}</div>
   <div className="hero-actions">{heroId?<Link className="button button-primary" to={"/video/"+heroId}><Play size={17} fill="currentColor"/>立即观看</Link>:<Link className="button button-primary" to="/discover"><Play size={17} fill="currentColor"/>开始探索</Link>}
    {heroId&&<Link className="button button-glass" to={"/video/"+heroId}>作品详情 <ArrowRight size={16}/></Link>}</div>
  </div><div className="hero-index"><span>01</span><i/> FEATURED</div></section>
  {q.isError&&<div className="inline-error">首页内容加载失败：{q.error.message}</div>}
  <section className="content-section"><div className="section-heading"><div><span className="eyebrow">HANDPICKED FOR YOU</span><h2>编辑精选</h2><p>从当前内容源挑选的热门作品</p></div><Link to="/discover" className="text-link">发现更多 <ArrowRight size={16}/></Link></div><VideoGrid videos={featured.slice(0,6)} loading={q.isLoading} emptyText="精选内容暂不可用"/></section>
  <section className="content-section"><div className="section-heading"><div><span className="eyebrow">JUST ARRIVED</span><h2>最近上新</h2><p>看看最近更新了哪些故事</p></div><Link to="/discover?sort=new" className="text-link">全部新片 <ArrowRight size={16}/></Link></div><VideoGrid videos={newest.data?.items||home?.latest||[]} loading={newest.isLoading&&!home?.latest.length}/></section>
  {home?.categoryRails.map(rail=><section className="content-section" key={rail.id+rail.name}><div className="section-heading"><div><span className="eyebrow">MORE TO EXPLORE</span><h2>{rail.name}</h2></div><Link to="/discover" className="text-link">浏览分类 <ArrowRight size={16}/></Link></div><div className="rail-grid">{rail.videos.slice(0,6).map(video=><VideoCard key={video.id} video={video}/>)}</div></section>)}
 </div>;
}
