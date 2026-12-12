import {RULE_DEFAULTS} from '../config.js';
import {cardOf,refundPart,txTotal} from './ledger.js';
import {state} from '../store.js';
import {TODAY,dim,pd,todayS,ymd} from '../util.js';
import {memoBy} from './memo.js';

export const rules=()=>(state&&state.settings.rules)||RULE_DEFAULTS;
export const tier=(list,v)=>list.find(b=>b.upTo==null||v<=b.upTo)||list[list.length-1];
/* faize eklenen vergi çarpanı (KKDF + BSMV) */
export const taxOnInt=()=>1+((+rules().kkdf||0)+(+rules().bsmv||0))/100;
export function cutOf(card,i){const y=Math.floor(i/12),m=i%12;return new Date(y,m,Math.min(card.cutDay,dim(y,m)))}
export function stmtIdx(card,ds){const d=pd(ds);let i=d.getFullYear()*12+d.getMonth();if(d>cutOf(card,i))i++;return i}
export function dueOf(card,i){const c=cutOf(card,i);return new Date(c.getFullYear(),c.getMonth(),c.getDate()+(+card.dueOffset||0))}
/* iade: iade tarihinden sonraki taksitler iptal, o güne kadar yansıyanlar iade dönemine alacak olarak düşer */
export function charges(card,s=state){
 const out=[];for(const t of s.tx){if(t.type!=='expense'||t.source!==card.id)continue;const n=Math.max(1,+t.inst||1);const base=stmtIdx(card,t.date);const per=txTotal(t)/n;
  const part=refundPart(t);const rIdx=t.refund?Math.max(base,stmtIdx(card,t.refund.date)):Infinity;let posted=0,pc=0;
  /* kısmi iade: taksitler sürer, iade tutarı iade dönemine alacak yazılır */
  for(let k=0;k<n;k++){const idx=base+k;if(idx>rIdx&&!part)continue;out.push({t,k,n,amt:per,idx});posted+=per;pc++}
  if(t.refund)out.push({t,refund:true,partial:!!part,k:-1,n,amt:part?-part:-posted,idx:rIdx,cancelled:part?0:n-pc})}return out}
export function payments(card,s=state){return s.tx.filter(t=>t.type==='payment'&&t.source===card.id)}
/* ---------- kredi kartı kuralları (TCMB/BDDK, Aralık 2026) ----------
   asgari ödeme: limit ≤100 bin %20, ≤200 bin %30, üstü %40 · aylık azami faiz dönem borcuna göre · faize KKDF %15 + BSMV %15 eklenir */
/* ---------- ortak limit: aynı bankanın kartları tek bir limiti paylaşabilir ----------
   shareWith: limitini paylaştığı ana kartın id'si (ana kartın kendisi başka kartla paylaşamaz) */
export const limitRoot=c=>{const r=c&&c.shareWith?cardOf(c.shareWith):null;return r&&!r.shareWith?r:c};
export const groupCards=root=>state.cards.filter(c=>limitRoot(c).id===root.id);
export function limitInfo(c){const root=limitRoot(c);const cards=groupCards(root);const limit=+root.limit||0;const debt=cards.reduce((s,x)=>s+cardDebt(x),0);
 return{root,cards,limit,debt,avail:Math.max(0,limit-debt),used:limit?debt/limit:0,shared:cards.length>1}}
export function limitGroups(){const seen=new Set(),out=[];for(const c of state.cards){const r=limitRoot(c);if(seen.has(r.id))continue;seen.add(r.id);out.push(limitInfo(r))}return out}
export const cardMinPct=c=>+c.minPct>0?+c.minPct:tier(rules().minPay,+limitRoot(c).limit||0).pct;
export const cardRates=debt=>{const t=tier(rules().card,debt);return{akdi:t.akdi,gec:t.gec}};
/* ekstreler veri değişene kadar hafızada tutulur (bkz. memo.js); testler ve kayıt sonrası invalidate ile temizlenir */
export {invalidate as invalidateStatements} from './memo.js';
/* ---------- ekstre defteri ----------
   Her ekstre bir öncekinin bakiyesini devralan akan bir bakiyedir:
     B(i) = B(i−1) − dönemde yapılan ödemeler + dönemde yansıyan taksit payları ve iade alacakları + faiz
   Dönem i, kesim(i−1)'den sonraki günden kesim(i) gününe kadardır. Negatif bakiye alacaktır ve sonraki döneme geçer.
   Ekstre i'nin ödemeleri bir sonraki dönemde yapılır: kesimden son ödeme gününe kadar olanlar zamanında,
   son ödemeden sonraki kesime kadar olanlar geç sayılır. Ekstre ödendikten sonra kalan ödeme açık döneme ön ödemedir.
   Faiz son ödeme gününden itibaren, ödenmeyen tutar üzerinden gün gün işler ve sonraki ekstreye yansır:
   asgari tutarın ödenmeyen kısmına gecikme faizi, kalanına akdi faiz (5464 sayılı Kanun md. 26); üstüne KKDF ve BSMV eklenir.
   card.since (takip başlangıcı) varsa ondan önceki dönemler ve ödemeler hesaba girmez; o tarihteki son kesilmiş ekstrenin
   ödenmemiş tutarı card.openBal ile başlar. Böylece uygulamaya geç başlayan kullanıcı geçmiş taksitler için sahte faiz görmez. */
