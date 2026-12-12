/* İnceleme turunda düzeltilen davranışların testleri. Çalıştır: npm test */
import {test,beforeEach} from 'node:test';
import assert from 'node:assert/strict';
import {freshState,set_state,state,migrate,sanitize,backupDue} from '../js/store.js';
import {acctFlow,monthSpend,recalcBalances,totals} from '../js/finance/ledger.js';
import {flowEvents,subCandidates,syncSubs} from '../js/finance/recurring.js';
import {loanCalc,solveRate} from '../js/finance/loans.js';
import {tipsData,onboardingSteps} from '../js/finance/tips.js';
import {checkAlerts,posCalc} from '../js/finance/positions.js';
import {invalidateStatements,dueOf,stmtIdx} from '../js/finance/cards.js';
import {num,numDec,TODAY,todayS,ymd} from '../js/util.js';
import {normSym,qtyUnit,RULE_DEFAULTS} from '../js/config.js';

const near=(a,b,eps=0.01,msg)=>assert.ok(Math.abs(a-b)<=eps,`${msg||''} beklenen ${b}, bulunan ${a}`);
const day=n=>{const d=new Date(TODAY);d.setDate(d.getDate()+n);return ymd(d)};
beforeEach(()=>set_state(freshState()));

test('sayı okuyucu: Türkçe tutarlar, noktalı ondalık ve iki ayraç',()=>{
 const tl=[['847,50',847.5],['60.000',60000],['0.005',0.005],['1.234,56',1234.56],['95,123.45',95123.45],['1,234,567',1234567],['1.234.567',1234567],['12.5',12.5],['-1.500',-1500],['abc',0]];
 for(const[i,o]of tl)near(num(i),o,1e-9,i);
 const dec=[['2.345',2.345],['45.200',45.2],['0.230',0.23],['30.087',30.087],['1.234,5',1234.5]];
 for(const[i,o]of dec)near(numDec(i),o,1e-9,i)});

test('stabil koinler kırpılmaz; miktar birimi varlığa göre',()=>{
 assert.equal(normSym('kripto','USDT'),'USDT');assert.equal(normSym('kripto','FDUSD'),'FDUSD');assert.equal(normSym('kripto','BTCUSDT'),'BTC');assert.equal(normSym('kripto','ETHTRY'),'ETH');
 assert.equal(qtyUnit({type:'altin',code:'GRAM'}),'gram');assert.equal(qtyUnit({type:'altin',code:'CEYREK'}),'adet');assert.equal(qtyUnit({type:'doviz',code:'usd'}),'USD');assert.equal(qtyUnit({type:'fon'}),'adet')});

test('hesap bakiyesi: ileri tarihli hareket bugün düşmez; aynı gün iade bakiyeye eklenir',()=>{
 const a={id:'h',type:'vadesiz',name:'Hesap',base:10000,baseDate:todayS,baseTs:Date.now()-1000,value:10000};state.assets=[a];
 state.tx=[{id:'f',type:'expense',source:'cash',acct:'h',amount:2000,inst:1,date:day(8),ts:Date.now()}];
 assert.equal(acctFlow(a),0);
 state.tx=[{id:'r',type:'expense',source:'cash',acct:'h',amount:1500,inst:1,date:todayS,ts:Date.now(),refund:{date:todayS,ts:Date.now()+5}}];
 assert.equal(acctFlow(a),0,'harcama ve aynı gün iadesi birbirini götürür');
 state.tx[0].refund={date:todayS};recalcBalances();near(a.value,10000,1e-9,'ts olmayan eski iade de sayılır')});

test('nakit akışı: bugün kaydedilmiş maaş ve otomatik taksit ikinci kez sayılmaz',()=>{
 const today=TODAY.getDate();state.assets=[{id:'h',type:'vadesiz',name:'H',base:0,baseDate:day(-1),baseTs:0,value:0}];
 state.recurring=[{id:'r',active:true,freq:'monthly',day:today,amount:50000,catId:'maas',acct:'h',last:todayS}];
 state.loans=[{id:'l',kind:'kredi',name:'Kredi',principal:100000,term:12,rate:3,taxIncl:true,start:todayS,auto:true,acct:'h',last:todayS}];
 const ev=flowEvents().filter(e=>e.d.getTime()===TODAY.getTime());assert.equal(ev.length,0,'bugünün olayları zaten bakiyede')});

test('aylık gider tek tanım: taksit payı ve vade farkı dahil, iade hariç',()=>{
 const m=TODAY.getFullYear()*12+TODAY.getMonth();const prev=ymd(new Date(TODAY.getFullYear(),TODAY.getMonth()-1,15));
 state.tx=[{id:'a',type:'expense',amount:600,total:660,inst:6,date:prev,catId:'x',source:'cash'},{id:'b',type:'expense',amount:100,inst:1,date:todayS,catId:'x',source:'cash'},
  {id:'c',type:'expense',amount:95,inst:1,date:todayS,catId:'x',source:'cash',refund:{date:todayS}}];invalidateStatements();
 const ms=monthSpend(m);near(ms.total,110+100,1e-9);near(ms.carried,110,1e-9)});

