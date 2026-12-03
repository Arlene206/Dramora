import {useState} from "react";
import {Link} from "react-router-dom";
import {Play,Star} from "lucide-react";
import {mediaUrl} from "../api/client";
import {recordDiagnostic,rememberFailedMediaUrl,sanitizeDiagnosticUrl} from "../diagnostics/store";
import type {VideoCard as Model} from "../api/types";
function episodes(video:Model):string{const count=video.totalEpisodes||video.episodeCount;return count?(video.isFinished?"全 "+count+" 集":"更新至 "+count+" 集"):"持续更新";}
export default function VideoCard({video,rank}:{video:Model;rank?:number}){
 const [imageFailed,setImageFailed]=useState(false),image=mediaUrl(video.cover);
 function onImageError(){setImageFailed(true);rememberFailedMediaUrl(image);recordDiagnostic("error","IMAGE","封面加载失败",{videoId:video.id,title:video.title,url:sanitizeDiagnosticUrl(image)});}
 return <article className="video-card"><Link className="poster-link" to={"/video/"+video.id} aria-label={"查看 "+video.title}><div className="poster-frame">
  {video.cover&&!imageFailed?<img src={image} alt={video.title} loading="lazy" onError={onImageError}/>:<div className="poster-placeholder" role="img" aria-label={video.title+" 封面不可用"}><Play size={26}/><span>封面暂不可用</span></div>}<div className="poster-shade"/>
  {rank!==undefined&&<span className="rank-number">{String(rank).padStart(2,"0")}</span>}
  <div className="poster-badges">{video.isOriginal&&<span className="poster-badge original">原创</span>}{video.isHot&&<span className="poster-badge hot">热播</span>}{!video.isHot&&!video.isOriginal&&video.badge&&<span className="poster-badge">{video.badge}</span>}</div>
  <span className="poster-play"><Play size={17} fill="currentColor"/></span><span className="poster-episodes">{episodes(video)}</span>
 </div><div className="video-card-copy"><h3>{video.title}</h3><div className="video-meta"><span>{video.tags[0]||"短剧"}</span>{video.score>0&&<span className="score"><Star size={12} fill="currentColor"/> {video.score.toFixed(1)}</span>}</div></div></Link></article>;
}