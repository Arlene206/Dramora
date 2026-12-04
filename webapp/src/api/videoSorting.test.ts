import {describe,expect,it} from "vitest";
import {sortSearchResults} from "./videoSorting";
import type {VideoCard} from "./types";
function video(id:number,score:number,createdAt:string,hot:number):VideoCard{
  return {id,title:"影片 "+id,cover:"",description:"",tags:[],score,episodeCount:0,totalEpisodes:0,isFinished:false,isOriginal:false,isHot:false,badge:"",hot,likeCount:0,collectCount:0,commentCount:0,createdAt};
}
describe("search result sorting",()=>{
  const items=[video(1,8.2,"2025-01-01",90),video(2,9.6,"2024-01-01",30),video(3,7.5,"2026-01-01",120)];
  it("preserves relevance order by default",()=>expect(sortSearchResults(items,"relevance").map(item=>item.id)).toEqual([1,2,3]));
  it("ranks by rating from high to low",()=>expect(sortSearchResults(items,"score").map(item=>item.id)).toEqual([2,1,3]));
  it("ranks newest updates first",()=>expect(sortSearchResults(items,"new").map(item=>item.id)).toEqual([3,1,2]));
  it("prefers the explicit update timestamp over the creation timestamp",()=>{
    const updated=[{...items[0],updatedAt:"2026-01-01"},{...items[1],updatedAt:"2026-06-01"}];
    expect(sortSearchResults(updated,"new").map(item=>item.id)).toEqual([2,1]);
  });
  it("ranks by popularity from high to low",()=>expect(sortSearchResults(items,"hot").map(item=>item.id)).toEqual([3,1,2]));
});