test('reel getiri toplamı: alım-satım kayıtlı varlıkta rcost kullanılır',()=>{
 state.assets=[{id:'f',type:'fon',value:120,cost:100,rcost:150,trades:[{side:'buy',qty:1,price:100,date:'2024-01-01'}],date:'2024-01-01'}];
 near(totals().invReal,(120/150-1)*100,1e-9)});

test('kredi: yalnız taksit girilirse aylık oran taksitten çözülür (t5 örneği)',()=>{
 near(solveRate(100000,12,10046.21)*100,3,1e-4);
 const start=ymd(new Date(TODAY.getFullYear(),TODAY.getMonth()-5,Math.min(TODAY.getDate(),28)));
 const c=loanCalc({kind:'kredi',principal:100000,term:12,payment:10046.21,rate:0,start});
 assert.equal(c.paid,6);near(c.remain,54422.23,0.5);assert.equal(c.solved,true)});

test('Kuruş: yaklaşan kart ödemesi düşülmeden "boşta para" demez',()=>{
 state.assets=[{id:'h',type:'vadesiz',name:'H',base:41000,baseDate:day(-1),baseTs:0,value:41000}];
 const card={id:'k',name:'K',limit:100000,cutDay:TODAY.getDate()>2?TODAY.getDate()-1:28,dueOffset:10,since:'',openBal:0};state.cards=[card];
 const i=stmtIdx(card,todayS)-1;state.tx=[{id:'e',type:'expense',source:'k',amount:29000,inst:1,date:ymd(new Date(dueOf(card,i-1).getTime()+2*864e5)),catId:'x'}];
 invalidateStatements();recalcBalances();
 assert.equal(tipsData().some(t=>t.kind==='cash'),false)});

test('başlangıç adımları ve yedek hatırlatması',()=>{
 let st=onboardingSteps(state);assert.equal(st.filter(x=>x.done).length,0);
 state.cards=[{id:'k',name:'K',limit:1,cutDay:1,dueOffset:10}];state.settings.lastExport=Date.now();st=onboardingSteps(state);
 assert.deepEqual(st.filter(x=>x.done).map(x=>x.id),['card','backup']);
 const s=freshState();assert.equal(backupDue(s),false,'veri yokken hatırlatma yok');s.cards=[{}];s.settings.createdAt=Date.now()-2*864e5;assert.equal(backupDue(s),true);
 s.settings.lastExport=Date.now()-3*864e5;assert.equal(backupDue(s),false);s.settings.lastExport=Date.now()-15*864e5;assert.equal(backupDue(s),true)});

test('içe aktarılan veri doğrulanır: renk, sayı, tarih, kesim günü',()=>{
 const s=freshState();s.categories[0].color='#000"><meta http-equiv="refresh" content="0">';
 s.cards=[{id:'k',name:'K',limit:'50000',cutDay:'<a href=x>',dueOffset:'abc',last4:'12ab34'}];
 s.tx=[{id:'t',type:'expense',amount:'5000',inst:'x',date:'bozuk',source:'k',catId:'y'}];s.budgets={market:'abc',ulasim:'1500'};
 sanitize(s);
 assert.equal(s.categories[0].color,'#7D8A87');assert.equal(s.cards[0].limit,50000);assert.equal(s.cards[0].cutDay,1);assert.equal(s.cards[0].dueOffset,10);assert.equal(s.cards[0].last4,'1234');
 assert.equal(s.tx[0].amount,5000);assert.equal(s.tx[0].inst,1);assert.equal(s.tx[0].date,todayS);assert.deepEqual(s.budgets,{ulasim:1500})});

test('göç: kart takip başlangıcı hareketlerin ilk oluşturulma gününden; düzenlenmiş kural korunur',()=>{
 const s=freshState();const ts=new Date(2026,10,3,12).getTime();
 s.cards=[{id:'k',name:'K',limit:1000,cutDay:5,dueOffset:10},{id:'z',name:'Z',limit:1000,cutDay:5,dueOffset:10}];
 s.tx=[{id:'t',type:'expense',source:'k',amount:10,inst:1,date:'2026-09-01',ts}];
 delete s.cards[0].since;delete s.cards[1].since;
 s.settings.rulesAt='2020-01-01';s.settings.rules=JSON.parse(JSON.stringify(RULE_DEFAULTS));s.settings.rules.kkdf=10;s.settings.ruleEdits={kkdf:true};
 const m=migrate(s);assert.equal(m.cards[0].since,'2026-11-03');assert.equal(m.cards[1].since,'');assert.equal(m.settings.rules.kkdf,10);assert.equal(m.settings.rules.bsmv,RULE_DEFAULTS.bsmv)});

