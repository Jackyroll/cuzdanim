/* Fiyat kaynaklarının dönüşüm hesapları: ağ isteği yapılmaz, fetch sahte yanıt döner */
import {test,beforeEach,afterEach} from 'node:test';
import assert from 'node:assert/strict';
import {fetchQuotes} from '../js/prices.js';
import {TROY_OZ,GOLD_PURE_GRAMS} from '../js/config.js';

const near=(a,b,eps=1e-6)=>assert.ok(Math.abs(a-b)<=eps,`beklenen ${b}, bulunan ${a}`);
let realFetch;
const BIN={USDTTRY:{lastPrice:'40',priceChangePercent:'0.1'},BTCUSDT:{lastPrice:'50000',priceChangePercent:'-2'},PAXGUSDT:{lastPrice:'3110.34768',priceChangePercent:'1.5'}};
beforeEach(()=>{realFetch=globalThis.fetch;globalThis.fetch=async url=>{const u=new URL(url);
 if(u.host==='api.binance.com'){const s=u.searchParams.get('symbol');return BIN[s]?{ok:true,json:async()=>BIN[s]}:{ok:false,status:400,json:async()=>({})}}
 if(u.host==='api.frankfurter.dev')return{ok:true,json:async()=>({rates:{'2026-12-10':{USD:0.025},'2026-12-11':{USD:0.0245}}})};
 throw new Error('beklenmeyen istek '+url)}});
afterEach(()=>{globalThis.fetch=realFetch});

test('kripto: USDT fiyatı × USDT/TRY',async()=>{const{out}=await fetchQuotes(['kripto:BTC']);
 near(out['kripto:BTC'].price,50000*40);assert.equal(out['kripto:BTC'].native,50000);assert.equal(out['kripto:BTC'].chg,-2)});

test('döviz: TRY tabanlı kurun tersi, değişim önceki iş gününe göre',async()=>{const{out}=await fetchQuotes(['doviz:USD']);
 near(out['doviz:USD'].price,1/0.0245);near(out['doviz:USD'].chg,(0.025/0.0245-1)*100)});

test('altın: ons dolar fiyatından gram ve çeyrek (saf altın gramı)',async()=>{const{out}=await fetchQuotes(['altin:GRAM','altin:CEYREK']);
 const gram=3110.34768*40/TROY_OZ;near(out['altin:GRAM'].price,gram);near(out['altin:CEYREK'].price,gram*GOLD_PURE_GRAMS.CEYREK)});

test('bulunamayan sembol diğerlerini bozmaz',async()=>{const{out,fails}=await fetchQuotes(['kripto:BTC','kripto:YOKCOIN']);
 assert.ok(out['kripto:BTC']);assert.deepEqual(fails,['YOKCOIN'])});

test('döviz kaynağı hata verirse kodlar "alınamadı" sayılır, eski kur sessizce kalmaz',async()=>{
 const prev=globalThis.fetch;globalThis.fetch=async url=>{if(new URL(url).host==='api.frankfurter.dev')throw new Error('ağ yok');return prev(url)};
 try{const{out,fails}=await fetchQuotes(['doviz:USD','doviz:EUR']);assert.equal(out['doviz:USD'],undefined);assert.deepEqual(fails.sort(),['EUR','USD'])}finally{globalThis.fetch=prev}});

test('USDT fiyatı doğrudan USDT/TRY paritesinden gelir',async()=>{const{out,fails}=await fetchQuotes(['kripto:USDT']);
 near(out['kripto:USDT'].price,40);assert.equal(out['kripto:USDT'].native,1);assert.deepEqual(fails,[])});