const DAY=864e5;
const days=(a,b)=>Math.max(0,Math.round((b-a)/DAY));
const sum=(list,f)=>list.reduce((t,x)=>t+f(x),0);
export const trackStart=card=>card&&/^\d{4}-\d{2}-\d{2}$/.test(card.since||'')?card.since:null;
const cachedStatements=memoBy(card=>computeStatements(card,state));
export function buildStatements(card,s=state){return s===state?cachedStatements(card):computeStatements(card,s)}
/* gecikmiş ekstrenin faizi: son ödeme gününden bitişe kadar, geç ödemelerle azalan bakiye üzerinden */
function lateInterest(bill,latePays,end){
 let unpaid=bill.owed-bill.paidOnTime;if(unpaid<=0.5||!(bill.due<end))return{akdi:0,gec:0,rate:null};
 let minShort=Math.max(0,bill.minPay-bill.paidOnTime);const rt=cardRates(bill.owed);let t0=bill.due,akdi=0,gec=0;
 const accrue=(to)=>{const n=days(t0,to);if(!n||unpaid<=0)return;const g=Math.min(unpaid,minShort);gec+=g*rt.gec/100*n/30;akdi+=(unpaid-g)*rt.akdi/100*n/30;t0=to};
 for(const p of latePays){const d=pd(p.date);if(d>end)break;accrue(d);unpaid-=p.amount;minShort=Math.max(0,minShort-p.amount);if(unpaid<=0.5)break}
 if(unpaid>0.5)accrue(end);
 return{akdi,gec,rate:rt}}
function computeStatements(card,s){
 const open=stmtIdx(card,todayS),since=trackStart(card),startIdx=since?stmtIdx(card,since):null;
 let ch=charges(card,s),pays=payments(card,s);
 if(since){ch=ch.filter(c=>c.idx>=startIdx);pays=pays.filter(p=>p.date>=since)}
 /* dönemlere göre grupla: her ay için tüm listeyi taramak yerine */
 const chBy=new Map(),payBy=new Map();
 for(const c of ch){if(!chBy.has(c.idx))chBy.set(c.idx,[]);chBy.get(c.idx).push(c)}
 for(const p of pays){const k=stmtIdx(card,p.date);if(!payBy.has(k))payBy.set(k,[]);payBy.get(k).push(p)}
 for(const l of payBy.values())l.sort((a,b)=>a.date<b.date?-1:a.date>b.date?1:0);
 let minI=since?startIdx-1:open-1,maxI=open+1;
 for(const c of ch){minI=Math.min(minI,c.idx);maxI=Math.max(maxI,c.idx)}
 for(const k of payBy.keys())minI=Math.min(minI,k-1);
 const dOf=c=>c.refund?c.t.refund.date:c.t.date;const mp=cardMinPct(card);const map={};let prev=null,intSum=0;
 for(let i=minI;i<=maxI;i++){
  const cut=cutOf(card,i),due=dueOf(card,i),start=new Date(cutOf(card,i-1));start.setDate(start.getDate()+1);
  const items=(chBy.get(i)||[]).sort((a,b)=>dOf(a)<dOf(b)?1:-1);
  const purchases=sum(items.filter(c=>c.amt>0),c=>c.amt),credits=sum(items.filter(c=>c.amt<0),c=>c.amt);
  const ps=payBy.get(i)||[],paidSum=sum(ps,p=>p.amount);
  let interest=0,intAkdi=0,intGec=0,rate=null;
  /* önceki ekstrenin bu dönemdeki ödemelerle durumu */
  if(prev&&prev.i<open){const dueS=ymd(prev.due);const onTime=ps.filter(p=>p.date<=dueS),late=ps.filter(p=>p.date>dueS);
   prev.paidOnTime=sum(onTime,p=>p.amount);prev.paidLate=Math.min(Math.max(0,prev.owed-prev.paidOnTime),sum(late,p=>p.amount));
   prev.left=Math.max(0,prev.owed-prev.paidOnTime-prev.paidLate);
   const end=i===open?TODAY:cut;const li=lateInterest(prev,late,end);intAkdi=li.akdi;intGec=li.gec;rate=li.rate;
   interest=(intAkdi+intGec)*taxOnInt();
   prev.rolled=prev.due<TODAY&&prev.owed-prev.paidOnTime>0.5;prev.late=prev.due<TODAY&&prev.paidOnTime<prev.minPay-0.5;
   prev.status=billStatus(prev)}
  const opening=!!since&&i===startIdx-1;
  const prevBal=prev?prev.total:0;
  const total=opening?(+card.openBal||0):prevBal-paidSum+purchases+credits+interest;
  intSum+=interest;
  map[i]={i,items,purchases,credits,newSum:purchases+credits,prevBal:opening?0:prevBal,payments:ps,paidSum:opening?0:paidSum,
   interest,intAkdi:intAkdi*taxOnInt(),intGec:intGec*taxOnInt(),rate,total,owed:Math.max(0,total),minPay:Math.max(0,total)*mp/100,minPct:mp,
   paidOnTime:0,paidLate:0,left:Math.max(0,total),rolled:false,late:false,opening,cut,due,start,open,
   status:i===open?{t:'Dönem açık',c:'acc'}:i>open?{t:'Gelecek dönem',c:''}:null};
  prev=map[i]}
 const cur=map[open];const future=sum(Object.values(map).filter(st=>st.i>open),st=>st.newSum);
 /* kartın toplam borcu: açık dönemin şimdiye kadarki bakiyesi (ödenmemiş ekstreler ve faiz dahil) + gelecek taksit payları */
 const debt=Math.max(0,(cur?cur.total:0)+future);
 return{map,interest:intSum,open,debt,since,startIdx}}
