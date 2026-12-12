import {FLOW_DAYS,KNOWN_SUBS,WEEKDAYS} from '../config.js';
import {buildStatements,dueOf,nextPayment,stmtIdx} from './cards.js';
import {acctList,acctOf,cardOf,catOf,incOf,txTotal} from './ledger.js';
import {loanCalc} from './loans.js';
import {Notifier} from '../notify.js';
import {save,state} from '../store.js';
import {NF,TODAY,dim,fmDate,mIdx,norm,pd,todayS,uid,ymd} from '../util.js';
import {memo} from './memo.js';

export const subKey=t=>norm(t.desc);
export const knownSub=k=>{const s=' '+k+' ';return KNOWN_SUBS.some(w=>s.includes(' '+w+' '))};
export const subFor=t=>{if(!t||t.type!=='expense')return null;const k=subKey(t);return k?state.subs.find(s=>s.key===k)||null:null};
export const dayTxt=d=>{const n=Math.round((d-TODAY)/864e5);return n===0?'bugün':n===1?'yarın':n<0?`${-n} gün önce`:`${n} gün sonra`};
export function makeSub(t,auto){return{id:uid(),key:subKey(t),name:t.desc||catOf(t.catId).name,amount:Math.round(txTotal(t)*100)/100,cycle:'monthly',day:pd(t.date).getDate(),source:t.source||'cash',status:'active',auto:!!auto,lastDate:t.date}}
export function subTx(){return state.tx.filter(t=>t.type==='expense'&&!t.refund&&(+t.inst||1)===1).sort((a,b)=>a.date<b.date?1:-1)}
/* abonelerin son ödeme tarihi ve (otomatikse) tutarı en son harcamadan güncellenir. Tek geçiş: her açıklamanın en yeni harcaması bir kez bulunur.
   Netflix, Spotify gibi bilinen servisler artık kendiliğinden eklenmez; "Abonelik olabilir" listesinde tek dokunuşla eklenir. */
export function syncSubs(){if(!state.subs.length)return;const latest=new Map();
 for(const t of subTx()){const k=subKey(t);if(k&&!latest.has(k))latest.set(k,t)}
 for(const s of state.subs){const last=latest.get(s.key);if(last&&(!s.lastDate||last.date>=s.lastDate)){s.lastDate=last.date;if(s.auto)s.amount=Math.round(txTotal(last)*100)/100}}}
/* bilinmeyen ama ayda ya da yılda bir benzer tutarla tekrar eden harcamalar */
export const subCandidates=memo(findSubCandidates);
function findSubCandidates(){const from=new Date(TODAY);from.setDate(from.getDate()-400);const g={};
 for(const t of subTx()){if(pd(t.date)<from)continue;const k=subKey(t);if(!k||state.settings.subIgnored.includes(k)||state.subs.some(s=>s.key===k))continue;(g[k]=g[k]||[]).push(t)}
 const out=[];for(const[k,ts]of Object.entries(g)){if(ts.length<2){if(knownSub(k))out.push({key:k,t:ts[0],n:1,cycle:'monthly',amount:txTotal(ts[0]),known:true});continue}const ds=ts.map(t=>pd(t.date)).sort((a,b)=>a-b);const gaps=ds.slice(1).map((d,i)=>(d-ds[i])/864e5);
  const monthly=gaps.every(x=>x>=25&&x<=35),yearly=gaps.every(x=>x>=350&&x<=380);if(!monthly&&!yearly)continue;
  const am=ts.map(txTotal).sort((a,b)=>a-b);const med=am[Math.floor(am.length/2)];if(am.some(a=>Math.abs(a-med)>med*.2))continue;
  out.push({key:k,t:ts[0],n:ts.length,cycle:yearly?'yearly':'monthly',amount:txTotal(ts[0])})}
 return out}
