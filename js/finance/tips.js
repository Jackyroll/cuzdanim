import {limitGroups} from './cards.js';
import {catOf} from './ledger.js';
import {avgSpend,cashByCur,emergencyFund,project,rateOf} from './real.js';
import {flowSeries,subMonthly} from './recurring.js';
import {state} from '../store.js';
import {TODAY,norm,pd} from '../util.js';

/* yeni kasada başlangıç adımları; hepsi bitince ya da gizlenince kart kaybolur */
export function onboardingSteps(s){return[
 {id:'card',done:s.cards.length>0,t:'Kredi kartlarını ekle',d:'Son ekstrenden ödenmemiş tutarı da yazabilirsin.',a:'cardForm'},
 {id:'acct',done:s.assets.some(a=>a.type==='vadesiz'||a.type==='nakit'),t:'Maaşının yattığı hesabı ekle',d:'Bugünkü bakiyesiyle.',a:'addAcct'},
 {id:'salary',done:s.recurring.length>0,t:'Maaşını düzenli gelir olarak ekle',d:'Günü gelince hesabına kendiliğinden işlenir.',a:'addSalary'},
 {id:'inst',done:s.tx.some(t=>(+t.inst||1)>1),t:'Devam eden taksitlerini gir',d:'Takipten önceki taksitler ödenmiş sayılır, kalanlar borca eklenir.',a:'add'},
 {id:'backup',done:+s.settings.lastExport>0,t:'İlk şifreli yedeğini al',d:'Sunucu olmadığı için verinin tek güvencesi bu dosya.',a:'exportBk'}]}
/* küçük ama sık tekrar eden harcamalar */
export function suggestions(){
 const small=+state.settings.small||200;const W=+state.settings.window||10;
 const from=new Date(TODAY);from.setDate(from.getDate()-(W-1));
 const groups={};
 for(const t of state.tx){if(t.type!=='expense'||t.refund||(+t.inst||1)>1||t.amount>small)continue;const d=pd(t.date);if(d<from||d>TODAY)continue;
  const key=norm(t.desc)||('kat:'+t.catId);(groups[key]=groups[key]||{key,items:[]}).items.push(t)}
 const res=[];
 for(const g of Object.values(groups)){
  const n=g.items.length;if(n<3)continue;
  g.items.sort((a,b)=>a.date<b.date?-1:1);
  const total=g.items.reduce((a,t)=>a+t.amount,0);const avg=total/n;
  const perMonth=n/W*30;const monthly=total/W*30;const weekly=n/W*7;
  const target=weekly>1?4.33:perMonth/2;const yearlySave=avg*(perMonth-target)*12;
  const last=g.items[n-1];const locs=[...new Set(g.items.map(t=>t.loc).filter(Boolean))];
  res.push({key:g.key,name:last.desc||catOf(last.catId).name,n,avg,weekly,monthly,yearlySave,toWeekly:weekly>1,locs})
 }
 return res.filter(x=>!state.settings.ignored.includes(x.key)).sort((a,b)=>b.monthly-a.monthly);
}
export function tipsData(){const out=[];const cash=cashByCur();const spend=avgSpend();
 const ef=emergencyFund();if(ef.months!=null)out.push({kind:'efund',...ef,ok:ef.months>=3});
 /* kart limiti kullanımı: kredi notu (Findeks) için toplam %30 altı, ideal %10 civarı */
 if(state.cards.length){const LG=limitGroups();const lim=LG.reduce((s,g)=>s+g.limit,0),debt=LG.reduce((s,g)=>s+g.debt,0);
  if(lim>0){const u=debt/lim;out.push({kind:'credit',u,lim,debt,LG,ok:u<0.3,to30:Math.max(0,debt-lim*.3)})}}
 const t=cash.TRY,R=rateOf('TRY');
 /* boşta para: önümüzdeki 60 günde kart ödemeleri, taksitler ve abonelikler düşüldükten sonra hesabın en düşük noktası, eksi bir aylık harcama */
 if(t&&R){const low=Math.min(t.tl,flowSeries(false).min.bal);const excess=low-spend;if(excess>Math.max(1000,spend*.25))out.push({kind:'cash',cash:t.tl,low,spend,excess,R,pts:project(excess,R)})}
 for(const[c,v]of Object.entries(cash)){if(c==='TRY'||v.tl<=0)continue;const r=rateOf(c);if(r)out.push({kind:'fx',cur:c,tl:v.tl,native:v.native,R:r})}
 const sg=suggestions();if(sg.length)out.push({kind:'small',list:sg.slice(0,4)});
 const act=state.subs.filter(s=>s.status==='active');const mo=act.reduce((a,s)=>a+subMonthly(s),0);if(act.length>=3||mo>=1000)out.push({kind:'subs',n:act.length,mo});
 return out}
