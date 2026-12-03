import Hls from "hls.js";
import {useEffect,useRef,useState} from "react";
import {useQuery} from "@tanstack/react-query";
import {ArrowLeft,Maximize,SkipForward} from "lucide-react";
import {Link,useNavigate,useParams} from "react-router-dom";
import {getPlayback,getVideo,mediaUrl} from "../api/client";
export default function PlayerPage(){
 const {id="",episode=""}=useParams(),videoId=Number(id),epNumber=Number(episode),navigate=useNavigate();
 const videoRef=useRef<HTMLVideoElement>(null),[playerError,setPlayerError]=useState("");
 const detailQuery=useQuery({queryKey:["video",videoId],queryFn:({signal})=>getVideo(videoId,signal),enabled:videoId>0});
 const playbackQuery=useQuery({queryKey:["playback",videoId,epNumber],queryFn:()=>getPlayback(videoId,epNumber),enabled:videoId>0&&epNumber>0,staleTime:0,gcTime:0,retry:0});
 const detail=detailQuery.data,playback=playbackQuery.data,episodes=detail?.episodes||[],next=episodes.find(item=>item.number>epNumber);
 useEffect(()=>{
  const element=videoRef.current;if(!element||!playback?.videoUrl)return;
  const source=mediaUrl(playback.videoUrl);setPlayerError("");let hls:Hls|undefined;
  if(Hls.isSupported()){
   hls=new Hls({enableWorker:true,lowLatencyMode:false,maxBufferLength:30,backBufferLength:20});hls.loadSource(source);hls.attachMedia(element);
   hls.on(Hls.Events.ERROR,(_event,data)=>{if(data.fatal){setPlayerError(data.type===Hls.ErrorTypes.NETWORK_ERROR?"视频流连接失败，请重新获取播放地址。":"当前浏览器无法解码该视频流。");hls?.destroy();}});
   hls.on(Hls.Events.MANIFEST_PARSED,()=>{void element.play().catch(()=>undefined);});
  }else if(element.canPlayType("application/vnd.apple.mpegurl")){element.src=source;void element.play().catch(()=>undefined);}
  else setPlayerError("当前浏览器不支持 HLS 播放。");
  return ()=>{hls?.destroy();element.pause();element.removeAttribute("src");element.load();};
 },[playback?.videoUrl]);
 useEffect(()=>{
  function onKeyDown(event:KeyboardEvent){const element=videoRef.current;if(!element||event.target instanceof HTMLInputElement)return;
   if(event.code==="Space"){event.preventDefault();if(element.paused)void element.play();else element.pause();}
   else if(event.code==="ArrowRight")element.currentTime=Math.min(element.duration||Infinity,element.currentTime+10);
   else if(event.code==="ArrowLeft")element.currentTime=Math.max(0,element.currentTime-10);
   else if(event.key.toLowerCase()==="m")element.muted=!element.muted;
   else if(event.key.toLowerCase()==="f"){if(!document.fullscreenElement)void element.parentElement?.requestFullscreen();else void document.exitFullscreen();}
  }
  window.addEventListener("keydown",onKeyDown);return ()=>window.removeEventListener("keydown",onKeyDown);
 },[]);
 function playNext(){if(next)navigate("/watch/"+videoId+"/"+next.number,{replace:true});}
 if(detailQuery.isLoading||playbackQuery.isLoading)return <div className="player-loading"><div className="spinner"/>正在获取播放地址…</div>;
 if(detailQuery.isError||playbackQuery.isError||!detail||!playback?.videoUrl)return <div className="player-error"><Link to={"/video/"+videoId}><ArrowLeft size={17}/> 返回作品详情</Link><h2>暂时无法开始播放</h2><p>{playbackQuery.error?.message||detailQuery.error?.message||"当前分集没有可用的播放地址。"}</p><button className="button button-primary" type="button" onClick={()=>void playbackQuery.refetch()}>重新获取播放地址</button></div>;
 return <div className="player-page"><div className="player-topline"><Link to={"/video/"+videoId}><ArrowLeft size={17}/> 返回作品</Link><div><strong>{detail.title}</strong><span>第 {epNumber} 集</span></div>
  <button className="player-top-action" type="button" onClick={()=>{const player=videoRef.current?.parentElement;if(player&&!document.fullscreenElement)void player.requestFullscreen();else if(document.fullscreenElement)void document.exitFullscreen();}}><Maximize size={17}/> 全屏</button></div>
  <div className="player-stage"><video ref={videoRef} controls playsInline preload="auto" onEnded={playNext} aria-label={detail.title+" 第 "+epNumber+" 集"}/>
   {playerError&&<div className="player-overlay-error"><p>{playerError}</p><button className="button button-primary" type="button" onClick={()=>void playbackQuery.refetch()}>重试</button></div>}</div>
  <div className="player-footer"><div><span className="eyebrow">NOW PLAYING</span><h2>{detail.title} · 第 {epNumber} 集</h2><p>空格播放/暂停 · ←/→ 快退快进 10 秒 · M 静音 · F 全屏</p></div>{next&&<button className="button button-primary" type="button" onClick={playNext}>下一集 <SkipForward size={16}/></button>}</div>
  <div className="player-episodes">{episodes.map(ep=><button type="button" key={ep.number} className={ep.number===epNumber?"episode-button selected":"episode-button"} onClick={()=>navigate("/watch/"+videoId+"/"+ep.number,{replace:true})}><span>{String(ep.number).padStart(2,"0")}</span><small>第 {ep.number} 集</small></button>)}</div>
 </div>;
}