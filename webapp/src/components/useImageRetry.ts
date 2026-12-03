import {useCallback,useEffect,useRef,useState} from "react";
import {retryMediaUrl} from "../api/client";
import {recordDiagnostic,rememberFailedMediaUrl,sanitizeDiagnosticUrl} from "../diagnostics/store";
const EMPTY_METADATA:Record<string,unknown>={};
export function useImageRetry(source:string,label:string,metadata:Record<string,unknown>=EMPTY_METADATA){
 const [attempt,setAttempt]=useState(0),[failed,setFailed]=useState(false);
 const timer=useRef<number|undefined>(undefined);
 useEffect(()=>{
  setAttempt(0);setFailed(false);
  return ()=>{if(timer.current!==undefined)window.clearTimeout(timer.current);};
 },[source]);
 const onError=useCallback(()=>{
  const failedUrl=retryMediaUrl(source,attempt);
  if(attempt<2){
   recordDiagnostic("warn","IMAGE",label+"加载失败，准备重试",{...metadata,attempt:attempt+1,url:sanitizeDiagnosticUrl(failedUrl)});
   if(timer.current!==undefined)window.clearTimeout(timer.current);
   timer.current=window.setTimeout(()=>setAttempt(value=>value+1),450*(attempt+1));
   return;
  }
  setFailed(true);rememberFailedMediaUrl(source);
  recordDiagnostic("error","IMAGE",label+"加载失败",{...metadata,attempt,url:sanitizeDiagnosticUrl(failedUrl)});
 },[source,attempt,label,metadata]);
 return {src:retryMediaUrl(source,attempt),failed,onError};
}
