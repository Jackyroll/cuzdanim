import {HORIZON,RATE_DEFAULTS,SPREAD_DEF,assetKey,assetType,normSym} from '../config.js';
import {isAcct,portions} from './ledger.js';
import {Notifier} from '../notify.js';
import {save,state,ui} from '../store.js';
import {NF,TODAY,mIdx,pd} from '../util.js';

/* ---------- öneriler ve Kuruş ---------- */
/* net: bankada eline geçen yıllık mevduat faizi (brüt faiz − stopaj) */
export const rateOf=c=>{const r=state.settings.rates&&state.settings.rates[c];if(!r)return null;const d=RATE_DEFAULTS[c];const dep=+r.dep||0,tax=+r.tax||0;
 const inf=+r.inf||0,exp=r.exp==null?inf:+r.exp||0;
 /* fwd: ileriye dönük hesaplarda kullanılan enflasyon (varsayılan: beklenen; istenirse son 12 ay) */
 return{code:c,name:d?d.name:c,rate:+r.rate||0,dep,tax,net:dep*(1-tax/100),inf,exp,fwd:ui.infMode==='past'?inf:exp}};
/* alış tarihinden bugüne TL enflasyonuyla (yaklaşık) reel getiri */
export const infFactor=date=>{const R=rateOf('TRY');if(!R||!date)return null;const days=(TODAY-pd(date))/864e5;return days>0?Math.pow(1+R.inf/100,days/365):1};
export function assetReal(a){if(!(a.cost>0)||a.pricePending||assetType(a.type).group==='cash')return null;if(a.trades&&a.trades.length&&a.rcost>0)return((+a.value||0)/a.rcost-1)*100;const f=infFactor(a.date);return f?((+a.value||0)/(a.cost*f)-1)*100:null}
export const curName=c=>c==='TRY'?'TL':c;
/* nakitte bekleyen paranın 1 yılda kaybettiği alım gücü */
export const yearLoss=R=>(1-1/(1+R.fwd/100))*100;
export function cashByCur(){const out={};const add=(c,tl,nat)=>{const o=out[c]=out[c]||{tl:0,native:0};o.tl+=tl;o.native+=nat};
 for(const a of state.assets){const v=+a.value||0;if(a.type==='nakit'||a.type==='vadesiz')add('TRY',v,v);else if(a.type==='doviz')add(normSym('doviz',a.code)||'USD',v,+a.qty||0)}
 return out}
export function heldCurrencies(){const s=new Set(Object.keys(cashByCur()));if(state.assets.some(a=>['mevduat','ppf'].includes(a.type)))s.add('TRY');return[...s].sort((a,b)=>a==='TRY'?-1:b==='TRY'?1:a<b?-1:1)}
export function avgSpend(){const P=portions();const cur=mIdx(TODAY);let s=0,n=0;for(let k=1;k<=3;k++){const v=P.filter(p=>p.m===cur-k).reduce((a,p)=>a+p.amt,0);if(v>0){s+=v;n++}}
 return n?s/n:P.filter(p=>p.m===cur).reduce((a,p)=>a+p.amt,0)}
/* cash: nakitte bekleyen paranın bugünkü alım gücü; nom: faizde hesapta görünen tutar; earn: o tutarın bugünkü alım gücü */
/* faizli senaryo: bankada alınabilen net mevduat faizi (stopaj düşülmüş) */
export const project=(E,R)=>HORIZON.map(m=>{const nom=E*Math.pow(1+R.net/100,m/12);return{m,cash:E/Math.pow(1+R.fwd/100,m/12),nom,earn:nom/Math.pow(1+R.fwd/100,m/12)}});
export const realRate=R=>((1+R.net/100)/(1+R.fwd/100)-1)*100;
/* acil durum fonu: birkaç gün içinde ulaşılabilen TL varlıklar (nakit, vadesiz, para piyasası fonu, vadeli mevduat) / aylık harcama */
export function emergencyFund(){const spend=avgSpend();const liquid=state.assets.filter(a=>['nakit','vadesiz','ppf','mevduat'].includes(a.type)).reduce((s,a)=>s+(+a.value||0),0);
 return{liquid,spend,months:spend>0?liquid/spend:null}}
export const spreadOf=a=>{const s=state.settings.spreads||{};const v=s[a.type];return v==null?(SPREAD_DEF[a.type]||0):+v||0};
export const sellValue=a=>(+a.value||0)*(1-spreadOf(a)/100);
/* ---------- vadeli mevduat faizi ve eskiyen değerler ---------- */
export function depositValue(a){if(a.type!=='mevduat'||!(+a.drate>0)||!a.date||!(+a.cost>0))return null;const R=rateOf('TRY');const net=+a.drate*(1-(R?R.tax:17.5)/100);
 const end=a.mat&&pd(a.mat)<TODAY?pd(a.mat):TODAY;const days=Math.max(0,(end-pd(a.date))/864e5);return Math.round(a.cost*(1+net/100*days/365)*100)/100}
export function recalcDeposits(){for(const a of state.assets){const v=depositValue(a);if(v!=null)a.value=v}}
export function checkMaturities(){let ch=false;for(const a of state.assets){if(a.type==='mevduat'&&a.mat&&pd(a.mat)<=TODAY&&!a.matNotified){a.matNotified=true;ch=true;
 Notifier.send({type:'tp',title:`${a.name||'Vadeli mevduat'} vadesi doldu`,body:`Vade sonu değeri yaklaşık ${NF.format(+a.value||0)}. Yeni bir vadeye bağlamayı ya da çekmeyi unutma.`})}}if(ch)save()}
export const staleDays=a=>{if(isAcct(a)||depositValue(a)!=null)return null;const k=assetKey(a);if(k&&state.quotes[k]&&state.quotes[k].price!=null)return null;return a.upd?Math.floor((Date.now()-a.upd)/864e5):null};
/* ---------- alım/satım kayıtları: ortalama maliyet, gerçekleşen kâr, enflasyona göre maliyet ---------- */
export function applyTrades(a){const tr=(a.trades||[]).slice().sort((x,y)=>x.date<y.date?-1:x.date>y.date?1:0);if(!tr.length)return;
 let q=0,cost=0,rcost=0,real=0;
 for(const t of tr){if(t.side==='buy'){const c=t.qty*t.price+(+t.fee||0);q+=t.qty;cost+=c;rcost+=c*(infFactor(t.date)||1)}
  else if(t.side==='sell'&&q>0){const sq=Math.min(t.qty,q);const avg=cost/q,ravg=rcost/q;real+=sq*t.price-(+t.fee||0)-avg*sq;cost-=avg*sq;rcost-=ravg*sq;q-=sq}
  else if(t.side==='div')real+=+t.amount||0}
 a.qty=Math.round(q*1e8)/1e8;a.cost=Math.round(cost*100)/100;a.rcost=rcost;a.realized=Math.round(real*100)/100;a.date=tr[0].date}
