/* Finans hesapları için bilinen örneklerle testler. Çalıştır: npm test */
import {test,beforeEach} from 'node:test';
import assert from 'node:assert/strict';
import {freshState,set_state,state} from '../js/store.js';
import {invalidateStatements,cardRates,cardMinPct,taxOnInt,cutOf,dueOf,stmtIdx,charges,statement,minPaySim,limitInfo,buildStatements,cardDebt,nextPayment,paymentTarget} from '../js/finance/cards.js';
import {txTotal} from '../js/finance/ledger.js';
import {loanCalc} from '../js/finance/loans.js';
import {realRate,depositValue,applyTrades,rateOf} from '../js/finance/real.js';
import {posCalc} from '../js/finance/positions.js';
import {TODAY,todayS,ymd,parseDMY,mIdx} from '../js/util.js';
import {normSym,assetKey} from '../js/config.js';

const near=(a,b,eps=0.01,msg)=>assert.ok(Math.abs(a-b)<=eps,`${msg||''} beklenen ${b}, bulunan ${a}`);
const daysAgo=n=>{const d=new Date(TODAY);d.setDate(d.getDate()-n);return ymd(d)};
let card;
const cardDebtOf=()=>cardDebt(card);
beforeEach(()=>{const s=freshState();card={id:'k1',name:'Test',limit:50000,cutDay:5,dueOffset:10};s.cards=[card];set_state(s)});

test('kart faiz dilimi dönem borcuna göre seçilir (sınırlar dahil)',()=>{
 assert.deepEqual(cardRates(29999),{akdi:3.08,gec:3.38});
 assert.deepEqual(cardRates(30000),{akdi:3.08,gec:3.38});
 assert.deepEqual(cardRates(30001),{akdi:3.58,gec:3.88});
 assert.deepEqual(cardRates(180000),{akdi:3.58,gec:3.88});
 assert.deepEqual(cardRates(500000),{akdi:4.08,gec:4.38})});

test('asgari ödeme oranı kart limitine göre; karta özel oran önceliklidir',()=>{
 assert.equal(cardMinPct({limit:100000}),20);
 assert.equal(cardMinPct({limit:100001}),30);
 assert.equal(cardMinPct({limit:200000}),30);
 assert.equal(cardMinPct({limit:250000}),40);
 assert.equal(cardMinPct({limit:250000,minPct:25}),25)});

test('ortak limitli kartta asgari ödeme ana kartın limitine bakar',()=>{
 state.cards=[{id:'a',limit:250000,cutDay:1,dueOffset:10},{id:'b',shareWith:'a',limit:0,cutDay:1,dueOffset:10}];
 assert.equal(cardMinPct(state.cards[1]),40);
 const li=limitInfo(state.cards[1]);assert.equal(li.limit,250000);assert.equal(li.shared,true)});

test('faiz vergisi çarpanı KKDF + BSMV; ayarlardan değişir',()=>{
 near(taxOnInt(),1.30,1e-9);
 state.settings.rules.kkdf=0;near(taxOnInt(),1.15,1e-9)});

test('kesim günü ay sonunu aşarsa ayın son günü olur; son ödeme kesimden N gün sonra',()=>{
 const c={cutDay:31,dueOffset:10};const feb=2026*12+1;
 assert.equal(ymd(cutOf(c,feb)),'2026-02-28');assert.equal(ymd(dueOf(c,feb)),'2026-03-10')});

test('harcama kesimden sonraysa sonraki ekstreye düşer',()=>{
 const c={cutDay:5,dueOffset:10};
 assert.equal(stmtIdx(c,'2026-03-05'),2026*12+2);
 assert.equal(stmtIdx(c,'2026-03-06'),2026*12+3)});

test('taksitli alım her ekstreye eşit bölünür; vade farklı toplam esas alınır',()=>{
 const t={id:'t',type:'expense',source:'k1',amount:3000,total:3300,inst:3,date:'2026-03-01'};state.tx=[t];
 assert.equal(txTotal(t),3300);
 const ch=charges(card);assert.equal(ch.length,3);ch.forEach(c=>near(c.amt,1100,1e-9));
 assert.deepEqual(ch.map(c=>c.idx),[stmtIdx(card,'2026-03-01'),stmtIdx(card,'2026-03-01')+1,stmtIdx(card,'2026-03-01')+2])});

