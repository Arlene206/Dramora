import type {VideoCard} from "./types";
export type SearchSort="relevance"|"score"|"new"|"hot";
function timestamp(value:string):number{
  const parsed=Date.parse(value);
  return Number.isFinite(parsed)?parsed:0;
}
export function sortSearchResults(videos:VideoCard[],sort:SearchSort):VideoCard[]{
  if(sort==="relevance")return [...videos];
  const metric=(video:VideoCard):number=>{
    if(sort==="score")return video.score;
    if(sort==="new")return timestamp(video.updatedAt||video.createdAt);
    return video.hot;
  };
  return videos.map((video,index)=>({video,index})).sort((a,b)=>{
    const difference=metric(b.video)-metric(a.video);
    if(difference!==0)return difference;
    const scoreDifference=b.video.score-a.video.score;
    return scoreDifference!==0?scoreDifference:a.index-b.index;
  }).map(item=>item.video);
}
