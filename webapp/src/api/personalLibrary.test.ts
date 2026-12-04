import {describe,expect,it} from "vitest";
import type {VideoCard} from "./types";
import {addPersonalTagToLibrary,createEmptyPersonalLibrary,removePersonalTagFromLibrary,toggleVideoPersonalTagInLibrary,videosForTag} from "./personalLibrary";
const video:VideoCard={id:7,title:"测试短剧",cover:"/cover.jpg",description:"简介",tags:["都市"],score:9.1,episodeCount:12,totalEpisodes:12,isFinished:true,isOriginal:false,isHot:false,badge:"",hot:100,likeCount:2,collectCount:3,commentCount:0,createdAt:"2026-12-01"};
describe("personal video tags",()=>{
  it("creates trimmed tags and prevents duplicate names",()=>{
    const created=addPersonalTagToLibrary(createEmptyPersonalLibrary(),"  高分必看  ");
    expect(created.tags).toEqual(["稍后再看","高分必看"]);
    expect(addPersonalTagToLibrary(created,"高分必看")).toBe(created);
  });
  it("assigns and removes a video from a tag",()=>{
    const base=addPersonalTagToLibrary(createEmptyPersonalLibrary(),"高分必看");
    const tagged=toggleVideoPersonalTagInLibrary(base,video,"高分必看");
    expect(videosForTag(tagged,"高分必看").map(item=>item.id)).toEqual([7]);
    const untagged=toggleVideoPersonalTagInLibrary(tagged,video,"高分必看");
    expect(videosForTag(untagged,"高分必看")).toEqual([]);
  });
  it("removing a tag removes only that tag's assignments",()=>{
    let state=addPersonalTagToLibrary(createEmptyPersonalLibrary(),"高分必看");
    state=toggleVideoPersonalTagInLibrary(state,video,"稍后再看");
    state=toggleVideoPersonalTagInLibrary(state,video,"高分必看");
    const remaining=removePersonalTagFromLibrary(state,"高分必看");
    expect(remaining.tags).toEqual(["稍后再看"]);
    expect(videosForTag(remaining,"稍后再看").map(item=>item.id)).toEqual([7]);
    expect(remaining.videoTags["7"]).toEqual(["稍后再看"]);
  });
});
