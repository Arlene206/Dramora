import {useSyncExternalStore} from "react";
import type {VideoCard} from "./types";
export type PersonalLibrary={tags:string[];videoTags:Record<string,string[]>;videos:Record<string,VideoCard>};
const STORAGE_KEY="dramora.web.personalLibrary";
const CHANGE_EVENT="dramora:personal-library-change";
const SERVER_SNAPSHOT:PersonalLibrary={tags:[],videoTags:{},videos:{}};
export function createEmptyPersonalLibrary():PersonalLibrary{return {tags:["稍后再看"],videoTags:{},videos:{}};}
export function normalizePersonalLibrary(value:unknown):PersonalLibrary{
  const raw=value!==null&&typeof value==="object"?value as Record<string,unknown>:{};
  const tags=Array.isArray(raw.tags)?Array.from(new Set(raw.tags.filter((item):item is string=>typeof item==="string").map(item=>item.trim().slice(0,24)).filter(Boolean))):[];
  const rawAssignments=raw.videoTags!==null&&typeof raw.videoTags==="object"?raw.videoTags as Record<string,unknown>:{};
  const videoTags:Record<string,string[]>={};
  for(const [id,value] of Object.entries(rawAssignments)){
    const assignments=Array.isArray(value)?Array.from(new Set(value.filter((item):item is string=>typeof item==="string"&&tags.includes(item)))):[];
    if(Number(id)>0&&assignments.length)videoTags[id]=assignments;
  }
  const rawVideos=raw.videos!==null&&typeof raw.videos==="object"?raw.videos as Record<string,unknown>:{};
  const videos:Record<string,VideoCard>={};
  for(const [id,value] of Object.entries(rawVideos)){
    if(Number(id)>0&&value!==null&&typeof value==="object"&&Number((value as Record<string,unknown>).id)===Number(id)&&videoTags[id]?.length){
      videos[id]=value as VideoCard;
    }
  }
  return {tags,videoTags,videos};
}
export function addPersonalTagToLibrary(library:PersonalLibrary,name:string):PersonalLibrary{
  const tag=name.trim().slice(0,24);
  if(!tag||library.tags.some(item=>item.toLocaleLowerCase()===tag.toLocaleLowerCase()))return library;
  return {...library,tags:[...library.tags,tag]};
}
export function removePersonalTagFromLibrary(library:PersonalLibrary,tag:string):PersonalLibrary{
  if(!library.tags.includes(tag))return library;
  const tags=library.tags.filter(item=>item!==tag);
  const videoTags:Record<string,string[]>={},videos:Record<string,VideoCard>={};
  for(const [id,assigned] of Object.entries(library.videoTags)){
    const remaining=assigned.filter(item=>item!==tag);
    if(remaining.length){videoTags[id]=remaining;if(library.videos[id])videos[id]=library.videos[id];}
  }
  return {tags,videoTags,videos};
}
export function toggleVideoPersonalTagInLibrary(library:PersonalLibrary,video:VideoCard,tag:string):PersonalLibrary{
  if(video.id<=0||!library.tags.includes(tag))return library;
  const id=String(video.id),assigned=[...(library.videoTags[id]||[])],index=assigned.indexOf(tag);
  if(index>=0)assigned.splice(index,1);else assigned.push(tag);
  const videoTags={...library.videoTags},videos={...library.videos};
  if(assigned.length){videoTags[id]=assigned;videos[id]=video;}else{delete videoTags[id];delete videos[id];}
  return {...library,videoTags,videos};
}
export function videosForTag(library:PersonalLibrary,tag:string):VideoCard[]{
  return Object.entries(library.videoTags).filter(([,assigned])=>assigned.includes(tag))
    .map(([id])=>library.videos[id]).filter((video):video is VideoCard=>Boolean(video));
}
function loadLibrary():PersonalLibrary{
  if(typeof window==="undefined")return createEmptyPersonalLibrary();
  try{const stored=window.localStorage.getItem(STORAGE_KEY);return stored?normalizePersonalLibrary(JSON.parse(stored)):createEmptyPersonalLibrary();}
  catch{return createEmptyPersonalLibrary();}
}
let snapshot=loadLibrary();
function saveLibrary(next:PersonalLibrary):void{
  snapshot=normalizePersonalLibrary(next);
  try{if(typeof window!=="undefined")window.localStorage.setItem(STORAGE_KEY,JSON.stringify(snapshot));}catch{/* Keep the in-memory list usable when storage is unavailable. */}
  if(typeof window!=="undefined")window.dispatchEvent(new Event(CHANGE_EVENT));
}
export function getPersonalLibrary():PersonalLibrary{return snapshot;}
export function subscribePersonalLibrary(listener:()=>void):()=>void{
  if(typeof window==="undefined")return ()=>undefined;
  const onStorage=(event:StorageEvent)=>{if(event.key===STORAGE_KEY||event.key===null){snapshot=loadLibrary();listener();}};
  window.addEventListener(CHANGE_EVENT,listener);
  window.addEventListener("storage",onStorage);
  return ()=>{window.removeEventListener(CHANGE_EVENT,listener);window.removeEventListener("storage",onStorage);};
}
export function usePersonalLibrary():PersonalLibrary{return useSyncExternalStore(subscribePersonalLibrary,getPersonalLibrary,()=>SERVER_SNAPSHOT);}
export function createPersonalTag(name:string):string|null{
  const tag=name.trim().slice(0,24);
  if(!tag)return null;
  const existing=snapshot.tags.find(item=>item.toLocaleLowerCase()===tag.toLocaleLowerCase());
  if(existing)return existing;
  saveLibrary(addPersonalTagToLibrary(snapshot,tag));
  return tag;
}
export function deletePersonalTag(tag:string):void{saveLibrary(removePersonalTagFromLibrary(snapshot,tag));}
export function toggleVideoPersonalTag(video:VideoCard,tag:string):void{saveLibrary(toggleVideoPersonalTagInLibrary(snapshot,video,tag));}