export function nextSubDate(s){if(s.cycle==='yearly'){const b=s.lastDate?pd(s.lastDate):TODAY;let d=new Date(b.getFullYear()+(s.lastDate?1:0),b.getMonth(),b.getDate());while(d<TODAY)d=new Date(d.getFullYear()+1,d.getMonth(),d.getDate());return d}
 const y=TODAY.getFullYear(),m=TODAY.getMonth();let d=new Date(y,m,Math.min(s.day,dim(y,m)));
 const paid=s.lastDate&&mIdx(s.lastDate)===mIdx(TODAY);if(d<TODAY||paid)d=new Date(y,m+1,Math.min(s.day,dim(y,m+1)));return d}
export const subMonthly=s=>s.cycle==='yearly'?s.amount/12:s.amount;
/* ---------- düzenli gelirler (maaş, burs, harçlık, mevduattan çekim...) ---------- */
export function nextOcc(r,after){const a=pd(after);
 if(r.freq==='weekly'){const d=new Date(a);d.setDate(d.getDate()+1);while(d.getDay()!==(+r.dow||0))d.setDate(d.getDate()+1);return d}
 const y=a.getFullYear(),m=a.getMonth();for(let i=0;i<3;i++){const d=new Date(y,m+i,Math.min(+r.day||1,dim(y,m+i)));if(d>a)return d}}
export function postRecurring(){let n=0;
 for(const r of state.recurring){if(!r.active)continue;let last=r.last||r.start||todayS;let guard=0;
  while(guard++<36){const d=nextOcc(r,last);if(!d||d>TODAY)break;const ds=ymd(d);
   const nt={id:uid(),ts:Date.now(),type:'income',amount:r.amount,desc:r.desc||'',catId:r.catId,date:ds,recId:r.id};if(acctOf(r.acct))nt.acct=r.acct;state.tx.push(nt);last=ds;n++;
   Notifier.send({type:'income',title:`${r.desc||incOf(r.catId).name} hesabına geçti`,body:`${NF.format(r.amount)} · ${fmDate(ds)} · düzenli gelir olarak kaydedildi`})}
  r.last=last}
 if(n)save();return n}
export const recName=r=>r.desc||incOf(r.catId).name;
export const recWhen=r=>r.freq==='weekly'?`Her ${WEEKDAYS[+r.dow||0]}`:`Her ayın ${r.day}. günü`;
export const recMonthly=r=>r.freq==='weekly'?r.amount*52/12:r.amount;
export function upcoming(days=35){const lim=new Date(TODAY);lim.setDate(lim.getDate()+days);const out=[];const y=new Date(TODAY);y.setDate(y.getDate()-1);
 for(const r of state.recurring)if(r.active){const d=nextOcc(r,ymd(y));if(d&&d<=lim)out.push({d,kind:'inc',name:recName(r),amount:r.amount,id:r.id})}
 for(const s of state.subs)if(s.status==='active'){const d=nextSubDate(s);if(d<=lim)out.push({d,kind:'sub',name:s.name,amount:s.amount,id:s.id})}
 for(const l of state.loans){const c=loanCalc(l);if(c.next&&c.next<=lim&&c.next>=TODAY)out.push({d:c.next,kind:'loan',name:l.name,amount:l.kind==='kredi'?c.pay:c.remain,id:l.id})}
 /* kart: ödenmemiş son ekstre; yoksa açık dönemin tahmini tutarı */
 for(const c of state.cards){const np=nextPayment(c);if(np.amount<0.5)continue;
  out.push({d:np.late?new Date(TODAY):np.due,due:np.due,kind:'card',name:np.estimate?`${c.name} · bu dönem (tahmini)`:`${c.name} ekstresi`,amount:np.amount,id:c.id,i:np.i,color:c.color,late:np.late,estimate:np.estimate})}
 return out.filter(u=>u.d<=lim).sort((a,b)=>a.d-b.d)}
