export type VideoCard={id:number;title:string;cover:string;description:string;tags:string[];score:number;episodeCount:number;totalEpisodes:number;isFinished:boolean;isOriginal:boolean;isHot:boolean;badge:string;hot:number;likeCount:number;collectCount:number;commentCount:number;createdAt:string;updatedAt?:string};
export type HomeBanner={id:number;videoId:number;title:string;image:string;description:string;score:number;episodeLabel:string;tags:string[]};
export type CategoryRail={id:number;name:string;videos:VideoCard[]};
export type HomeData={banners:HomeBanner[];featured:VideoCard[];latest:VideoCard[];categoryRails:CategoryRail[]};
export type Episode={number:number;title:string;duration:number;status:number};
export type VideoDetail=VideoCard&{episodes:Episode[];authorName:string;authorAvatar:string;isCollected:boolean};
export type RankItem=VideoCard&{rank:number;metricLabel:string;metricValue:number};
export type PageResult<T>={items:T[];page:number;pages:number;total:number};
export type VideoCategory={id:number;name:string;route:string;intro:string};
export type PlaybackInfo={videoId:number;episode:number;videoUrl:string;title:string;duration:number};
export type ApiRecord=Record<string,unknown>;
export function asRecord(value:unknown):ApiRecord{return value!==null&&typeof value==="object"&&!Array.isArray(value)?value as ApiRecord:{};}
export function asText(value:unknown,fallback=""):string{if(typeof value==="string")return value.trim();if(typeof value==="number"&&Number.isFinite(value))return String(value);return fallback;}
export function asNumber(value:unknown,fallback=0):number{const n=typeof value==="number"?value:Number(value);return Number.isFinite(n)?n:fallback;}
export function asBoolean(value:unknown):boolean{return value===true||value===1||value==="1";}
export function asStringList(value:unknown):string[]{return Array.isArray(value)?value.map(x=>asText(x)).filter(Boolean):[];}
export function normalizeVideoCard(value:unknown):VideoCard{
 const raw=asRecord(value),counts=asRecord(raw.counts),badge=asText(raw.badge);
 return {id:asNumber(raw.id??raw.video_id),title:asText(raw.title,"未命名作品"),cover:asText(raw.cover??raw.image),description:asText(raw.description??raw.desc),tags:asStringList(raw.tags),score:asNumber(raw.score),episodeCount:asNumber(raw.episode_count),totalEpisodes:asNumber(raw.total_episodes),isFinished:asBoolean(raw.is_finished),isOriginal:asBoolean(raw.is_original)||badge.includes("原创"),isHot:asBoolean(raw.is_hot)||badge.includes("热播"),badge,hot:asNumber(raw.hot??counts.hot),likeCount:asNumber(raw.like_count??counts.like),collectCount:asNumber(raw.collect_count??counts.collect),commentCount:asNumber(raw.comment_count??counts.comment),createdAt:asText(raw.created_at),updatedAt:asText(raw.updated_at??raw.update_time??raw.created_at)};
}
export function normalizeVideoDetail(value:unknown):VideoDetail{
 const raw=asRecord(value),card=normalizeVideoCard(raw),author=asRecord(raw.author),counts=asRecord(raw.counts),interaction=asRecord(raw.interaction);
 const eps=Array.isArray(raw.episodes)?raw.episodes:[];
 return {...card,likeCount:asNumber(counts.like??raw.like_count,card.likeCount),collectCount:asNumber(counts.collect??raw.collect_count,card.collectCount),commentCount:asNumber(counts.comment??raw.comment_count,card.commentCount),hot:asNumber(counts.hot??raw.hot,card.hot),
 episodes:eps.map(item=>{const ep=asRecord(item);return {number:asNumber(ep.ep_num??ep.ep??ep.number),title:asText(ep.title),duration:asNumber(ep.duration),status:asNumber(ep.status)};}).filter(ep=>ep.number>0),
 authorName:asText(author.nickname??author.username),authorAvatar:asText(author.avatar),isCollected:asBoolean(interaction.collected)};
}
export function normalizeRankItem(value:unknown):RankItem{
 const raw=asRecord(value),metrics=asRecord(raw.metrics),card=normalizeVideoCard(raw);
 return {...card,id:asNumber(raw.video_id??raw.id),rank:asNumber(raw.rank),metricLabel:asText(raw.metric_label,"热度"),metricValue:asNumber(raw.metric_value??metrics.play??metrics.hot)};
}
export function normalizeHomeData(value:unknown):HomeData{
 const raw=asRecord(value),banners=Array.isArray(raw.banners)?raw.banners:[],rails=Array.isArray(raw.cate_rec)?raw.cate_rec:[];
 const videos=(list:unknown):VideoCard[]=>Array.isArray(list)?list.map(normalizeVideoCard).filter(v=>v.id>0):[];
 return {banners:banners.map(item=>{const b=asRecord(item);return {id:asNumber(b.id),videoId:asNumber(b.video_id),title:asText(b.title),image:asText(b.image??b.cover),description:asText(b.desc??b.description),score:asNumber(b.score),episodeLabel:asText(b.episode??b.episode_label),tags:asStringList(b.tags)};}).filter(b=>b.videoId>0),
 featured:videos(raw.featured),latest:videos(raw.latest),categoryRails:rails.map(item=>{const r=asRecord(item);return {id:asNumber(r.cate_id??r.id),name:asText(r.name,"精选分类"),videos:videos(r.videos)};}).filter(r=>r.videos.length>0)};
}
export function normalizePage<T>(value:unknown,map:(item:unknown)=>T):PageResult<T>{
 const raw=asRecord(value),pagination=asRecord(raw.pagination);
 const list=Array.isArray(raw.items)?raw.items:Array.isArray(raw.videos)?raw.videos:[];
 const page=asNumber(pagination.page??raw.page,1);
 const size=asNumber(pagination.size??raw.size,list.length||20);
 const total=asNumber(pagination.total??raw.total,list.length);
 const pages=asNumber(pagination.pages,size>0?Math.max(1,Math.ceil(total/size)):1);
 return {items:list.map(map),page,pages,total};
}
export function normalizePlayback(value:unknown,id:number,ep:number):PlaybackInfo{
 const raw=asRecord(value),streams=asRecord(raw.streams);
 return {videoId:asNumber(raw.id,id),episode:asNumber(raw.ep_num??raw.ep,ep),videoUrl:asText(streams.main??streams.preview??raw.video_url),title:asText(raw.title),duration:asNumber(raw.duration)};
}