test('iade: yansımış taksitler alacak yazılır, kalan taksitler iptal olur',()=>{
 const base=stmtIdx(card,'2026-01-01');const refundDate=ymd(cutOf(card,base));
 state.tx=[{id:'t',type:'expense',source:'k1',amount:3000,inst:3,date:'2026-01-01',refund:{date:refundDate}}];
 const ch=charges(card);const credit=ch.find(c=>c.refund);
 assert.equal(ch.filter(c=>!c.refund).length,1);near(credit.amt,-1000,1e-9);assert.equal(credit.cancelled,2)});

/* ---- ekstre defteri: akan bakiye ----
   Yardımcılar: periodDay(i,n) = i döneminin n. günü (kesim(i−1)+n), onDue(i,±n) = ekstre i'nin son ödeme gününden n gün önce/sonra */
const add=(d,n)=>{const x=new Date(d);x.setDate(x.getDate()+n);return x};
const periodDay=(i,n=1)=>ymd(add(cutOf(card,i-1),n));
const onDue=(i,n=0)=>ymd(add(dueOf(card,i),n));
const buy=(amount,date,extra={})=>({id:'t'+Math.random(),type:'expense',source:'k1',amount,inst:1,date,...extra});
const pay=(amount,date)=>({id:'p'+Math.random(),type:'payment',source:'k1',amount,date});
const dayDiff=(a,b)=>Math.round((b-a)/864e5);

test('ödenmeyen ekstre: asgari açığına gecikme, kalanına akdi faiz (vergiler dahil, gün gün)',()=>{
 const i0=stmtIdx(card,todayS)-3;state.tx=[buy(1000,periodDay(i0))];
 const s0=statement(card,i0),s1=statement(card,i0+1);
 near(s0.total,1000,1e-9);assert.equal(s0.rolled,true);assert.equal(s0.late,true);assert.equal(s0.status.t,'Gecikti');
 const days=dayDiff(dueOf(card,i0),cutOf(card,i0+1));
 near(s1.interest,(200*3.38/100+800*3.08/100)*days/30*1.30,1e-6);near(s1.prevBal,1000,1e-9);near(s1.total,1000+s1.interest,1e-9)});

test('asgari ödenirse yalnız akdi faiz; tamamı zamanında ödenirse faiz yok',()=>{
 const i0=stmtIdx(card,todayS)-3;state.tx=[buy(1000,periodDay(i0)),pay(200,onDue(i0,-1))];
 let s0=statement(card,i0),s1=statement(card,i0+1);
 assert.equal(s0.late,false);assert.equal(s0.status.t,'Asgari ödendi, kalanı devretti');
 near(s1.interest,800*3.08/100*dayDiff(dueOf(card,i0),cutOf(card,i0+1))/30*1.30,1e-6);
 state.tx[1]=pay(1000,onDue(i0,-1));invalidateStatements();
 s0=statement(card,i0);s1=statement(card,i0+1);assert.equal(s0.status.t,'Ödendi');near(s1.interest,0,1e-9);near(s1.total,0,1e-9)});

test('kesimden önce yapılan ön ödeme açık döneme sayılır, sahte gecikme çıkmaz',()=>{
 const i0=stmtIdx(card,todayS)-4;
 state.tx=[buy(1000,periodDay(i0)),pay(1000,onDue(i0,-1)),buy(500,periodDay(i0+1,2)),pay(500,ymd(add(cutOf(card,i0+1),-2)))];
 const s1=statement(card,i0+1),s2=statement(card,i0+2);
 assert.equal(statement(card,i0).status.t,'Ödendi');near(s1.total,0,1e-9);assert.equal(s1.status.t,'Borç yok');near(s2.interest,0,1e-9);near(cardDebtOf(),0,1e-9)});

