import {dueOf,statement,stmtIdx} from './finance/cards.js';
import {freshState} from './store.js';
import {TODAY,todayS,uid,ymd} from './util.js';

export function rng(a){return function(){a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
export function sampleState(){
 const s=freshState();s.sample=true;const r=rng(42);
 const c1={id:'k1',name:'Günlük Kart',bank:'Örnek Bank',last4:'4821',limit:60000,cutDay:5,dueOffset:10,color:'#0F5E5A'};
 const c2={id:'k2',name:'Seyahat Kart',bank:'Örnek Bank',last4:'7310',limit:120000,cutDay:18,dueOffset:10,color:'#3B2A5C'};
 s.cards=[c1,c2];
 const ago=m=>ymd(new Date(TODAY.getFullYear(),TODAY.getMonth()-m,8));
 s.assets=[
  {id:uid(),type:'nakit',name:'Cüzdan',value:1200,cost:0,inst:'i27'},
  {id:'a_maas',type:'vadesiz',name:'Maaş hesabı',value:64500,cost:0,inst:'i2'},
  {id:uid(),type:'doviz',name:'Dolar',code:'USD',qty:500,value:25545,cost:24000,date:ago(4),inst:'i9'},
  {id:uid(),type:'ppf',name:'Para piyasası fonu',code:'PPF',value:56320,cost:50000,date:ago(5),inst:'i17'},
  {id:uid(),type:'fon',name:'Hisse senedi fonu',code:'HSF',value:27900,cost:30000,date:ago(2),inst:'i13'},
  {id:uid(),type:'kripto',name:'Bitcoin',code:'BTC',qty:0.0065,value:15400,cost:12000,date:ago(7),inst:'i22'},
  {id:uid(),type:'altin',name:'Gram altın',code:'GRAM',qty:4,value:24000,cost:20000,date:ago(9),inst:'i2'}
 ];
 s.positions=[
  {id:uid(),market:'futures',side:'long',kind:'kripto',sym:'BTC',entry:45200,margin:500,lev:10,qty:0,sl:43500,tp:52000,inst:'i20',date:ymd(new Date(TODAY.getTime()-3*864e5)),note:'Örnek pozisyon',status:'open',hit:{}},
  {id:uid(),market:'spot',side:'long',kind:'kripto',sym:'SOL',entry:142.5,qty:4,margin:0,lev:1,sl:120,tp:180,inst:'i20',date:ymd(new Date(TODAY.getTime()-12*864e5)),note:'',status:'open',hit:{}}
 ];
 s.watch=[['doviz','USD'],['altin','GRAM'],['kripto','BTC'],['kripto','ETH']].map(([kind,sym])=>({id:uid(),kind,sym,at:todayS,addedPrice:null}));
 const T=[];const add=(o)=>T.push({id:uid(),type:'expense',inst:1,loc:'',...o});
 const r5=(a,b)=>Math.round((a+r()*(b-a))/5)*5;
 for(let d=100;d>=0;d--){
  const dt=new Date(TODAY);dt.setDate(dt.getDate()-d);const ds=ymd(dt);const wd=dt.getDay();
  if(wd>0&&wd<6&&r()<.62)add({amount:r5(95,150),desc:'Kahve Durağı',catId:'kahve',source:'k1',date:ds,loc:'Levent, ofis altı'});
  if(r()<.3)add({amount:r5(165,199),desc:'Yemek siparişi',catId:'yeme',source:'k1',date:ds,loc:'Ev'});
  if(r()<.32)add({amount:r5(35,80),desc:'Büfe',catId:'kahve',source:'cash',date:ds,loc:'Metro çıkışı'});
  if(d%6===0)add({amount:r5(900,2600),desc:'Market alışverişi',catId:'market',source:'k1',date:ds,loc:'Mahalle marketi'});
  if(r()<.1)add({amount:r5(150,240),desc:'Taksi',catId:'ulasim',source:'k2',date:ds});
  if(dt.getDate()===3)add({amount:199.99,desc:'Dizi platformu',catId:'abonelik',source:'k1',date:ds});
  if(dt.getDate()===12)add({amount:99.99,desc:'Spotify',catId:'abonelik',source:'k1',date:ds});
  if(dt.getDate()===22)add({amount:1049.9,desc:'Claude Pro',catId:'abonelik',source:'k2',date:ds});
  if(d===50)add({amount:4500,desc:'Kulaklık',catId:'alisveris',source:'k2',date:ds,inst:3,refund:{date:ymd(new Date(TODAY.getTime()-20*864e5))}});
  if(dt.getDate()===15)add({amount:449,desc:'İnternet faturası',catId:'fatura',source:'k1',date:ds});
  if(dt.getDate()===20)add({amount:r5(700,980),desc:'Elektrik faturası',catId:'fatura',source:'cash',date:ds});
  if(dt.getDate()===1)T.push({id:uid(),type:'income',amount:65000,desc:'Maaş',catId:'maas',date:ds});
  if(d===26)add({amount:2350,desc:'Konser bileti',catId:'eglence',source:'k2',date:ds,loc:'Harbiye'});
  if(d===40)add({amount:6400,desc:'Uçak bileti',catId:'seyahat',source:'k2',date:ds});
  if(d===62)add({amount:42000,total:45360,rate:1.33,desc:'Telefon',catId:'alisveris',source:'k2',date:ds,inst:6,loc:'AVM'});
  if(d===25)add({amount:18000,desc:'Bulaşık makinesi',catId:'alisveris',source:'k1',date:ds,inst:3});
  if(d===19)T.push({id:uid(),type:'income',amount:8500,desc:'Logo tasarımı',catId:'ekis',date:ds});
  if(d===33)add({amount:1150,desc:'Eczane',catId:'saglik',source:'k1',date:ds});
 }
 s.tx=T;
 const first=new Date(TODAY.getFullYear(),TODAY.getMonth(),1);
 s.recurring=[{id:'r1',acct:'a_maas',catId:'maas',desc:'Maaş',amount:65000,freq:'monthly',day:1,start:ymd(new Date(first.getFullYear(),first.getMonth()-3,1)),last:ymd(first),active:true}];
 T.forEach(t=>{if(t.type==='income'&&t.desc==='Maaş')t.recId='r1'});
 for(const c of s.cards){
  const open=stmtIdx(c,todayS);
  for(let i=open-5;i<open;i++){const due=dueOf(c,i);const st=statement(c,i,s);if(due<TODAY&&st.total>0){const p=new Date(due);p.setDate(p.getDate()-1);s.tx.push({id:uid(),type:'payment',amount:Math.round(st.total*100)/100,desc:'Kart borcu ödemesi',source:c.id,date:ymd(p)})}}
 }
 return s;
}
