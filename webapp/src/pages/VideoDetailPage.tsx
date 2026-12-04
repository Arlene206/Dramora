import {useQuery} from "@tanstack/react-query";
import {ArrowLeft,Bookmark,Play,Star} from "lucide-react";
import {Link,useNavigate,useParams} from "react-router-dom";
import {getVideo,mediaUrl} from "../api/client";
import {useImageRetry} from "../components/useImageRetry";
import VideoTagControl from "../components/VideoTagControl";
export default function VideoDetailPage(){
 const {id=""}=useParams(),videoId=Number(id),navigate=useNavigate();
 const query=useQuery({queryKey:["video",videoId],queryFn:({signal})=>getVideo(videoId,signal),enabled:Number.isInteger(videoId)&&videoId>0});
 const video=query.data,cover=mediaUrl(video?.cover||""),coverImage=useImageRetry(cover,"详情封面",{videoId});
 const first=video?.episodes[0]?.number||1;
 if(query.isLoading)return <div className="detail-loading"><div className="detail-skeleton"/><div className="detail-skeleton-copy"/></div>;
 if(query.isError||!video)return <div className="detail-error"><p>{query.error?.message||"作品不存在或暂时无法访问"}</p><Link to="/discover" className="button button-primary">返回发现</Link></div>;
 return <div className="detail-page"><button className="back-link" type="button" onClick={()=>navigate(-1)}><ArrowLeft size={17}/> 返回</button>
  <section className="detail-hero"><div className="detail-backdrop" style={!coverImage.failed?{backgroundImage:"linear-gradient(90deg,var(--page-bg) 0%,rgba(11,13,17,.88) 37%,rgba(11,13,17,.48) 100%),url("+JSON.stringify(coverImage.src)+")"}:undefined}/>
   <div className="detail-poster">{cover&&!coverImage.failed?<img src={coverImage.src} alt={video.title} onError={coverImage.onError}/>:<div className="poster-placeholder detail-poster-placeholder"><Play size={26}/><span>封面暂不可用</span></div>}</div><div className="detail-copy">
    <div className="detail-kicker"><span>DRAMORA ORIGINALS</span>{video.isFinished?"已完结":"连载中"}</div><h1>{video.title}</h1>
    <div className="detail-stats">{video.score>0&&<span><Star size={15} fill="currentColor"/> {video.score.toFixed(1)}</span>}<span>{video.totalEpisodes||video.episodeCount||video.episodes.length} 集</span>{video.isOriginal&&<span>原创作品</span>}</div>
    <p className="detail-description">{video.description||"暂无作品简介。"}</p><div className="detail-tags">{video.tags.map(tag=><span key={tag}>{tag}</span>)}</div>
    <div className="detail-actions"><button className="button button-primary" type="button" onClick={()=>navigate("/watch/"+video.id+"/"+first)}><Play size={17} fill="currentColor"/> 立即播放</button><span className="detail-meta-note"><Bookmark size={16}/> {video.collectCount.toLocaleString()} 人收藏</span></div>
    {video.authorName&&<div className="detail-author">作者 · {video.authorName}</div>}
   </div></section>
  <div className="detail-library-action"><VideoTagControl video={video} className="detail-video-tag-control"/></div>
  <section className="episode-section"><div className="section-heading"><div><span className="eyebrow">CHOOSE AN EPISODE</span><h2>选集播放</h2><p>共 {video.episodes.length||video.totalEpisodes} 集 · 选择任意一集开始观看</p></div></div>
   {video.episodes.length?<div className="episode-grid">{video.episodes.map(ep=><button className="episode-button" type="button" key={ep.number} onClick={()=>navigate("/watch/"+video.id+"/"+ep.number)}><span>{String(ep.number).padStart(2,"0")}</span><small>{ep.title||"第 "+ep.number+" 集"}</small></button>)}</div>:<div className="empty-state">暂无分集信息</div>}</section>
 </div>;
}