test('fazla ödeme alacak olarak devreder; banka tutarı ödenince faiz yok',()=>{
 const i0=stmtIdx(card,todayS)-4;
 state.tx=[buy(1000,periodDay(i0)),pay(1500,onDue(i0,-1)),buy(800,periodDay(i0+1,3)),pay(300,onDue(i0+1,-1))];
 const s1=statement(card,i0+1),s2=statement(card,i0+2);
 near(s1.total,300,1e-9);assert.equal(s1.status.t,'Ödendi');near(s2.interest,0,1e-9)});

test('geç ödeme "Geç ödendi" olur ve geç kalınan günler kadar faiz çıkar',()=>{
 const i0=stmtIdx(card,todayS)-4;state.tx=[buy(10000,periodDay(i0)),pay(10000,onDue(i0,15))];
 const s0=statement(card,i0),s1=statement(card,i0+1);
 assert.equal(s0.status.t,'Geç ödendi');near(s1.interest,(2000*3.38/100+8000*3.08/100)*15/30*1.30,1e-6)});

test('dönem harcamasından büyük iade alacak olarak devreder; ödenecek tutar 0',()=>{
 const i0=stmtIdx(card,todayS)-4;
 state.tx=[buy(4000,periodDay(i0),{refund:{date:periodDay(i0+1,4)}}),pay(4000,onDue(i0,-1)),buy(1500,periodDay(i0+2,2))];
 near(statement(card,i0+1).total,-4000,1e-9);assert.equal(statement(card,i0+1).status.t,'Alacaklı');
 near(statement(card,i0+2).total,-2500,1e-9);near(cardDebtOf(),0,1e-9);near(nextPayment(card).amount,0,1e-9)});

test('kart borcu = açık dönem bakiyesi + gelecek taksitler',()=>{
 const open=stmtIdx(card,todayS);state.tx=[buy(1200,periodDay(open-1),{inst:6}),pay(200,onDue(open-1,-1)>todayS?todayS:onDue(open-1,-1))];
 const b=buildStatements(card);const fut=Object.values(b.map).filter(x=>x.i>open).reduce((a,x)=>a+x.newSum,0);
 near(cardDebtOf(),b.map[open].total+fut,1e-9);near(cardDebtOf(),1000,1e-6)});

test('takip başlangıcı: önceki taksitler ödenmiş sayılır, faiz ve gecikme çıkmaz (M1)',()=>{
 const open=stmtIdx(card,todayS);card.since=todayS;card.limit=100000;
 state.tx=[buy(42000,periodDay(open-2,3),{inst:6})];
 const b=buildStatements(card);
 assert.equal(Object.values(b.map).some(x=>x.interest>0),false);
 const counted=charges(card).filter(c=>c.idx>=stmtIdx(card,todayS)).length;near(cardDebtOf(),counted*7000,1e-6);
 assert.equal(statement(card,open-3).status.t,'Takip öncesi')});

test('açılış bakiyesi son kesilen ekstreye yazılır ve zamanında ödenince kapanır',()=>{
 const open=stmtIdx(card,todayS);card.since=todayS;card.openBal=5000;
 const k=open-1;near(statement(card,k).total,5000,1e-9);
 const d=onDue(k,-1)<todayS?todayS:onDue(k,-1);state.tx=[pay(5000,d<=onDue(k)?d:onDue(k))];invalidateStatements();
 assert.notEqual(statement(card,k).status.t,'Gecikti')});

test('ödeme hedefi: son ödemeden önce zamanında, sonra geç, borç yoksa ön ödeme',()=>{
 const i0=stmtIdx(card,todayS)-2;state.tx=[buy(1000,periodDay(i0))];invalidateStatements();
 assert.equal(paymentTarget(card,onDue(i0,-1)).onTime,true);assert.equal(paymentTarget(card,onDue(i0,2)).onTime,false);
 state.tx.push(pay(1000,onDue(i0,-1)));invalidateStatements();assert.equal(paymentTarget(card,onDue(i0,2)).bill,null)});

