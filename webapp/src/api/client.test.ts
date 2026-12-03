import {describe,expect,it} from "vitest";
import {buildApiTarget,normalizeApiBase,proxyUrl,requiresQueryToken} from "./client";
describe("Dramora Web API routing",()=>{
 it("normalizes API origins",()=>{expect(normalizeApiBase("https://example.com/path?q=1")).toBe("https://example.com");expect(normalizeApiBase("example.com")).toBe("https://example.com");});
 it("rejects unsafe source URLs",()=>{expect(()=>normalizeApiBase("file:///tmp")).toThrow();expect(()=>normalizeApiBase("https://user:pass@example.com")).toThrow();});
 it("adds tokens only to protected requests",()=>{expect(requiresQueryToken("/api/account/me")).toBe(true);expect(requiresQueryToken("/api/videos/7/collect")).toBe(true);expect(requiresQueryToken("/api/videos/7/episodes/1/playback")).toBe(false);});
 it("never puts session tokens on playback URLs",()=>{expect(buildApiTarget("/api/videos/7/episodes/2/playback","https://source.test","secret")).toBe("https://source.test/api/videos/7/episodes/2/playback");expect(new URL(buildApiTarget("/api/account/me","https://source.test","a+b")).searchParams.get("token")).toBe("a+b");});
 it("wraps only when same-origin proxy mode is enabled",()=>{expect(proxyUrl("https://source.test/api/home",false)).toBe("https://source.test/api/home");expect(decodeURIComponent(proxyUrl("https://source.test/api/home",true).split("url=")[1])).toBe("https://source.test/api/home");});
});