test('abonelik: bilinen servis kendiliğinden eklenmez, aday olur; tek seferlik alım aday olmaz',()=>{
 state.tx=[{id:'n',type:'expense',amount:229,inst:1,desc:'Netflix',date:todayS,source:'cash',catId:'x'},{id:'x',type:'expense',amount:24999,inst:1,desc:'Xbox Series X',date:todayS,source:'cash',catId:'x'},
  {id:'m',type:'expense',amount:310,inst:1,desc:'Max Burger',date:todayS,source:'cash',catId:'x'}];
 invalidateStatements();syncSubs();assert.equal(state.subs.length,0);
 assert.deepEqual(subCandidates().map(c=>c.key),['netflix'])});

test('abonelik eşleştirmesi büyük veride hızlı',()=>{
 state.subs=Array.from({length:30},(_,i)=>({id:'s'+i,key:'servis '+i,name:'S',amount:10,cycle:'monthly',day:1,source:'cash',status:'active'}));
 state.tx=Array.from({length:20000},(_,i)=>({id:'t'+i,type:'expense',amount:10,inst:1,desc:'servis '+(i%60),date:day(-(i%300)),source:'cash',catId:'x'}));
 const t0=performance.now();syncSubs();assert.ok(performance.now()-t0<400,'20.000 harekette 400 ms altında')});

test('likidasyon uyarısı: yüksek kaldıraçta girişte düşmez, yaklaşınca düşer, uzaklaşınca yeniden kurulur',()=>{
 state.settings.fees={futures:0};const p={id:'p',market:'futures',side:'long',kind:'kripto',sym:'BTC',entry:100000,margin:1000,lev:25,status:'open',hit:{}};state.positions=[p];
 const at=price=>{state.quotes['kripto:BTC']={price:price*40,native:price,cur:'USD'};checkAlerts()};
 near(posCalc(p).liq,100000*(1-1/25+0.005),1e-6);
 at(100000);assert.equal(!!p.hit.liq,false);at(97000);assert.equal(p.hit.liq,true);at(99500);assert.equal(p.hit.liq,false)});

/* ---------- hesaplar arası aktarım ---------- */
import {applyTransfer,revertTransfer,transferTargets} from '../js/finance/ledger.js';
const acct=(id,v)=>({id,type:'vadesiz',name:id,base:v,baseDate:day(-1),baseTs:0,value:v});

test('aktarım: hesaptan hesaba iki bakiye de değişir, toplam aynı kalır',()=>{
 state.assets=[acct('a',10000),acct('b',2000)];state.tx=[{id:'t',type:'transfer',amount:3000,from:'a',to:'b',date:todayS,ts:Date.now()}];
 recalcBalances();assert.equal(state.assets[0].value,7000);assert.equal(state.assets[1].value,5000);
 assert.equal(monthSpend(TODAY.getFullYear()*12+TODAY.getMonth()).total,0,'aktarım gider sayılmaz')});

test('aktarım: hesaptan fona değer ve maliyet artar; silinince geri alınır',()=>{
 const fon={id:'f',type:'ppf',name:'PPF',value:1000,cost:900};state.assets=[acct('a',10000),fon];
 const t={id:'t',type:'transfer',amount:4000,from:'a',to:'f',date:todayS,ts:Date.now()};state.tx=[t];applyTransfer(t);recalcBalances();
 assert.deepEqual([state.assets[0].value,fon.value,fon.cost],[6000,5000,4900]);
 revertTransfer(t);state.tx=[];recalcBalances();assert.deepEqual([state.assets[0].value,fon.value,fon.cost],[10000,1000,900])});

test('aktarım: fondan hesaba çekişte maliyet orantılı azalır',()=>{
 const fon={id:'f',type:'fon',name:'Fon',value:2000,cost:1000};state.assets=[acct('a',0),fon];
 const t={id:'t',type:'transfer',amount:500,from:'f',to:'a',date:todayS,ts:Date.now()};state.tx=[t];applyTransfer(t);recalcBalances();
 assert.deepEqual([fon.value,fon.cost,state.assets[0].value],[1500,750,500])});

test('aktarım hedefleri: fiyatı otomatik gelen varlıklar listelenmez',()=>{
 state.assets=[acct('a',1),{id:'g',type:'altin',code:'GRAM',name:'Altın',value:1},{id:'f',type:'ppf',name:'PPF',value:1}];
 assert.deepEqual(transferTargets().map(a=>a.id),['a','f'])});

test('aktarım: maliyeti bilinmeyen varlıkta maliyet değişmez, boş varlıkta tutar maliyet olur',()=>{
 const a={id:'f',type:'ppf',name:'P',value:5000,cost:0},b={id:'g',type:'fon',name:'F',value:0,cost:0};state.assets=[acct('a',9000),a,b];
 const t1={id:'1',type:'transfer',amount:3000,from:'a',to:'f',date:todayS},t2={id:'2',type:'transfer',amount:1000,from:'a',to:'g',date:todayS};applyTransfer(t1);applyTransfer(t2);
 assert.deepEqual([a.value,a.cost,b.value,b.cost],[8000,0,1000,1000]);revertTransfer(t1);assert.deepEqual([a.value,a.cost],[5000,0])});