test('sadece asgari ödeme simülasyonu: faiz sıfırsa toplam ödeme anapara kadar',()=>{
 state.settings.rules.card=[{upTo:null,akdi:0,gec:0}];
 const r=minPaySim({limit:50000},10000);near(r.int||r.interest||0,0,1e-9);
 /* referans: her ay kalanın %20'si, en az 50 TL */
 let b=10000,m=0;while(b>1){b-=Math.min(b,Math.max(b*0.2,Math.min(b,50)));m++}
 assert.equal(r.months,m)});

test('eşit taksitli kredi: bilinen örnek (100.000 TL, 12 ay, aylık %3 vergiler dahil)',()=>{
 const c=loanCalc({kind:'kredi',principal:100000,term:12,rate:3,taxIncl:true,start:daysAgo(-40)});
 near(c.pay,10046.21,0.01);near(c.totalInt,10046.21*12-100000,0.1);assert.equal(c.paid,0);near(c.remain,100000,1e-6)});

test('kredi faizine vergi eklenir (vergiler hariç girildiyse)',()=>{
 const a=loanCalc({kind:'kredi',principal:100000,term:12,rate:3,taxIncl:false,start:daysAgo(-40)});
 const r=0.03*1.3;near(a.pay,100000*r/(1-Math.pow(1+r,-12)),1e-6)});

test('reel getiri: (1+net)/(1+enflasyon)-1',()=>{
 near(realRate({net:33,fwd:24}),(1.33/1.24-1)*100,1e-9)});

test('vadeli mevduat: stopaj düşülmüş basit faiz, vade sonunda durur',()=>{
 const R=rateOf('TRY');const start=daysAgo(100);
 const v=depositValue({type:'mevduat',drate:40,cost:100000,date:start});
 near(v,Math.round(100000*(1+40*(1-R.tax/100)/100*100/365)*100)/100,0.01);
 const matured=depositValue({type:'mevduat',drate:40,cost:100000,date:start,mat:daysAgo(50)});
 near(matured,Math.round(100000*(1+40*(1-R.tax/100)/100*50/365)*100)/100,0.01)});

test('alım-satım: ağırlıklı ortalama maliyet ve gerçekleşen kâr',()=>{
 const a={trades:[{side:'buy',qty:10,price:100,date:'2026-01-01'},{side:'buy',qty:10,price:200,date:'2026-02-01'},{side:'sell',qty:5,price:300,date:'2026-03-01'},{side:'div',amount:20,date:'2026-03-02'}]};
 applyTrades(a);assert.equal(a.qty,15);near(a.cost,2250,1e-9);near(a.realized,5*300-150*5+20,1e-9)});

test('kaldıraçlı futures: miktar, kâr/zarar ve likidasyon fiyatı',()=>{
 state.quotes['kripto:BTC']={price:50000*40,native:50000,cur:'USD'};state.settings.fees={futures:0};
 const r=posCalc({market:'futures',side:'long',kind:'kripto',sym:'BTC',entry:40000,margin:1000,lev:10,status:'open'});
 near(r.qty,0.25,1e-12);near(r.pnl,(50000-40000)*0.25,1e-9);near(r.liq,40000*(1-0.1+0.005),1e-9); /* bakım teminatı %0,5 */near(r.roe,250,1e-9);near(r.pnlTL,2500*40,1e-6)});

test('kısa futures zararı yönü doğru',()=>{
 state.quotes['kripto:ETH']={price:110,native:110,cur:'TRY'};state.settings.fees={futures:0};
 const r=posCalc({market:'futures',side:'short',kind:'kripto',sym:'ETH',entry:100,margin:100,lev:5,status:'open'});
 near(r.pnl,-(110-100)*5,1e-9);near(r.liq,100*(1+0.2-0.005),1e-9)});

test('tarih ve sembol normalizasyonu',()=>{
 assert.equal(parseDMY('05/03/2026'),'2026-03-05');assert.equal(parseDMY('31/02/2026'),null);
 assert.equal(normSym('kripto','btcusdt'),'BTC');assert.equal(normSym('doviz','USDTRY'),'USD');assert.equal(normSym('altin','çeyrek altın'),'CEYREK');
 assert.equal(assetKey({type:'altin',code:''}),'altin:GRAM');assert.equal(assetKey({type:'hisse',code:'THYAO'}),null);
 assert.equal(mIdx('2026-03-15'),2026*12+2)});

