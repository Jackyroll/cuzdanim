import {taxOnInt} from './cards.js';
import {acctOf,catOf,portions} from './ledger.js';
import {Notifier} from '../notify.js';
import {save,state} from '../store.js';
import {NF,TODAY,dim,mIdx,pd,todayS,uid,ymd} from '../util.js';

/* ---------- borçlar: kredi (eşit taksitli), KMH, kişiye borç ---------- */
export function loanCalc(l){
 if(l.kind!=='kredi')return{remain:+l.balance||0,pay:l.kind==='kmh'?(+l.balance||0)*(+l.rate||0)/100*taxOnInt():0,next:l.kind==='kisi'&&l.due?pd(l.due):null,dates:[]};
 const P=+l.principal||0,n=Math.max(1,Math.round(+l.term||1)),payIn=+l.payment>0?+l.payment:0;
 /* faiz girilmemiş ama taksit girilmişse aylık oran taksitten çözülür (vergiler dahil efektif oran) */
 let r=(+l.rate||0)/100*(l.taxIncl?1:taxOnInt());const solved=!(r>0)&&payIn>0;if(solved)r=solveRate(P,n,payIn);
 const pay=payIn>0?payIn:(r>0?P*r/(1-Math.pow(1+r,-n)):P/n);
 const s=pd(l.start||todayS);const dates=[];for(let k=0;k<n;k++)dates.push(new Date(s.getFullYear(),s.getMonth()+k,Math.min(s.getDate(),dim(s.getFullYear(),s.getMonth()+k))));
 const paid=dates.filter(d=>d<=TODAY).length;const bal=r>0?P*Math.pow(1+r,paid)-pay*(Math.pow(1+r,paid)-1)/r:P-pay*paid;
 return{remain:Math.max(0,bal),pay,next:dates[paid]||null,left:n-paid,paid,n,dates,totalInt:pay*n-P,rate:r,solved}}
/* eşit taksitli kredide anapara, vade ve taksitten aylık oran (ikiye bölme yöntemi) */
export function solveRate(P,n,pay){if(!(P>0&&n>0&&pay>0)||pay*n<=P+1e-9)return 0;let lo=0,hi=1;
 for(let k=0;k<200;k++){const r=(lo+hi)/2;if(P*r/(1-Math.pow(1+r,-n))>pay)hi=r;else lo=r}return(lo+hi)/2}
export const loanDebt=()=>state.loans.reduce((s,l)=>s+loanCalc(l).remain,0);
export function postLoans(){let n=0;for(const l of state.loans){if(l.kind!=='kredi'||!l.auto||!acctOf(l.acct))continue;const c=loanCalc(l);
 for(const d of c.dates){const ds=ymd(d);if(d>TODAY||ds<=(l.last||''))continue;state.tx.push({id:uid(),ts:Date.now(),type:'loanpay',amount:Math.round(c.pay*100)/100,desc:l.name,acct:l.acct,loanId:l.id,date:ds});l.last=ds;n++}}
 if(n)save();return n}
/* ---------- bütçe ve birikim hedefleri ---------- */
export function monthSpendByCat(m){const r={};for(const p of portions())if(p.m===m)r[p.t.catId]=(r[p.t.catId]||0)+p.amt;return r}
export function checkBudgets(){const m=mIdx(TODAY);const sp=monthSpendByCat(m);const B=state.budgets||{};let ch=false;
 for(const[cat,lim]of Object.entries(B)){if(!(lim>0))continue;const s=sp[cat]||0;if(s>=lim)state.budgetAlerts[m+':'+cat+':80']=state.budgetAlerts[m+':'+cat+':80']||2;
  for(const lv of[100,80]){const key=m+':'+cat+':'+lv;if(s>=lim*lv/100&&!state.budgetAlerts[key]){state.budgetAlerts[key]=1;ch=true;
  Notifier.send({type:lv===100?'sl':'budget',title:`${catOf(cat).name} bütçesi ${lv===100?'aşıldı':'%80’e ulaştı'}`,body:`Bu ay ${NF.format(s)} / ${NF.format(lim)} harcandı.`})}}}
 if(ch)save()}
export function goalCalc(g){const a=g.assetId?state.assets.find(x=>x.id===g.assetId):null;const cur=a?(+a.value||0):(+g.saved||0);
 let months=null;if(g.date){const d=pd(g.date);months=Math.max(0,(d.getFullYear()-TODAY.getFullYear())*12+d.getMonth()-TODAY.getMonth())}
 const left=Math.max(0,(+g.target||0)-cur);return{cur,left,months,per:months?left/months:null,pct:g.target>0?Math.min(100,cur/g.target*100):0,asset:a}}