function billStatus(b){
 if(b.total<-0.5)return{t:'Alacaklı',c:'good'};
 if(b.owed<=0.5)return{t:'Borç yok',c:'good'};
 if(b.paidOnTime>=b.owed-0.5)return{t:'Ödendi',c:'good'};
 if(b.due>=TODAY)return{t:'Ödeme bekliyor',c:'warn'};
 if(b.paidOnTime+b.paidLate>=b.owed-0.5)return{t:'Geç ödendi',c:'warn'};
 if(b.paidOnTime>=b.minPay-0.5)return{t:'Asgari ödendi, kalanı devretti',c:'warn'};
 return{t:'Gecikti',c:'bad'}}
export function statement(card,i,s=state){const b=buildStatements(card,s);if(b.map[i])return b.map[i];
 const cut=cutOf(card,i),due=dueOf(card,i),start=new Date(cutOf(card,i-1));start.setDate(start.getDate()+1);const pre=b.since&&i<b.startIdx-1;
 return{i,items:[],purchases:0,credits:0,newSum:0,prevBal:0,payments:[],paidSum:0,interest:0,intAkdi:0,intGec:0,rate:null,total:0,owed:0,minPay:0,minPct:cardMinPct(card),
  paidOnTime:0,paidLate:0,left:0,rolled:false,late:false,opening:false,pre,cut,due,start,open:b.open,
  status:i>=b.open?{t:i===b.open?'Dönem açık':'Gelecek dönem',c:i===b.open?'acc':''}:pre?{t:'Takip öncesi',c:''}:{t:'Borç yok',c:'good'}}}
/* sıradaki ödeme: ödenmemiş son ekstre varsa o, yoksa açık dönemin tahmini (yapılan ödemeler düşülmüş) */
export function nextPayment(card){const b=buildStatements(card);const last=b.map[b.open-1],cur=b.map[b.open];
 if(last&&last.left>0.5){const paid=last.paidOnTime+last.paidLate;
  return{i:last.i,due:last.due,amount:last.left,min:Math.max(0,last.minPay-paid),late:last.due<TODAY,estimate:false}}
 const amt=Math.max(0,cur?cur.total:0);return{i:b.open,due:dueOf(card,b.open),amount:amt,min:amt*cardMinPct(card)/100,late:false,estimate:true}}
/* ödeme hangi ekstreye sayılır: tarih ve kart verilince açıklama döner (ödeme formunda gösterilir) */
export function paymentTarget(card,date){const b=buildStatements(card);const k=stmtIdx(card,date)-1;const bill=b.map[k];
 if(bill&&k<b.open&&bill.left>0.5)return{bill,onTime:date<=ymd(bill.due),rest:bill.left};
 return{bill:null,period:k+1}}
export const cardDebt=card=>buildStatements(card).debt;
/* sadece asgari ödenirse borç kaç ayda biter, ne kadar faiz ödenir (yeni harcama yapılmadığı varsayımıyla) */
export function minPaySim(card,bal){const mp=cardMinPct(card)/100;let b=bal,months=0,int=0;
 while(b>1&&months<600){const r=cardRates(b).akdi/100*taxOnInt();const i=b*r;int+=i;b+=i;const pay=Math.min(b,Math.max(b*mp,Math.min(b,50)));b-=pay;months++}
 return{months,int,never:months>=600}}