/* ---------- kısmi iade ---------- */
import {refundPart,fullRefund,netTotal} from '../js/finance/ledger.js';
test('kısmi iade: taksitler sürer, iade tutarı alacak yazılır, harcama azalır',()=>{
 const card={id:'kq',name:'K',cutDay:15,dueOffset:10,limit:50000};
 const t={id:'q1',type:'expense',amount:3000,inst:3,source:'kq',catId:'x',date:'2026-01-05',refund:{date:'2026-02-03',amount:600}};
 const s={tx:[t],cards:[card]};
 assert.equal(refundPart(t),600);assert.equal(fullRefund(t),false);assert.equal(netTotal(t),2400);
 const ch=charges(card,s);assert.equal(ch.filter(c=>!c.refund).length,3,'üç taksit de durur');
 const r=ch.find(c=>c.refund);assert.equal(r.amt,-600);assert.equal(r.cancelled,0);assert.equal(r.partial,true)});
test('iade tutarı tamamına eşitse tam iade sayılır (kalan taksitler iptal)',()=>{
 const card={id:'kq',name:'K',cutDay:15,dueOffset:10,limit:50000};
 const t={id:'q2',type:'expense',amount:3000,inst:3,source:'kq',catId:'x',date:'2026-01-05',refund:{date:'2026-02-03',amount:3000}};
 assert.equal(fullRefund(t),true);assert.equal(netTotal(t),0);
 const ch=charges(card,{tx:[t],cards:[card]});const r=ch.find(c=>c.refund);assert.equal(ch.filter(c=>!c.refund).length,2);assert.equal(r.cancelled,1);assert.equal(r.amt,-2000)});

/* ---------- takvime aktarma ---------- */
import {buildIcs,calendarItems} from '../js/ics.js';
test('takvim: kart, kredi ve abonelik günleri; satırlar 75 baytı geçmez; tutarsız seçenek',()=>{
 const today=TODAY;const ds=d=>ymd(new Date(TODAY.getFullYear(),TODAY.getMonth(),TODAY.getDate()+d));const ci=stmtIdx({cutDay:15},ymd(TODAY));
 const s={cards:[{id:'kc',name:'Bonus, Altın; Kart',cutDay:15,dueOffset:10,limit:20000}],tx:[{id:'a',type:'expense',amount:1200,source:'kc',catId:'x',date:ds(-2)}],
  loans:[{id:'l1',kind:'kredi',name:'İhtiyaç kredisi',principal:12000,term:12,rate:0,start:ds(20)}],
  subs:[{id:'s1',name:'Müzik',amount:59.99,cycle:'monthly',day:20,source:'cash',status:'active',lastDate:ds(-25)}],settings:{}};
 const items=calendarItems({},s,today);
 assert.ok(items.some(i=>i.uid==='card-kc-'+ci),'açık dönem son ödeme günü');
 assert.equal(items.filter(i=>i.uid.startsWith('loan-l1')).length,12);assert.ok(items.some(i=>i.uid.startsWith('sub-s1')));
 const {text,count}=buildIcs({},s,today,new Date(Date.UTC(2026,0,10,8)));
 assert.equal(count,items.length);assert.ok(text.startsWith('BEGIN:VCALENDAR\r\n'));assert.ok(text.includes('SUMMARY:Bonus\\, Altın\\; Kart · kart son ödeme günü'));
 assert.ok(text.includes('DTSTART;VALUE=DATE:'+ymd(dueOf({cutDay:15,dueOffset:10},ci)).replace(/-/g,'')));const enc=new TextEncoder();for(const line of text.split('\r\n'))assert.ok(enc.encode(line).length<=75,line);
 assert.ok(!buildIcs({amounts:false},s,today).text.includes('DESCRIPTION:Taksit'),'tutarlar yazılmaz')});
