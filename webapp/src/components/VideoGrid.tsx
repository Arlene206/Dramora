import VideoCard from "./VideoCard";
import type {VideoCard as Model} from "../api/types";
export default function VideoGrid({videos,loading=false,emptyText="暂时没有找到作品"}:{videos:Model[];loading?:boolean;emptyText?:string}){
 if(loading)return <div className="video-grid">{Array.from({length:12}).map((_,i)=><div className="poster-skeleton" key={i}/>)}</div>;
 if(!videos.length)return <div className="empty-state">{emptyText}</div>;
 return <div className="video-grid">{videos.map(video=><VideoCard key={video.id} video={video}/>)}</div>;
}