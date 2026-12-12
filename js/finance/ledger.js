import {assetType} from '../config.js';
import {limitGroups} from './cards.js';
import {loanDebt} from './loans.js';
import {infFactor,recalcDeposits,sellValue} from './real.js';
import {state} from '../store.js';
import {mIdx,todayS} from '../util.js';
import {memo} from './memo.js';

/* ---------- hesaplamalar ---------- */
export const catOf=id=>state.categories.find(c=>c.id===id)||{id:'diger',name:'Diğer',color:'#7D8A87'};
export const incOf=id=>state.incomeCats.find(c=>c.id===id)||{id:'gdiger',name:'Diğer gelir',color:'#7D8A87'};
export const cardOf=id=>state.cards.find(c=>c.id===id);
/* ---------- hesap defteri: nakit ve vadesiz hesap bakiyeleri hareketlerden hesaplanır ----------
   base: kullanıcının son girdiği gerçek bakiye (baseDate/baseTs anı). Sonrasındaki hareketler eklenir/düşülür. */
export const isAcct=a=>a&&(a.type==='nakit'||a.type==='vadesiz');
export const acctList=()=>state.assets.filter(isAcct);
export const acctOf=id=>id?state.assets.find(a=>a.id===id&&isAcct(a)):null;
/* bakiye girildikten sonraki ve tarihi gelmiş hareket mi? (ileri tarihli hareket günü gelince sayılır) */
export const after=(a,date,ts)=>date<=todayS&&(date>a.baseDate||(date===a.baseDate&&(ts||0)>(a.baseTs||0)));
export function acctFlow(a){let v=0;
 for(const t of state.tx){if(t.acct!==a.id)continue;
  if(t.type==='income'&&after(a,t.date,t.ts))v+=+t.amount||0;
  else if((t.type==='payment'||t.type==='loanpay')&&after(a,t.date,t.ts))v-=+t.amount||0;
  else if(t.type==='expense'&&t.source==='cash'){if(after(a,t.date,t.ts))v-=txTotal(t);
   /* eski iade kayıtlarında ts yok: bakiye girildikten sonra yapılmış say */
   if(t.refund&&after(a,t.refund.date,t.refund.ts||Number.MAX_SAFE_INTEGER))v+=txTotal(t)}}
 return v}
export function recalcBalances(){for(const a of state.assets)if(isAcct(a)){if(a.base==null){a.base=+a.value||0;a.baseDate=todayS;a.baseTs=Date.now()}a.value=Math.round((a.base+acctFlow(a))*100)/100}if(typeof recalcDeposits==='function')recalcDeposits()}
export function setBalance(a,v){a.base=+v||0;a.baseDate=todayS;a.baseTs=Date.now();a.value=a.base}
export function srcName(t){const k=cardOf(t.source);if(k)return k.name;const a=acctOf(t.acct);return a?a.name:'Nakit'}
/* taksitli toplam (vade farkı dahil) ya da peşin tutar */
export const txTotal=t=>t.type==='expense'&&+t.total>0?+t.total:+t.amount||0;
/* harcamaların aylara dağılımı (taksitler ayrı aylara); veri değişene kadar hafızada */
export const portions=memo(computePortions);
/* bir ayın gideri (tek tanım: taksit payı ve vade farkı dahil, iade edilenler hariç); ana ekran, Hareketler ve ortalamalar bunu kullanır */
export function monthSpend(m){let total=0,carried=0;for(const p of portions())if(p.m===m){total+=p.amt;if(p.k>0)carried+=p.amt}return{total,carried}}
function computePortions(){const out=[];for(const t of state.tx){if(t.type!=='expense'||t.refund)continue;const n=Math.max(1,+t.inst||1);const b=mIdx(t.date);const per=txTotal(t)/n;for(let k=0;k<n;k++)out.push({t,k,n,amt:per,m:b+k})}return out}
export function assetRet(a){return a.cost>0&&!a.pricePending&&assetType(a.type).group!=='cash'?(a.value-a.cost)/a.cost*100:null}
export function totals(){
 const g={cash:{v:0,c:0},ppf:{v:0,c:0},invest:{v:0,c:0}};
 for(const a of state.assets){const x=g[assetType(a.type).group];x.v+=+a.value||0;if(a.pricePending)continue;if(a.cost>0)x.c+=+a.cost,x.vc=(x.vc||0)+(+a.value||0);
  /* reel maliyet: alım-satım kayıtlı varlıkta her alışın kendi tarihine göre (rcost), yoksa alış tarihine göre */
  const real=a.trades&&a.trades.length&&a.rcost>0?a.rcost:(a.cost>0&&infFactor(a.date)?a.cost*infFactor(a.date):0);if(real){x.rc=(x.rc||0)+real;x.rv=(x.rv||0)+(+a.value||0)}}
 const rret=x=>x.rc>0?(x.rv/x.rc-1)*100:null;
 const ret=x=>x.c>0?((x.vc||0)-x.c)/x.c*100:null;
 const assets=g.cash.v+g.ppf.v+g.invest.v;
 const LG=limitGroups();const lim=LG.reduce((a,g)=>a+g.limit,0);const debt=LG.reduce((a,g)=>a+g.debt,0);const availSum=LG.reduce((a,g)=>a+g.avail,0);
 const loans=typeof loanDebt==='function'?loanDebt():0;const sellLoss=state.assets.reduce((s,a)=>s+(+a.value||0)-sellValue(a),0);
 return{cash:g.cash.v,ppf:g.ppf.v,invest:g.invest.v,ppfRet:ret(g.ppf),invRet:ret(g.invest),ppfReal:rret(g.ppf),invReal:rret(g.invest),assets,lim,debt,loans,allDebt:debt+loans,sellLoss,avail:availSum,net:assets-debt-loans}}
export const instOf=id=>id?state.insts.find(i=>i.id===id)||null:null;
