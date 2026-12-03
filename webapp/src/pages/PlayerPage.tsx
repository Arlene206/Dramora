import Hls from "hls.js";
import {useEffect,useRef,useState} from "react";
import {useQuery} from "@tanstack/react-query";
import {ArrowLeft,Maximize,Minimize,Pause,Play,SkipBack,SkipForward,Volume2,VolumeX} from "lucide-react";
import {Link,useNavigate,useParams} from "react-router-dom";
import {getPlayback,getVideo,mediaUrl} from "../api/client";
import {recordDiagnostic,sanitizeDiagnosticUrl} from "../diagnostics/store";
import {chooseHlsEngine} from "../player/runtime";
function isHlsSource(value:string):boolean{try{return new URL(value,window.location.href).pathname.toLowerCase().endsWith(".m3u8");}catch{return /\.m3u8(?:$|[?#])/i.test(value);}}
function videoErrorText(code:number):string{return ({1:"播放已中止",2:"网络错误，媒体下载失败",3:"视频解码失败",4:"视频格式或来源不受支持"} as Record<number,string>)[code]||"未知媒体错误";}
function formatTime(value:number):string{if(!Number.isFinite(value)||value<0)return "0:00";const seconds=Math.floor(value);return Math.floor(seconds/60)+":"+String(seconds%60).padStart(2,"0");}
export default function PlayerPage(){
 const {id="",episode=""}=useParams(),videoId=Number(id),epNumber=Number(episode),navigate=useNavigate();
 const videoRef=useRef<HTMLVideoElement>(null),[playerError,setPlayerError]=useState("");
 const [isPlaying,setIsPlaying]=useState(false),[currentTime,setCurrentTime]=useState(0),[duration,setDuration]=useState(0);
 const [muted,setMuted]=useState(false),[volume,setVolume]=useState(1),[isFullscreen,setIsFullscreen]=useState(false);
 const detailQuery=useQuery({queryKey:["video",videoId],queryFn:({signal})=>getVideo(videoId,signal),enabled:videoId>0});
 const playbackQuery=useQuery({queryKey:["playback",videoId,epNumber],queryFn:()=>getPlayback(videoId,epNumber),enabled:videoId>0&&epNumber>0,staleTime:0,gcTime:0,retry:0});
 const detail=detailQuery.data,playback=playbackQuery.data,episodes=detail?.episodes||[],next=episodes.find(item=>item.number>epNumber);
 useEffect(()=>{
  const element=videoRef.current;if(!element||!playback?.videoUrl)return;
  const source=mediaUrl(playback.videoUrl),hlsSource=isHlsSource(playback.videoUrl);
  const hlsSupported=Hls.isSupported(),nativeHls=element.canPlayType("application/vnd.apple.mpegurl");
  const hlsEngine=chooseHlsEngine(hlsSupported,nativeHls);setPlayerError("");setIsPlaying(false);setCurrentTime(0);setDuration(0);
  recordDiagnostic("info","PLAYER","开始初始化媒体播放",{videoId,episode:epNumber,kind:hlsSource?"HLS":"DIRECT",url:sanitizeDiagnosticUrl(source),hlsSupported,nativeHls,hlsEngine});
  let hls:Hls|undefined;
  if(hlsSource&&hlsEngine==="hls.js"){
   hls=new Hls({enableWorker:true,lowLatencyMode:false,maxBufferLength:30,backBufferLength:20});hls.loadSource(source);hls.attachMedia(element);
   hls.on(Hls.Events.MANIFEST_PARSED,(_event,data)=>{recordDiagnostic("info","HLS","播放清单解析成功",{levels:data.levels?.length||0,codecs:data.levels?.map(level=>level.codecSet).filter(Boolean).slice(0,5)});void element.play().catch(error=>recordDiagnostic("warn","PLAYER","浏览器阻止自动播放",{error:error instanceof Error?error.message:String(error)}));});
   hls.on(Hls.Events.ERROR,(_event,data)=>{recordDiagnostic(data.fatal?"error":"warn","HLS","HLS.js "+data.type+" / "+data.details,{fatal:data.fatal,responseCode:data.response?.code||0,url:sanitizeDiagnosticUrl(data.url||data.frag?.url||source),reason:data.reason||""});if(data.fatal){setPlayerError("HLS 播放失败："+data.details+"（"+(data.response?.code?"HTTP "+data.response.code:data.type)+"）。请打开右下角 DEBUG 复制诊断信息。");hls?.destroy();}});
  }else if(hlsSource&&hlsEngine==="native"){element.src=source;element.load();void element.play().catch(error=>recordDiagnostic("warn","PLAYER","浏览器阻止自动播放",{error:error instanceof Error?error.message:String(error)}));}
  else if(!hlsSource){element.src=source;element.load();void element.play().catch(error=>recordDiagnostic("warn","PLAYER","浏览器阻止自动播放",{error:error instanceof Error?error.message:String(error)}));}
  else{setPlayerError("当前浏览器不支持 HLS 播放。请打开右下角 DEBUG 复制诊断信息。");recordDiagnostic("error","PLAYER","浏览器不支持 HLS 且没有原生 HLS 解码器",{url:sanitizeDiagnosticUrl(source),nativeHls,hlsSupported});}
  return ()=>{hls?.destroy();element.pause();element.removeAttribute("src");element.load();};
 },[playback?.videoUrl,videoId,epNumber]);
 useEffect(()=>{
  function onKeyDown(event:KeyboardEvent){
   const element=videoRef.current;if(!element||event.target instanceof HTMLInputElement||event.target instanceof HTMLTextAreaElement)return;
   if(event.code==="Space"){event.preventDefault();togglePlayback();}
   else if(event.code==="ArrowRight")seekBy(10);
   else if(event.code==="ArrowLeft")seekBy(-10);
   else if(event.key.toLowerCase()==="m")toggleMute();
   else if(event.key.toLowerCase()==="f")toggleFullscreen();
  }
  window.addEventListener("keydown",onKeyDown);return ()=>window.removeEventListener("keydown",onKeyDown);
 },[]);
 useEffect(()=>{
  function syncFullscreen(){setIsFullscreen(document.fullscreenElement===videoRef.current?.parentElement);}
  document.addEventListener("fullscreenchange",syncFullscreen);return ()=>document.removeEventListener("fullscreenchange",syncFullscreen);
 },[]);
 function togglePlayback(){
  const element=videoRef.current;if(!element)return;
  if(element.paused){void element.play().catch(error=>setPlayerError(error instanceof Error?error.message:"浏览器阻止了播放，请再次点击播放按钮。"));}
  else element.pause();
 }
 function seekBy(offset:number){
  const element=videoRef.current;if(!element)return;
  const limit=Number.isFinite(element.duration)?element.duration:element.currentTime+offset;
  element.currentTime=Math.max(0,Math.min(limit,element.currentTime+offset));setCurrentTime(element.currentTime);
 }
 function toggleMute(){
  const element=videoRef.current;if(!element)return;
  element.muted=!element.muted;if(!element.muted&&element.volume===0)element.volume=.5;
  setMuted(element.muted);setVolume(element.volume);
 }
 function changeVolume(value:number){
  const element=videoRef.current;if(!element)return;
  element.volume=Math.max(0,Math.min(1,value));element.muted=element.volume===0;
  setVolume(element.volume);setMuted(element.muted);
 }
 function toggleFullscreen(){
  const stage=videoRef.current?.parentElement;if(!stage)return;
  if(document.fullscreenElement){void document.exitFullscreen();}
  else if(stage.requestFullscreen){void stage.requestFullscreen();}
 }
 function logVideoEvent(eventName:string){
  const element=videoRef.current;if(!element)return;const mediaError=element.error;
  recordDiagnostic(mediaError?"error":"info","PLAYER","video."+eventName,{currentTime:Number.isFinite(element.currentTime)?Math.round(element.currentTime*10)/10:0,readyState:element.readyState,networkState:element.networkState,duration:Number.isFinite(element.duration)?element.duration:0,errorCode:mediaError?.code||0,error:mediaError?videoErrorText(mediaError.code):""});
  if(mediaError)setPlayerError(videoErrorText(mediaError.code)+"。请打开右下角 DEBUG 复制诊断信息。");
 }
 function playNext(){if(next)navigate("/watch/"+videoId+"/"+next.number,{replace:true});}
 if(detailQuery.isLoading||playbackQuery.isLoading)return <div className="player-loading"><div className="spinner"/>正在获取播放地址…</div>;
 if(detailQuery.isError||playbackQuery.isError||!detail||!playback?.videoUrl)return <div className="player-error"><Link to={"/video/"+videoId}><ArrowLeft size={17}/> 返回作品详情</Link><h2>暂时无法开始播放</h2><p>{playbackQuery.error?.message||detailQuery.error?.message||"当前分集没有可用的播放地址。"}</p><button className="button button-primary" type="button" onClick={()=>void playbackQuery.refetch()}>重新获取播放地址</button><p className="player-debug-hint">请使用右下角 DEBUG → 复制诊断信息，便于定位失败环节。</p></div>;
 return <div className="player-page">
  <div className="player-topline"><Link to={"/video/"+videoId}><ArrowLeft size={17}/> 返回作品</Link><div><strong>{detail.title}</strong><span>第 {epNumber} 集</span></div><button className="player-top-action" type="button" onClick={toggleFullscreen}>{isFullscreen?<Minimize size={17}/>:<Maximize size={17}/>} {isFullscreen?"退出全屏":"全屏"}</button></div>
  <div className="player-stage">
   <video ref={videoRef} playsInline preload="metadata" onClick={togglePlayback} onEnded={playNext}
    onError={()=>logVideoEvent("error")} onLoadedMetadata={event=>{setDuration(Number.isFinite(event.currentTarget.duration)?event.currentTarget.duration:0);logVideoEvent("loadedmetadata");}}
    onDurationChange={event=>setDuration(Number.isFinite(event.currentTarget.duration)?event.currentTarget.duration:0)}
    onTimeUpdate={event=>setCurrentTime(event.currentTarget.currentTime)} onPlay={()=>setIsPlaying(true)} onPause={()=>setIsPlaying(false)}
    onVolumeChange={event=>{setMuted(event.currentTarget.muted);setVolume(event.currentTarget.volume);}}
    onCanPlay={()=>logVideoEvent("canplay")} onPlaying={()=>{setIsPlaying(true);logVideoEvent("playing");}}
    onWaiting={()=>logVideoEvent("waiting")} onStalled={()=>logVideoEvent("stalled")} aria-label={detail.title+" 第 "+epNumber+" 集"}/>
   {!isPlaying&&!playerError&&<button className="player-center-play" type="button" onClick={togglePlayback} aria-label="播放"><Play size={34} fill="currentColor"/></button>}
   {playerError&&<div className="player-overlay-error"><p>{playerError}</p><button className="button button-primary" type="button" onClick={()=>void playbackQuery.refetch()}>重新获取播放地址</button></div>}
   <div className="player-controls" role="group" aria-label="视频播放控制">
    <div className="player-progress-row"><span>{formatTime(currentTime)}</span><input type="range" min="0" max={Math.max(duration,1)} step="0.1" value={Math.min(currentTime,Math.max(duration,1))} aria-label="播放进度" onChange={event=>{const value=Number(event.currentTarget.value);if(videoRef.current){videoRef.current.currentTime=value;setCurrentTime(value);}}}/><span>{formatTime(duration)}</span></div>
    <div className="player-control-row">
     <div className="player-control-group">
      <button type="button" className="player-control-button" onClick={()=>seekBy(-10)} aria-label="后退 10 秒" title="后退 10 秒"><SkipBack size={19}/><small>10</small></button>
      <button type="button" className="player-control-button player-toggle-button" onClick={togglePlayback} aria-label={isPlaying?"暂停":"播放"} title={isPlaying?"暂停":"播放"}>{isPlaying?<Pause size={20} fill="currentColor"/>:<Play size={20} fill="currentColor"/>}</button>
      <button type="button" className="player-control-button" onClick={()=>seekBy(10)} aria-label="前进 10 秒" title="前进 10 秒"><SkipForward size={19}/><small>10</small></button>
      {next&&<button type="button" className="player-control-button" onClick={playNext} aria-label="下一集" title="下一集"><SkipForward size={19}/></button>}
     </div>
     <div className="player-control-group">
      <button type="button" className="player-control-button" onClick={toggleMute} aria-label={muted?"取消静音":"静音"} title={muted?"取消静音":"静音"}>{muted||volume===0?<VolumeX size={19}/>:<Volume2 size={19}/>}</button>
      <input className="player-volume" type="range" min="0" max="1" step="0.05" value={muted?0:volume} onChange={event=>changeVolume(Number(event.currentTarget.value))} aria-label="音量"/>
      <button type="button" className="player-control-button" onClick={toggleFullscreen} aria-label={isFullscreen?"退出全屏":"全屏"} title={isFullscreen?"退出全屏":"全屏"}>{isFullscreen?<Minimize size={19}/>:<Maximize size={19}/>}</button>
     </div>
    </div>
   </div>
  </div>
  <div className="player-footer"><div><span className="eyebrow">NOW PLAYING</span><h2>{detail.title} · 第 {epNumber} 集</h2><p>空格播放/暂停 · ←/→ 快退快进 10 秒 · M 静音 · F 全屏</p></div>{next&&<button className="button button-primary" type="button" onClick={playNext}>下一集 <SkipForward size={16}/></button>}</div>
  <div className="player-episodes">{episodes.map(ep=><button type="button" key={ep.number} className={ep.number===epNumber?"episode-button selected":"episode-button"} onClick={()=>navigate("/watch/"+videoId+"/"+ep.number,{replace:true})}><span>{String(ep.number).padStart(2,"0")}</span><small>第 {ep.number} 集</small></button>)}</div>
 </div>;
}
