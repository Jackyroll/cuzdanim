import {AUTO_KINDS,GOLD_NAMES,GOLD_PURE_GRAMS,PX_EVERY,TROY_OZ,assetKey} from './config.js';
import {checkAlerts} from './finance/positions.js';
import {save,state,ui} from './store.js';
import {TODAY,ymd} from './util.js';

/* fiyat alınacak semboller: takip listesi, açık pozisyonlar ve otomatik fiyatlı varlıklar */
export function pxKeys(){const set=new Set();for(const w of state.watch)set.add(w.kind+':'+w.sym);for(const p of state.positions)if(p.status==='open')set.add(p.kind+':'+p.sym);for(const a of state.assets){const k=assetKey(a);if(k)set.add(k)}return[...set].filter(k=>AUTO_KINDS.has(k.slice(0,k.indexOf(':'))))}
export let pxErr=null,pxBusy=false,pxTimer=null;
export async function getJSON(url){const ctl=new AbortController();const t=setTimeout(()=>ctl.abort(),10e3);
 try{const r=await fetch(url,{cache:'no-store',signal:ctl.signal,referrerPolicy:'no-referrer'});if(!r.ok)throw new Error('HTTP '+r.status);return await r.json()}finally{clearTimeout(t)}}
export const binance=sym=>getJSON('https://api.binance.com/api/v3/ticker/24hr?symbol='+sym).then(j=>({price:+j.lastPrice,chg:+j.priceChangePercent}));
export async function fiatQuotes(codes){if(!codes.length)return{};const from=new Date(TODAY);from.setDate(from.getDate()-7);
 const j=await getJSON(`https://api.frankfurter.dev/v1/${ymd(from)}..?base=TRY&symbols=${codes.join(',')}`);
 const days=Object.keys(j.rates||{}).sort();const last=j.rates[days[days.length-1]]||{},prev=j.rates[days[days.length-2]]||{};const out={};
 for(const c of codes)if(last[c]>0)out[c]={price:1/last[c],chg:prev[c]>0?(prev[c]/last[c]-1)*100:null,date:days[days.length-1]};return out}
export async function fetchQuotes(keys){const by=k=>keys.filter(x=>x.startsWith(k+':')).map(x=>x.slice(k.length+1));
 const fx=by('doviz'),cr=by('kripto'),au=by('altin');const out={};const fails=[];
 const usdt=(cr.length||au.length)?await binance('USDTTRY'):null;
 /* döviz kaynağı hata verirse tüm döviz kodları "alınamadı" sayılır; sessizce eski kur gösterilmez */
 const jobs=[fiatQuotes(fx).then(r=>{for(const c of fx)if(r[c])out['doviz:'+c]={...r[c],native:r[c].price,cur:'TRY',name:c+'/TRY',src:'ECB'};else fails.push(c)},()=>fails.push(...fx))];
 if(cr.includes('USDT')&&usdt)out['kripto:USDT']={price:usdt.price,chg:usdt.chg,native:1,cur:'USD',name:'USDT',src:'Binance'};
 for(const c of cr.filter(x=>x!=='USDT'))jobs.push(binance(c+'USDT').then(q=>{out['kripto:'+c]={price:q.price*usdt.price,chg:q.chg,native:q.price,cur:'USD',name:c,src:'Binance'}},()=>fails.push(c)));
 if(au.length)jobs.push(binance('PAXGUSDT').then(q=>{const gram=q.price*usdt.price/TROY_OZ;
  for(const c of au){const g=GOLD_PURE_GRAMS[c];if(g)out['altin:'+c]={price:gram*g,native:gram*g,cur:'TRY',chg:q.chg,name:GOLD_NAMES[c]||c,src:'Binance PAXG'};else fails.push(c)}},()=>fails.push(...au)));
 await Promise.allSettled(jobs);return{out,fails}}
export async function refreshPrices(){if(!state.px.on||pxBusy)return;const keys=pxKeys();if(!keys.length){pxErr=null;return}
 pxBusy=true;rerenderPx();
 try{const{out,fails}=await fetchQuotes(keys);const at=Date.now();
  if(!Object.keys(out).length)throw new Error(fails.length?'Fiyat bulunamadı: '+fails.join(', '):'Fiyat alınamadı');
  for(const[k,q]of Object.entries(out))state.quotes[k]={...q,at};
  for(const w of state.watch){const q=state.quotes[w.kind+':'+w.sym];if(q&&q.price!=null&&!w.addedPrice)w.addedPrice=q.price}
  for(const a of state.assets){const k=assetKey(a);const q=k&&out[k];if(q&&a.qty>0){a.price=q.price;a.value=Math.round(a.qty*q.price*100)/100;delete a.pricePending}}
  pxErr=fails.length?{partial:fails}:null;state.px.at=at;checkAlerts();save()}
 catch(e){pxErr={msg:navigator.onLine===false?'İnternet bağlantısı yok':e.name==='AbortError'?'Fiyat sunucusu yanıt vermedi':e.message||'Fiyatlar alınamadı'}}
 finally{pxBusy=false;rerenderPx()}}
/* sayfa görünürken dakikada bir yenile, arka planda dur */
export function schedulePrices(){clearInterval(pxTimer);pxTimer=null;if(!state||!state.px.on||document.hidden)return;refreshPrices();pxTimer=setInterval(refreshPrices,PX_EVERY)}
export const pxChanged=()=>{if(state.px.on)refreshPrices()};
/* formül sürümü: formüller değişince tablo yeniden yazılsın (f2: altın alış fiyatından) */
/* fiyatlar değişince ekranı yenileyen fonksiyon app.js'te bağlanır (prices → app bağımlılığı olmasın) */
let onChange=()=>{};
export const onPricesChange=fn=>{onChange=fn};
export const rerenderPx=()=>{if(state&&(ui.view==='watch'||ui.view==='home'))onChange()};
export const set_pxErr=v=>(pxErr=v);
