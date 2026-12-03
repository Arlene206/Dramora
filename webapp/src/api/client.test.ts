import {describe,expect,it} from "vitest";
import {buildApiTarget,mediaUrl,normalizeApiBase,proxyUrl,requiresQueryToken} from "./client";
describe("Dramora Web API routing",()=>{
 it("normalizes API origins",()=>{expect(normalizeApiBase("https://example.com/path?q=1")).toBe("https://example.com");expect(normalizeApiBase("example.com")).toBe("https://example.com");});
 it("rejects unsafe source URLs",()=>{expect(()=>normalizeApiBase("file:///tmp")).toThrow();expect(()=>normalizeApiBase("https://user:pass@example.com")).toThrow();});
 it("adds tokens only to protected requests",()=>{expect(requiresQueryToken("/api/account/me")).toBe(true);expect(requiresQueryToken("/api/videos/7/collect")).toBe(true);expect(requiresQueryToken("/api/videos/7/episodes/1/playback")).toBe(false);});
 it("never puts session tokens on playback URLs",()=>{expect(buildApiTarget("/api/videos/7/episodes/2/playback","https://source.test","secret")).toBe("https://source.test/api/videos/7/episodes/2/playback");expect(new URL(buildApiTarget("/api/account/me","https://source.test","a+b")).searchParams.get("token")).toBe("a+b");});
 it("resolves relative image paths against the Flutter-compatible picture CDN",()=>{expect(mediaUrl("/covers/one.jpg",false)).toBe("https://pic.qnlycc.cn/covers/one.jpg");expect(mediaUrl("covers/two.jpg",false)).toBe("https://pic.qnlycc.cn/covers/two.jpg");expect(mediaUrl("https://img.example/cover.jpg",false)).toBe("https://img.example/cover.jpg");});
 it("wraps only when same-origin proxy mode is enabled",()=>{expect(proxyUrl("https://source.test/api/home",false)).toBe("https://source.test/api/home");expect(decodeURIComponent(proxyUrl("https://source.test/api/home",true).split("url=")[1])).toBe("https://source.test/api/home");});
});

import {normalizePage,normalizeHomeData,normalizeVideoDetail} from "./types";

describe("Huangguo response model mapping",()=>{
  it("reads the nested pagination object used by the Flutter API model",()=>{
    const page=normalizePage({
      items:[{id:41,title:"第一个故事",cover:"/cover.jpg"}],
      pagination:{page:2,pages:7,size:24,total:153}
    },item=>item);
    expect(page).toEqual({items:[{id:41,title:"第一个故事",cover:"/cover.jpg"}],page:2,pages:7,total:153});
  });

  it("normalizes the real home response sections without fabricating content",()=>{
    const home=normalizeHomeData({
      banners:[{id:1,video_id:41,title:"主视觉",image:"https://img.example/hero.jpg",desc:"简介",score:9.2,tags:["都市"]}],
      featured:[{id:41,title:"第一个故事",cover:"https://img.example/cover.jpg",episode_count:12,is_finished:1}],
      latest:[{id:42,title:"新故事",cover:"https://img.example/new.jpg"}],
      cate_rec:[{cate_id:3,name:"精选分类",videos:[{id:41,title:"第一个故事",cover:"https://img.example/cover.jpg"}]}]
    });
    expect(home.banners[0]?.videoId).toBe(41);
    expect(home.featured[0]?.totalEpisodes).toBe(0);
    expect(home.latest[0]?.id).toBe(42);
    expect(home.categoryRails[0]?.videos[0]?.id).toBe(41);
  });

  it("maps episode number aliases and streams consistently",()=>{
    const detail=normalizeVideoDetail({
      id:7,title:"分集测试",cover:"https://img.example/7.jpg",
      episodes:[{ep_num:1,title:"第一集"},{ep:2,title:"第二集"}]
    });
    expect(detail.episodes.map(item=>item.number)).toEqual([1,2]);
  });
});
