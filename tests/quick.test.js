/* Sesli / tek satırlık hızlı kayıt ayrıştırıcısı */
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {freshState} from '../js/store.js';
import {parseEntry} from '../js/quick.js';
import {ymd} from '../js/util.js';

const s=freshState();
s.cards=[{id:'b',name:'Bonus',bank:'Garanti BBVA',last4:'4821'},{id:'w',name:'World',bank:'Yapı Kredi'}];
s.assets=[{id:'m',type:'vadesiz',name:'Maaş hesabı'}];
s.tx=[{type:'expense',desc:'Migros',catId:'market',source:'w',date:'2026-12-01',loc:'Moda'}];
const today=new Date(2026,11,12);
const P=t=>parseEntry(t,s,today);

test('tutar, açıklama, kategori, kart ve konum',()=>{
 const r=P("324 lira kahve, Bonus'tan, Kadıköy'de");
 assert.deepEqual([r.type,r.amount,r.desc,r.catId,r.source,r.loc],['expense',324,'Kahve','kahve','b','Kadıköy'])});

test('doğal konuşma: ekler ve dolgu sözcükleri atılır',()=>{
 const r=P('324 lira kahveye şurada para verdim Bonus kartından geçtim');
 assert.equal(r.amount,324);assert.equal(r.desc,'Kahve');assert.equal(r.source,'b')});

test('tarih, nakit ve kategori anahtar sözcüğü',()=>{
 const r=P('dün taksi 180 TL nakit');
 assert.deepEqual([r.amount,r.desc,r.catId,r.source,r.date],[180,'Taksi','ulasim','cash',ymd(new Date(2026,11,11))]);
 assert.equal(P('3 gün önce eczane 420').date,ymd(new Date(2026,11,9)))});

test('Türkçe tutar yazımı ve önceki kayıttan öğrenme',()=>{
 const r=P('Migros 1.250,50');assert.equal(r.amount,1250.5);assert.equal(r.catId,'market');assert.equal(r.source,'w');
 assert.equal(P('324 lira 50 kuruş kahve').amount,324.5)});

test('yazıyla söylenen sayılar ve taksit',()=>{
 const r=P('iki bin beş yüz lira telefon 6 taksit World ile');
 assert.deepEqual([r.amount,r.desc,r.catId,r.source,r.inst],[2500,'Telefon','alisveris','w',6]);
 assert.equal(P('3 buçuk bin lira market').amount,3500);assert.equal(P('yüz yirmi lira simit').amount,120)});

test('"bir kahve" tutar 1 sayılmaz; rakamlı tutar seçilir',()=>{
 assert.equal(P('bir kahve aldım 95 lira').amount,95);assert.equal(P('bir kahve aldım').amount,undefined)});

test('gelir ve kart ödemesi ayrılır',()=>{
 const g=P('maaşım yattı 65 bin lira');assert.deepEqual([g.type,g.amount,g.kind],['income',65000,'maas']);
 const p=P('Bonus kart borcu 2000 lira ödedim');assert.deepEqual([p.type,p.amount,p.source],['payment',2000,'b']);
 const e=P('3 buçuk bin lira market alışverişi maaş hesabından');assert.deepEqual([e.type,e.source,e.catId,e.desc],['expense','acct:m','market','Market'])});

test('boş ya da tutarsız cümle formu bozmaz',()=>{
 assert.equal(P('').amount,undefined);const r=P('kahve');assert.equal(r.amount,undefined);assert.equal(r.desc,'Kahve')});

test('kullanıcı cümlesi: kesmesiz konum, liralık, kart ağı adı',()=>{
 const s2={...s,cards:[{id:'a',name:'Axess',bank:'Akbank'}]};const r=parseEntry('Kadıköyde axess troy kartımdan 320 liralık kahve alışverişi yaptım',s2,today);
 assert.deepEqual([r.amount,r.desc,r.catId,r.source,r.loc],[320,'Kahve','kahve','a','Kadıköy'])});
