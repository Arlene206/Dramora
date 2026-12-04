import {useEffect,useMemo,useState,type FormEvent} from "react";
import DebugPanel from "./DebugPanel";
import {installGlobalDiagnostics,recordDiagnostic} from "../diagnostics/store";
import {NavLink,Outlet,useLocation,useNavigate} from "react-router-dom";
import {useQueryClient} from "@tanstack/react-query";
import {Clapperboard,Compass,Flame,Home,Search,Settings2,Tags,X} from "lucide-react";
import {getApiBaseUrl,setApiBaseUrl} from "../api/client";
const nav=[{to:"/",label:"首页",icon:Home,end:true},{to:"/discover",label:"发现短剧",icon:Compass},{to:"/ranking",label:"热度榜单",icon:Flame},{to:"/search",label:"搜索作品",icon:Search}];
function titleFor(path:string):string{if(path.startsWith("/video/"))return "作品详情";if(path.startsWith("/watch/"))return "正在播放";if(path.startsWith("/discover"))return "发现短剧";if(path.startsWith("/ranking"))return "人气榜单";if(path.startsWith("/search"))return "搜索";if(path.startsWith("/my-tags"))return "我的标签片单";return "为今晚，挑一部好剧";}
export default function AppShell(){
 const location=useLocation(),navigate=useNavigate(),queryClient=useQueryClient();
 const [searchText,setSearchText]=useState(""),[settingsOpen,setSettingsOpen]=useState(false),[draft,setDraft]=useState(getApiBaseUrl()),[error,setError]=useState("");
 const title=useMemo(()=>titleFor(location.pathname),[location.pathname]);
 useEffect(()=>{const cleanup=installGlobalDiagnostics();recordDiagnostic("info","APP","Dramora Web 已启动",{path:location.pathname,proxyMode:import.meta.env.VITE_HG_WEB_PROXY_ENABLED==="true",apiBase:getApiBaseUrl()});return cleanup;},[]);
 const openSettings=()=>{setDraft(getApiBaseUrl());setSettingsOpen(true);};
 function submitSearch(e:FormEvent){e.preventDefault();if(searchText.trim())navigate("/search?q="+encodeURIComponent(searchText.trim()));}
 function saveSource(e:FormEvent){e.preventDefault();try{setApiBaseUrl(draft);setError("");queryClient.clear();setSettingsOpen(false);}catch(err){setError(err instanceof Error?err.message:"数据源地址无效");}}
 return <div className="site-shell">
  <aside className="sidebar"><NavLink to="/" className="brand-lockup" aria-label="果幕首页"><span className="brand-mark"><Clapperboard size={22}/></span><span className="brand-copy"><strong>果幕</strong><small>DRAMORA</small></span></NavLink>
   <div className="nav-caption">发现内容</div><nav className="side-nav" aria-label="主导航">{nav.map(({to,label,icon:Icon,end})=><NavLink key={to} to={to} end={end} className={({isActive})=>"nav-link"+(isActive?" active":"")}><Icon size={19}/><span>{label}</span>{to==="/ranking"&&<span className="nav-hot-dot"/>}</NavLink>)}</nav>
   <div className="sidebar-divider"/><div className="nav-caption">你的片单</div><button className="nav-link nav-button" type="button" onClick={()=>navigate("/my-tags")}><Tags size={19}/><span>我的标签片单</span></button>
   <div className="sidebar-bottom"><div className="source-status"><span className="status-dot"/>内容源已配置</div><div className="sidebar-footnote">果幕 · 为大屏而看</div><button className="settings-link" type="button" onClick={openSettings}><Settings2 size={17}/>数据源设置</button></div>
  </aside>
  <div className="main-column"><header className="topbar"><div className="topbar-context"><span className="eyebrow">DRAMORA / WEB</span><strong>{title}</strong></div>
   <nav className="mobile-nav" aria-label="主导航">{nav.map(({to,label,end})=><NavLink key={to} to={to} end={end}>{label}</NavLink>)}<NavLink to="/my-tags">我的标签</NavLink></nav>
   <form className="global-search" onSubmit={submitSearch} role="search"><Search size={18}/><input value={searchText} onChange={e=>setSearchText(e.target.value)} placeholder="搜索剧名、题材或关键词" aria-label="搜索短剧"/><kbd>↵</kbd></form>
   <button className="icon-button source-button" type="button" onClick={openSettings} aria-label="数据源设置"><Settings2 size={19}/></button>
  </header><main className="page-content"><Outlet/></main><footer className="site-footer"><span>DRAMORA</span><span>内容由当前选择的黄果数据源提供</span></footer></div>
  {settingsOpen&&<div className="modal-backdrop" role="presentation" onMouseDown={e=>{if(e.target===e.currentTarget)setSettingsOpen(false);}}><section className="settings-modal" role="dialog" aria-modal="true" aria-labelledby="settings-title">
   <div className="modal-heading"><div><span className="eyebrow">CONNECTION</span><h2 id="settings-title">数据源设置</h2></div><button className="icon-button" type="button" onClick={()=>setSettingsOpen(false)} aria-label="关闭"><X size={18}/></button></div>
   <p>填写可用的黄果 API 根地址。修改后页面会清空旧数据并重新加载。</p><form onSubmit={saveSource}><label htmlFor="api-source">API 根地址</label><input id="api-source" className="source-input" value={draft} onChange={e=>setDraft(e.target.value)} placeholder="https://example.com"/>
    {error&&<div className="form-error">{error}</div>}<div className="modal-actions"><button className="button button-quiet" type="button" onClick={()=>setDraft("https://huangguoai.com")}>恢复默认</button><button className="button button-primary" type="submit">保存并刷新</button></div></form>
   <div className="modal-note">当前页面通过 {import.meta.env.VITE_HG_WEB_PROXY_ENABLED==="true"?"N1 同源网关":"浏览器直连"} 访问内容源。</div>
  </section></div>}
  <DebugPanel/>
 </div>;
}