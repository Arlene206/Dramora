import {asNumber,asRecord,asText,normalizeHomeData,normalizePage,normalizePlayback,normalizeRankItem,normalizeVideoCard,normalizeVideoDetail,type HomeData,type PageResult,type PlaybackInfo,type RankItem,type VideoCard,type VideoCategory,type VideoDetail} from "./types";
import {recordDiagnostic,sanitizeDiagnosticUrl} from "../diagnostics/store";
const SOURCE_KEY="dramora.web.apiBase",TOKEN_KEY="dramora.web.token";
const DEFAULT_API_BASE=import.meta.env.VITE_HG_API_BASE||"https://huangguoai.com";
const USE_PROXY=import.meta.env.VITE_HG_WEB_PROXY_ENABLED==="true";
export function normalizeApiBase(input:string):string{
 const value=input.trim();if(!value)throw new Error("请输入黄果源地址");
 const url=new URL(value.includes("://")?value:"https://"+value);
 if(url.protocol!=="http:"&&url.protocol!=="https:")throw new Error("只支持 HTTP 或 HTTPS 数据源");
 if(url.username||url.password||!url.hostname)throw new Error("数据源地址格式无效");
 return url.origin;
}
export function getApiBaseUrl():string{const saved=window.localStorage.getItem(SOURCE_KEY);try{return normalizeApiBase(saved||DEFAULT_API_BASE);}catch{return normalizeApiBase(DEFAULT_API_BASE);}}
export function setApiBaseUrl(input:string):string{const base=normalizeApiBase(input);window.localStorage.setItem(SOURCE_KEY,base);return base;}
export function setSessionToken(token:string|null):void{if(token&&token.trim())window.localStorage.setItem(TOKEN_KEY,token.trim());else window.localStorage.removeItem(TOKEN_KEY);}
export function getSessionToken():string|null{return window.localStorage.getItem(TOKEN_KEY);}
export function requiresQueryToken(path:string):boolean{return path.startsWith("/api/account/")||path.startsWith("/api/users/me/")||/^\/api\/videos\/\d+\/(like|collect)(?:\?|$)/.test(path)||/^\/api\/posts\/\d+\/(like|collect)(?:\?|$)/.test(path)||/^\/api\/posts\/\d+\/comments\/\d+\/like(?:\?|$)/.test(path)||/^\/api\/videos\/\d+\/comments\/\d+\/like(?:\?|$)/.test(path)||/^\/api\/users\/\d+\/follow(?:\?|$)/.test(path);}
export function proxyUrl(target:string,enabled=USE_PROXY):string{return enabled?"/__proxy?url="+encodeURIComponent(target):target;}
export function retryMediaUrl(value:string,attempt:number):string{if(attempt<=0||!value.startsWith("/__proxy?"))return value;return value+"&_retry="+attempt;}
const IMAGE_ORIGIN="https://pic.qnlycc.cn";
export function mediaUrl(value:string,enabled=USE_PROXY):string{
 const input=value.trim();if(!input||input.startsWith("data:")||input.startsWith("blob:"))return input;
 if(input.startsWith("/__proxy?"))return input;
 try{let target:URL;if(input.startsWith("//"))target=new URL("https:"+input);else if(input.startsWith("https://")||input.startsWith("http://"))target=new URL(input);else{let relative=input;while(relative.startsWith("/"))relative=relative.slice(1);target=new URL(relative,IMAGE_ORIGIN+"/");}if(target.protocol!=="http:"&&target.protocol!=="https:")return input;return proxyUrl(target.toString(),enabled);}catch{return input;}
}
export function buildApiTarget(path:string,base=getApiBaseUrl(),token=getSessionToken()):string{
 const url=new URL(path.replace(/^\/+/, ""),normalizeApiBase(base)+"/");
 if(token&&requiresQueryToken(path)&&!url.searchParams.has("token"))url.searchParams.set("token",token);
 return url.toString();
}
async function requestData<T>(path:string,options:{method?:string;body?:unknown;signal?:AbortSignal}={}):Promise<T>{
 const method=options.method||"GET",target=buildApiTarget(path),requestUrl=proxyUrl(target),started=performance.now();
 let response:Response;
 try{response=await fetch(requestUrl,{method,headers:{Accept:"application/json",...(options.body===undefined?{}:{"Content-Type":"application/json"})},body:options.body===undefined?undefined:JSON.stringify(options.body),signal:options.signal,credentials:"omit"});}
 catch(error){recordDiagnostic("error","API",method+" "+path,{url:sanitizeDiagnosticUrl(requestUrl),elapsedMs:Math.round(performance.now()-started),error:error instanceof Error?error.message:String(error)});throw error;}
 const elapsedMs=Math.round(performance.now()-started),contentType=response.headers.get("content-type")||"";
 recordDiagnostic(response.ok?"info":"error","API",method+" "+path,{status:response.status,elapsedMs,contentType,url:sanitizeDiagnosticUrl(requestUrl)});
 let envelope:unknown;try{envelope=await response.json();}catch{recordDiagnostic("error","API","接口响应不是有效 JSON",{status:response.status,contentType});throw new Error("接口返回格式异常（HTTP "+response.status+"）");}
 if(!response.ok)throw new Error(asText(asRecord(envelope).msg,"请求失败（HTTP "+response.status+"）"));
 const raw=asRecord(envelope);if(asNumber(raw.status)!==1)throw new Error(asText(raw.msg,"接口返回失败"));
 return raw.data as T;
}
export async function getHome(signal?:AbortSignal):Promise<HomeData>{return normalizeHomeData(await requestData("/api/home",{signal}));}
export async function getVideos(options:{page?:number;size?:number;sort?:string;signal?:AbortSignal}={}):Promise<PageResult<VideoCard>>{
 const p=new URLSearchParams({page:String(options.page||1),size:String(options.size||24)});if(options.sort)p.set("sort",options.sort);
 return normalizePage(await requestData("/api/videos?"+p.toString(),{signal:options.signal}),normalizeVideoCard);
}
export async function getCategoryVideos(route:string,options:{page?:number;size?:number;sort?:string;signal?:AbortSignal}={}):Promise<PageResult<VideoCard>>{
 const params=new URLSearchParams({page:String(options.page||1),size:String(options.size||36)});
 if(options.sort)params.set("sort",options.sort);
 const data=await requestData("/api/videos/category/"+encodeURIComponent(route)+"?"+params.toString(),{signal:options.signal});
 return normalizePage(data,normalizeVideoCard);
}
export async function getRanks(kind:"hot"|"recommend"|"potential",signal?:AbortSignal):Promise<RankItem[]>{
 const data=asRecord(await requestData("/api/ranks/"+kind,{signal}));return Array.isArray(data.items)?data.items.map(normalizeRankItem):[];
}
export async function getHotSearchWords(signal?:AbortSignal):Promise<string[]>{
 const data=asRecord(await requestData("/api/search/hot",{signal}));return Array.isArray(data.items)?data.items.map(item=>asText(asRecord(item).word??asRecord(item).name)).filter(Boolean):[];
}
export async function searchVideos(keyword:string,page=1,signal?:AbortSignal,sort=""):Promise<PageResult<VideoCard>>{
 const p=new URLSearchParams({q:keyword.trim(),page:String(page),size:"24"});if(sort&&sort!=="relevance")p.set("sort",sort);
 return normalizePage(await requestData("/api/search?"+p.toString(),{signal}),normalizeVideoCard);
}
export async function getVideo(id:number,signal?:AbortSignal):Promise<VideoDetail>{
 const raw=asRecord(await requestData("/api/videos/"+id,{signal}));return normalizeVideoDetail(raw.video??raw);
}
export async function getPlayback(id:number,ep:number):Promise<PlaybackInfo>{return normalizePlayback(await requestData("/api/videos/"+id+"/episodes/"+ep+"/playback",{method:"POST",body:{}}),id,ep);}
export async function getVideoCategories(signal?:AbortSignal):Promise<VideoCategory[]>{
 const data=asRecord(await requestData("/api/site/categories/video",{signal}));
 return Array.isArray(data.items)?data.items.map(item=>{const raw=asRecord(item);return {id:asNumber(raw.id),name:asText(raw.name),route:asText(raw.route),intro:asText(raw.intro??raw.description)};}).filter(item=>item.route):[];
}
