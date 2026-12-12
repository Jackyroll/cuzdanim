/* Takvime aktarma: kart son ödeme günleri, kredi taksitleri ve abonelik yenilemeleri için .ics (iCalendar, RFC 5545).
   Dosya o günün verisiyle üretilir; kart ya da kredi değişirse yeniden aktarılır. UID'ler sabit olduğu için
   yeniden içe aktarınca çoğu takvim olayları güncellenmiş sayar. Tarayıcıya bağlı değil (testlerde çalışır). */
import {buildStatements,dueOf} from './finance/cards.js';
import {loanCalc} from './finance/loans.js';
import {addCycle,nextSubDate} from './finance/recurring.js';
import {cardOf} from './finance/ledger.js';
import {state} from './store.js';
import {NF,TODAY,ymd} from './util.js';

const MONTHS=12;
const esc=s=>String(s).replace(/\\/g,'\\\\').replace(/;/g,'\\;').replace(/,/g,'\\,').replace(/\r?\n/g,'\\n');
/* 75 baytı aşan satırlar katlanır; çok baytlı harf (ğ, ş, ₺) bölünmez */
function fold(line){const enc=new TextEncoder();if(enc.encode(line).length<=75)return line;const out=[];let cur='',len=0,max=75;
 for(const ch of line){const b=enc.encode(ch).length;if(len+b>max){out.push(cur);cur=' ';len=1;max=75}cur+=ch;len+=b}out.push(cur);return out.join('\r\n')}
const dstr=d=>ymd(d).replace(/-/g,'');
const tl=v=>NF.format(Math.round(v*100)/100);

/* yaklaşan ödemeler: {uid,date,title,note} */
export function calendarItems(opt={},s=state,today=TODAY){const o={cards:true,loans:true,subs:true,amounts:true,...opt};const end=new Date(today.getFullYear(),today.getMonth()+MONTHS,today.getDate());
 const out=[];const add=(uid,d,title,note)=>{if(d>=today&&d<=end)out.push({uid,date:new Date(d.getFullYear(),d.getMonth(),d.getDate()),title,note:note||''})};
 if(o.cards)for(const c of s.cards){const b=buildStatements(c,s);
  for(let i=b.open-1;i<=b.open+MONTHS;i++){const st=b.map[i];const due=st?st.due:dueOf(c,i);
   let note='';if(o.amounts&&st){if(i<b.open&&st.left>0.5)note=`Ödenmemiş ekstre: ${tl(st.left)}`;else if(i===b.open&&st.total>0.5)note=`Bu dönem şimdiye kadar: ${tl(st.total)} (ekstre kesilince kesinleşir)`;else if(i>b.open&&st.newSum>0.5)note=`Bilinen taksitler: ${tl(st.newSum)}`}
   if(i<b.open&&!(st&&st.left>0.5))continue;add(`card-${c.id}-${i}`,due,`${c.name} · kart son ödeme günü`,note)}}
 if(o.loans)for(const l of s.loans){const c=loanCalc(l);
  if(l.kind==='kredi')c.dates.forEach((d,k)=>add(`loan-${l.id}-${k}`,d,`${l.name} · kredi taksiti`,o.amounts?`Taksit: ${tl(c.pay)} (${k+1}/${c.n})`:''));
  else if(l.kind==='kisi'&&c.next)add(`loan-${l.id}`,c.next,`${l.name} · borç ödemesi`,o.amounts?`Kalan: ${tl(c.remain)}`:'')}
 if(o.subs)for(const sb of s.subs){if(sb.status!=='active')continue;let d=nextSubDate(sb);const src=cardOf(sb.source);
  for(let g=0;g<MONTHS+1&&d<=end;g++){add(`sub-${sb.id}-${dstr(d)}`,d,`${sb.name} · abonelik yenilenir`,[o.amounts?tl(+sb.amount||0):'',src?src.name+' kartından':''].filter(Boolean).join(' · '));d=addCycle(sb,d)}}
 return out.sort((a,b)=>a.date-b.date)}

/* olay başına bir gün önce 09:00 hatırlatma (tüm gün olaylarında başlangıçtan 15 saat önce) */
export function buildIcs(opt={},s=state,today=TODAY,now=new Date()){const items=calendarItems(opt,s,today);
 const stamp=now.toISOString().replace(/[-:]/g,'').replace(/\.\d+Z$/,'Z');
 const L=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Cuzdanim//TR','CALSCALE:GREGORIAN','METHOD:PUBLISH','X-WR-CALNAME:Cüzdanım ödemeleri'];
 for(const it of items){const next=new Date(it.date);next.setDate(next.getDate()+1);
  L.push('BEGIN:VEVENT',`UID:${it.uid}@cuzdanim`,`DTSTAMP:${stamp}`,`DTSTART;VALUE=DATE:${dstr(it.date)}`,`DTEND;VALUE=DATE:${dstr(next)}`,`SUMMARY:${esc(it.title)}`);
  if(it.note)L.push(`DESCRIPTION:${esc(it.note)}`);
  L.push('TRANSP:TRANSPARENT','BEGIN:VALARM','ACTION:DISPLAY',`DESCRIPTION:${esc(it.title)}`,'TRIGGER:-PT15H','END:VALARM','END:VEVENT')}
 L.push('END:VCALENDAR');return{text:L.map(fold).join('\r\n')+'\r\n',count:items.length}}
