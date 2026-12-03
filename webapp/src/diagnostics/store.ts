export type DiagnosticLevel="info"|"warn"|"error";
export type DiagnosticEntry={id:number;time:string;level:DiagnosticLevel;area:string;message:string;details?:Record<string,unknown>};
const STORAGE_KEY="dramora.web.diagnostics.v1",MAX_ENTRIES=240;
let entries:DiagnosticEntry[]=loadEntries(),sequence=Date.now(),lastFailedMediaUrl="";
const listeners=new Set<()=>void>();
function loadEntries():DiagnosticEntry[]{try{const raw=sessionStorage.getItem(STORAGE_KEY);const parsed=raw?JSON.parse(raw):[];return Array.isArray(parsed)?parsed.slice(0,MAX_ENTRIES):[];}catch{return [];}}
function publish(){for(const listener of listeners)listener();}
export function sanitizeDiagnosticUrl(value:string):string{try{const url=new URL(value,typeof window!=="undefined"?window.location.href:"http://localhost/");for(const key of [...url.searchParams.keys()])if(/token|auth|sign|sig|key|expires|policy|credential|session|jwt|security/i.test(key))url.searchParams.set(key,"[redacted]");return url.origin+url.pathname+(url.search?"?"+url.searchParams.toString():"");}catch{return value.split("?")[0]||value;}}
export function recordDiagnostic(level:DiagnosticLevel,area:string,message:string,details?:Record<string,unknown>):void{
 const safeDetails=details?Object.fromEntries(Object.entries(details).map(([key,value])=>[key,typeof value==="string"&&(/url|uri|src/i.test(key))?sanitizeDiagnosticUrl(value):value])):undefined;
 entries=[{id:++sequence,time:new Date().toISOString(),level,area,message,details:safeDetails},...entries].slice(0,MAX_ENTRIES);
 try{sessionStorage.setItem(STORAGE_KEY,JSON.stringify(entries));}catch{/* Storage may be unavailable. */}publish();
}
export function rememberFailedMediaUrl(value:string):void{lastFailedMediaUrl=value;}
export function getLastFailedMediaUrl():string{return lastFailedMediaUrl;}
export function getDiagnosticSnapshot():DiagnosticEntry[]{return entries;}
export function subscribeDiagnostics(listener:()=>void):()=>void{listeners.add(listener);return()=>listeners.delete(listener);}
export function clearDiagnostics():void{entries=[];try{sessionStorage.removeItem(STORAGE_KEY);}catch{/* Ignore unavailable storage. */}publish();}
let globalsInstalled=false;
export function installGlobalDiagnostics():()=>void{if(typeof window==="undefined"||globalsInstalled)return()=>undefined;globalsInstalled=true;
 const onError=(event:Event)=>{const target=event.target;if(target instanceof HTMLImageElement){rememberFailedMediaUrl(target.currentSrc||target.src);recordDiagnostic("error","IMAGE","图片资源加载失败",{url:target.currentSrc||target.src,alt:target.alt});return;}if(event instanceof ErrorEvent)recordDiagnostic("error","JS",event.message||"未捕获的脚本错误",{filename:event.filename,line:event.lineno,column:event.colno});};
 const onRejection=(event:PromiseRejectionEvent)=>recordDiagnostic("error","JS","未处理的 Promise 异常",{reason:event.reason instanceof Error?event.reason.message:String(event.reason)});
 window.addEventListener("error",onError,true);window.addEventListener("unhandledrejection",onRejection);
 return()=>{window.removeEventListener("error",onError,true);window.removeEventListener("unhandledrejection",onRejection);globalsInstalled=false;};
}