import Hls from "hls.js";
import {useEffect,useRef,useState} from "react";
import {useQuery} from "@tanstack/react-query";
import {ArrowLeft,Maximize,SkipForward} from "lucide-react";
import {Link,useNavigate,useParams} from "react-router-dom";
import {getPlayback,getVideo,mediaUrl} from "../api/client";
import {recordDiagnostic,sanitizeDiagnosticUrl} from "../diagnostics/store";
import {chooseHlsEngine} from "../player/runtime";
function isHlsSource(value:string):boolean{try{return new URL(value,window.location.href).pathname.toLowerCase().endsWith(".m3u8");}catch{return /\.m3u8(?:$|[?#])/i.test(value);}}
function videoErrorText(code:number):string{return ({1:"播放已中止",2:"网络错误，媒体下载失败",3:"视频解码失败",4:"视频格式或来源不受支持"} as Record<number,string>)[code]||"未知媒体错误";}
export default function PlayerPage(){
 const {id="",episode=""}=useParams(),videoId=Number(id),epNumber=Number(episode),navigate=useNavigate();
 const videoRef=useRef<HTMLVideoElement>(null),[playerError,setPlayerError]=useState("");
 const detailQuery=useQuery({queryKey:["video",videoId],queryFn:({signal})=>getVideo(videoId,signal),enabled:videoId>0});
 const playbackQuery=useQuery({queryKey:["playback",videoId,epNumber],queryFn:()=>getPlayback(videoId,epNumber),enabled:videoId>0&&epNumber>0,staleTime:0,gcTime:0,retry:0});
 const detail=detailQuery.data,playback=playbackQuery.data,episodes=detail?.episodes||[],next=episodes.find(item=>item.number>epNumber);
 useEffect(()=>{
  const element=videoRef.current;if(!element||!playback?.videoUrl)return;
  const source=mediaUrl(playback.videoUrl),hlsSource=isHlsSource(playback.videoUrl);
  const hlsSupported=Hls.isSupported(),nativeHls=element.canPlayType("application/vnd.apple.mpegurl");
  const hlsEngine=chooseHlsEngine(hlsSupported,nativeHls);setPlayerError("");
  recordDiagnostic("info","PLAYER","开始初始化媒体播放",{videoId,episode:epNumber,kind:hlsSource?"HLS":"DIRECT",url:sanitizeDiagnosticUrl(source),hlsSupported,nativeHls,hlsEngine});
  let hls:Hls|undefined;
  // Chromium-based browsers may return "maybe" from canPlayType without
  // actually decoding HLS. Prefer hls.js whenever MediaSource is supported.
  if(hlsSource&&hlsEngine==="hls.js"){
   hls=new Hls({enableWorker:true,lowLatencyMode:false,maxBufferLength:30,backBufferLength:20});hls.loadSource(source);hls.attachMedia(element);
   hls.on(Hls.Events.MANIFEST_PARSED,(_event,data)=>{recordDiagnostic("info","HLS","播放清单解析成功",{levels:data.levels?.length||0,codecs:data.levels?.map(level=>level.codecSet).filter(Boolean).slice(0,5)});void element.play().catch(error=>recordDiagnostic("warn","PLAYER","浏览器阻止自动播放",{error:error instanceof Error?error.message:String(error)}));});
   hls.on(Hls.Events.ERROR,(_event,data)=>{recordDiagnostic(data.fatal?"error":"warn","HLS","HLS.js "+data.type+" / "+data.details,{fatal:data.fatal,responseCode:data.response?.code||0,url:sanitizeDiagnosticUrl(data.url||data.frag?.url||source),reason:data.reason||""});if(data.fatal){setPlayerError("HLS 播放失败："+data.details+"（"+(data.response?.code?"HTTP "+data.response.code:data.type)+"）。请打开右下角 DEBUG 复制诊断信息。");hls?.destroy();}});
  }else if(hlsSource&&hlsEngine==="native"){element.src=source;element.load();void element.play().catch(error=>recordDiagnostic("warn","PLAYER","浏览器阻止自动播放",{error:error instanceof Error?error.message:String(error)}));}
  else if(!hlsSource){
   // Direct MP4/WebM sources use the browser's media element, never hls.js.
   element.src=source;element.load();void element.play().catch(error=>recordDiagnostic("warn","PLAYER","浏览器阻止自动播放",{error:error instanceof Error?error.message:String(error)}));
  }else{setPlayerError("当前浏览器不支持 HLS 播放。请打开右下角 DEBUG 复制诊断信息。");recordDiagnostic("error","PLAYER","浏览器不支持 HLS 且没有原生 HLS 解码器",{url:sanitizeDiagnosticUrl(source),nativeHls,hlsSupported});}
  return ()=>{hls?.destroy();element.pause();element.removeAttribute("src");element.load();};
 },[playback?.videoUrl,videoId,epNumber]);
 useEffect(()=>{function onKeyDown(event:KeyboardEvent){const element=videoRef.current;if(!element||event.target instanceof HTMLInputElement||event.target instanceof HTMLTextAreaElement)return;if(event.code==="Space"){event.preventDefault();if(element.paused)void element.play();else element.pause();}else if(event.code==="ArrowRight")element.currentTime=Math.min(element.duration||Infinity,element.currentTime+10);else if(event.code==="ArrowLeft")element.currentTime=Math.max(0,element.currentTime-10);else if(event.key.toLowerCase()==="m")element.muted=!element.muted;else if(event.key.toLowerCase()==="f"){if(!document.fullscreenElement)void element.parentElement?.requestFullscreen();else void document.exitFullscreen();}}window.addEventListener("keydown",onKeyDown);return ()=>window.removeEventListener("keydown",onKeyDown);},[]);
 function logVideoEvent(eventName:string){const element=videoRef.current;if(!element)return;const mediaError=element.error;recordDiagnostic(mediaError?"error":"info","PLAYER","video."+eventName,{currentTime:Number.isFinite(element.currentTime)?Math.round(element.currentTime*10)/10:0,readyState:element.readyState,networkState:element.networkState,duration:Number.isFinite(element.duration)?element.duration:0,errorCode:mediaError?.code||0,error:mediaError?videoErrorText(mediaError.code):""});if(mediaError)setPlayerError(videoErrorText(mediaError.code)+"。请打开右下角 DEBUG 复制诊断信息。");}
 function playNext(){if(next)navigate("/watch/"+videoId+"/"+next.number,{replace:true});}
 if(detailQuery.isLoading||playbackQuery.isLoading)return <div className="player-loading"><div className="spinner"/>正在获取播放地址…</div>;
 if(detailQuery.isError||playbackQuery.isError||!detail||!playback?.videoUrl)return <div className="player-error"><Link to={"/video/"+videoId}><ArrowLeft size={17}/> 返回作品详情</Link><h2>暂时无法开始播放</h2><p>{playbackQuery.error?.message||detailQuery.error?.message||"当前分集没有可用的播放地址。"}</p><button className="button button-primary" type="button" onClick={()=>void playbackQuery.refetch()}>重新获取播放地址</button><p className="player-debug-hint">请使用右下角 DEBUG → 复制诊断信息，便于定位失败环节。</p></div>;
 return <div className="player-page"><div className="player-topline"><Link to={"/video/"+videoId}><ArrowLeft size={17}/> 返回作品</Link><div><strong>{detail.title}</strong><span>第 {epNumber} 集</span></div><button className="player-top-action" type="button" onClick={()=>{const player=videoRef.current?.parentElement;if(player&&!document.fullscreenElement)void player.requestFullscreen();else if(document.fullscreenElement)void document.exitFullscreen();}}><Maximize size={17}/> 全屏</button></div>
  <div className="player-stage"><video ref={videoRef} controls playsInline preload="auto" onEnded={playNext} onError={()=>logVideoEvent("error")} onLoadedMetadata={()=>logVideoEvent("loadedmetadata")} onCanPlay={()=>logVideoEvent("canplay")} onPlaying={()=>logVideoEvent("playing")} onWaiting={()=>logVideoEvent("waiting")} onStalled={()=>logVideoEvent("stalled")} aria-label={detail.title+" 第 "+epNumber+" 集"}/>{playerError&&<div className="player-overlay-error"><p>{playerError}</p><button className="button button-primary" type="button" onClick={()=>void playbackQuery.refetch()}>重新获取播放地址</button></div>}</div>
  <div className="player-footer"><div><span className="eyebrow">NOW PLAYING</span><h2>{detail.title} · 第 {epNumber} 集</h2><p>空格播放/暂停 · ←/→ 快退快进 10 秒 · M 静音 · F 全屏</p></div>{next&&<button className="button button-primary" type="button" onClick={playNext}>下一集 <SkipForward size={16}/></button>}</div>
  <div className="player-episodes">{episodes.map(ep=><button type="button" key={ep.number} className={ep.number===epNumber?"episode-button selected":"episode-button"} onClick={()=>navigate("/watch/"+videoId+"/"+ep.number,{replace:true})}><span>{String(ep.number).padStart(2,"0")}</span><small>第 {ep.number} 集</small></button>)}</div>
 </div>;
}