export const addCycle=(s,d)=>s.cycle==='yearly'?new Date(d.getFullYear()+1,d.getMonth(),d.getDate()):new Date(d.getFullYear(),d.getMonth()+1,Math.min(s.day,dim(d.getFullYear(),d.getMonth()+1)));
export function flowEvents(){const ev=[];const end=new Date(TODAY);end.setDate(end.getDate()+FLOW_DAYS);const far=new Date(end.getTime()+45*864e5);
 const add=(d,amt,label,kind)=>{if(d>=TODAY&&d<=end&&Math.abs(amt)>0.5)ev.push({d:new Date(d.getFullYear(),d.getMonth(),d.getDate()),amt,label,kind})};
 const y=new Date(TODAY);y.setDate(y.getDate()-1);
 /* düzenli gelir ve otomatik kredi taksitleri günü gelince kaydedilip bakiyeye girer: yalnız son kayıttan sonrakiler akışa eklenir */
 for(const r of state.recurring){if(!r.active)continue;let last=r.last&&r.last>ymd(y)?r.last:ymd(y);for(let g=0;g<20;g++){const d=nextOcc(r,last);if(!d||d>end)break;add(d,+r.amount||0,recName(r),'inc');last=ymd(d)}}
 for(const c of state.cards){const b=buildStatements(c);const open=b.open;const subAdd={};
  for(const s of state.subs){if(s.status!=='active'||s.source!==c.id)continue;let d=nextSubDate(s);for(let g=0;g<4&&d<=far;g++){const i=stmtIdx(c,ymd(d));if(i>=open)subAdd[i]=(subAdd[i]||0)+(+s.amount||0);d=addCycle(s,d)}}
  /* ödenmemiş son ekstre, açık dönem (ödenmemiş ekstre düşülmüş) ve gelecek taksitler */
  const last=b.map[open-1],cur=b.map[open];const lastLeft=last&&last.left>0.5?last.left:0;
  if(lastLeft)add(last.due<TODAY?TODAY:last.due,-lastLeft,`${c.name} ekstresi${last.due<TODAY?' (gecikmiş)':''}`,'card');
  if(cur)add(cur.due,-(Math.max(0,cur.total-lastLeft)+(subAdd[open]||0)),`${c.name} · dönem içi ekstre (şimdiye kadar)`,'card');
  for(const st of Object.values(b.map))if(st.i>open)add(st.due,-(st.newSum+(subAdd[st.i]||0)),`${c.name} · gelecek ekstre (taksit ve abonelikler)`,'card');
  for(const[i,amt]of Object.entries(subAdd))if(!b.map[i])add(dueOf(c,+i),-amt,`${c.name} · ekstre (abonelikler)`,'card')}
 for(const l of state.loans){const c=loanCalc(l);const posted=l.auto&&acctOf(l.acct)?(l.last||''):'';if(l.kind==='kredi')c.dates.forEach(d=>{if(!posted||ymd(d)>posted)add(d,-c.pay,`${l.name} taksiti`,'loan')});else if(l.kind==='kisi'&&c.next)add(c.next,-c.remain,`${l.name} (borç)`,'loan')}
 for(const s of state.subs){if(s.status!=='active'||cardOf(s.source))continue;let d=nextSubDate(s);for(let g=0;g<3&&d<=end;g++){add(d,-(+s.amount||0),s.name+' (abonelik)','sub');d=addCycle(s,d)}}
 return ev.sort((a,b)=>a.d-b.d)}
export function dailyVar(){const from=new Date(TODAY);from.setDate(from.getDate()-90);let s=0;
 for(const t of state.tx){if(t.type!=='expense'||t.refund||(+t.inst||1)>1||subFor(t))continue;const d=pd(t.date);if(d<from||d>TODAY)continue;s+=txTotal(t)}return s/90}
export function flowSeries(withVar){const start=acctList().reduce((a,x)=>a+(+x.value||0),0);const ev=flowEvents();const dv=withVar?dailyVar():0;const pts=[];let bal=start;
 for(let k=0;k<=FLOW_DAYS;k++){const d=new Date(TODAY.getFullYear(),TODAY.getMonth(),TODAY.getDate()+k);if(k>0)bal-=dv;for(const e of ev)if(e.d.getTime()===d.getTime())bal+=e.amt;pts.push({d,bal})}
 const min=pts.reduce((a,p)=>p.bal<a.bal?p:a,pts[0]);return{start,ev,dv,pts,min,neg:pts.find(p=>p.bal<0),end:pts[pts.length-1].bal}}
