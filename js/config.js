import {num,numDec} from './util.js';

/* ---------- sabit listeler ---------- */
export const DEFAULT_CATS=[
 ['market','Market','#2E8B57'],['yeme','Yeme-İçme','#D9622B'],['kahve','Kahve & Atıştırmalık','#9A6B3F'],
 ['ulasim','Ulaşım','#2F6FD0'],['fatura','Faturalar','#7A5AF8'],['alisveris','Alışveriş','#D6457A'],
 ['eglence','Eğlence','#C99A06'],['seyahat','Seyahat','#0E9AA7'],['saglik','Sağlık','#D04848'],
 ['abonelik','Abonelikler','#6B7A99'],['diger','Diğer','#7D8A87']
].map(([id,name,color])=>({id,name,color}));
export const DEFAULT_INC=[
 ['maas','Maaş','#18794E'],['burs','Burs','#2F6FD0'],['harclik','Harçlık','#C99A06'],['ekis','Ek iş / Serbest','#0E9AA7'],
 ['prim','Prim / İkramiye','#7A5AF8'],['emekli','Emekli maaşı','#6B7A99'],['kira','Kira geliri','#9A6B3F'],
 ['getiri','Faiz / Temettü','#2E8B57'],['cekim','Mevduattan çekim','#2F6FD0'],['satis','Satış geliri','#D6457A'],['iade','İade / Geri ödeme','#D9622B'],
 ['hediye','Hediye','#D04848'],['gdiger','Diğer gelir','#7D8A87']
].map(([id,name,color])=>({id,name,color}));
/* group: cash = nakit varlık, ppf = para piyasası fonu, invest = yatırımlar ve diğer */
export const ASSET_TYPES=[
 ['nakit','Nakit','cash','NKT','#2E8B57','ör. Cüzdandaki nakit'],
 ['vadesiz','Vadesiz hesap (TL)','cash','TL','#18794E','ör. Maaş hesabı'],
 ['ppf','Para piyasası fonu','ppf','PPF','#0F6E6A','ör. Para piyasası fonu'],
 ['mevduat','Vadeli mevduat','invest','VDL','#2F6FD0','ör. 32 gün vadeli'],
 ['doviz','Döviz (hesap veya nakit)','invest','DVZ','#0E9AA7','ör. Dolar, Euro'],
 ['fon','Yatırım fonu','invest','FON','#7A5AF8','ör. Hisse senedi fonu'],
 ['hisse','Hisse senedi (BIST)','invest','HSS','#D9622B','ör. Hisse kodu'],
 ['yabanci','Yabancı hisse / ETF','invest','ETF','#C2410C','ör. S&P 500 ETF'],
 ['kripto','Kripto para','invest','KRP','#B7791F','ör. Bitcoin, USDT'],
 ['altin','Altın','invest','AU','#A16207','ör. Gram altın, çeyrek'],
 ['gumus','Gümüş / diğer madenler','invest','AG','#6B7A99','ör. Gram gümüş'],
 ['tahvil','Tahvil / bono','invest','THV','#5B6573','ör. Devlet tahvili'],
 ['eurobond','Eurobond','invest','EUB','#334155','ör. 2030 vadeli eurobond'],
 ['bes','Bireysel emeklilik (BES)','invest','BES','#9F1239','ör. BES hesabım'],
 ['viop','VİOP / türev ürünler','invest','VİP','#8A1C3A','ör. Endeks kontratı'],
 ['alacak','Alacak (verdiğin borç)','invest','ALC','#9A6B3F','ör. Arkadaşa verilen borç'],
 ['gayrimenkul','Gayrimenkul','invest','EV','#2E5E4E','ör. Daire, arsa'],
 ['arac','Araç','invest','ARÇ','#475569','ör. Otomobil'],
 ['adiger','Diğer varlık','invest','DGR','#7D8A87','ör. Koleksiyon']
].map(([id,name,group,abbr,color,ph])=>({id,name,group,abbr,color,ph}));
export const assetType=id=>ASSET_TYPES.find(a=>a.id===id)||ASSET_TYPES[ASSET_TYPES.length-1];
export const GROUPS=[['cash','Nakit varlık'],['ppf','Para piyasası fonu'],['invest','Yatırımlar ve diğer']];
/* otomatik fiyat: takip türleri ve fiyatı çekilebilen varlık türleri */
export const WKINDS=[
 ['doviz','Döviz','USD','#0E9AA7','ör. USD, EUR, GBP, CHF'],
 ['kripto','Kripto','BTC','#B7791F','ör. BTC, ETH, SOL'],
 ['altin','Altın','GRAM','#A16207','GRAM, CEYREK, YARIM, TAM, CUMHURIYET veya ONS']
].map(([id,name,ex,color,hint])=>({id,name,ex,color,hint}));
export const wkind=id=>WKINDS.find(k=>k.id===id)||WKINDS[0];
/* varlık türü -> fiyat türü */
export const AUTOK={doviz:'doviz',kripto:'kripto',altin:'altin'};
export const AUTO_TYPES=Object.keys(AUTOK);
export const DEF_SYM={altin:'GRAM'};
export const GOLD_NAMES={GRAM:'Gram altın',CEYREK:'Çeyrek altın',YARIM:'Yarım altın',TAM:'Tam altın',CUMHURIYET:'Cumhuriyet altını',ONS:'Ons altın'};
export const GOLD_ALIAS={GR:'GRAM',GRAMALTIN:'GRAM',ALTIN:'GRAM',CEYREKALTIN:'CEYREK',YARIMALTIN:'YARIM',TAMALTIN:'TAM',CUMHURIYETALTINI:'CUMHURIYET',ATA:'CUMHURIYET',ONSALTIN:'ONS',XAU:'ONS',XAUUSD:'ONS'};
export const cleanSym=s=>String(s||'').replace(/[çÇ]/g,'C').replace(/[şŞ]/g,'S').replace(/[ğĞ]/g,'G').replace(/[üÜ]/g,'U').replace(/[öÖ]/g,'O').replace(/[ıİ]/g,'I').toUpperCase().replace(/\s+/g,'').replace(/[^A-Z0-9.:_\-]/g,'').slice(0,24);
export const STABLES=new Set(['USDT','USDC','FDUSD','TUSD','DAI','BUSD','USDP','EURC']);
/* varlık miktarının birimi: gram altın "gram", ons "ons", döviz kodu, kripto sembolü; diğerleri "adet" */
export function qtyUnit(a){const k=AUTOK[a.type];const code=k?normSym(k,a.code||DEF_SYM[a.type]||''):'';
 if(k==='altin')return code==='GRAM'?'gram':code==='ONS'?'ons':'adet';if(k==='doviz'||k==='kripto')return code||'adet';return'adet'}
export function normSym(kind,s){s=cleanSym(s);
 if(kind==='doviz'||kind==='kripto'){s=s.replace(/^CURRENCY:/,'').replace(/[^A-Z0-9]/g,'');
  /* parite soneki kırpılır (BTCUSDT → BTC); stabil koinler (USDT, USDC…) kendisi kalır */
  if(kind==='doviz'&&s.length>3)s=s.replace(/TRY$/,'');
  if(kind==='kripto'&&!STABLES.has(s)){const t=s.replace(/(USDT|USD|TRY)$/,'');if(t.length>=2)s=t}}
 if(kind==='altin'){s=s.replace(/[^A-Z]/g,'');s=GOLD_ALIAS[s]||s;if(!GOLD_NAMES[s])s=''}
 return s}
export const assetKey=a=>{const k=AUTOK[a.type];if(!k)return null;const s=normSym(k,a.code||DEF_SYM[a.type]||'');return s?k+':'+s:null};
/* banka ve uygulamalar */
export const INST_COLORS=['#2E8B57','#2F6FD0','#D9622B','#7A5AF8','#0E9AA7','#C99A06','#D6457A','#5B6573','#9A6B3F','#9F1239'];
export const DEFAULT_INSTS=['Ziraat Bankası','İş Bankası','Garanti BBVA','Akbank','Yapı Kredi','Halkbank','VakıfBank','QNB','DenizBank','Enpara','TEB','ING','Kuveyt Türk',
 'Garanti BBVA Yatırım (eTrader)','İş Yatırım (TradeMaster)','Yapı Kredi Yatırım','Ziraat Yatırım','Midas','Gedik Yatırım','Ak Yatırım',
 'Binance','Binance TR','BtcTurk','Paribu','OKX','Bybit','Papara','Elde / kasada']
 .map((name,i)=>({id:'i'+i,name,color:INST_COLORS[i%INST_COLORS.length]}));
/* para birimlerine göre faiz ve enflasyon (11 Aralık 2026 itibarıyla; Ayarlar'dan güncellenebilir) */
export const RATES_AT='2026-12-11';
export const RATE_DEFAULTS={
 /* rate: merkez bankası faizi · dep: bankada alınabilen brüt mevduat faizi · tax: stopaj · inf: yıllık enflasyon */
 /* exp: önümüzdeki 12 ay için beklenen enflasyon (TL: TCMB Piyasa Katılımcıları Anketi, Kasım 2026; diğerlerinde anket yok, son 12 ay kullanılır) */
 TRY:{name:'Türk lirası',rate:36,dep:40,tax:17.5,inf:30.08,exp:24.04},
 USD:{name:'ABD doları',rate:4.25,dep:1,tax:25,inf:3.7,exp:3.7},
 EUR:{name:'Euro',rate:2.5,dep:0.5,tax:25,inf:3.7,exp:3.7},
 GBP:{name:'İngiliz sterlini',rate:4,dep:0.5,tax:25,inf:3.6,exp:3.6}};
/* yasal parametreler: kredi kartı faiz dilimleri (TCMB azami oranlar, aylık %), asgari ödeme oranları (BDDK, limite göre)
   ve faize eklenen vergiler. Mevzuat değişince Ayarlar › Faiz, enflasyon ve hesap ayarları › Kart ve kredi kurallarından güncellenir. */
export const RULES_AT='2026-12-11';
export const RULE_DEFAULTS={card:[{upTo:30000,akdi:3.08,gec:3.38},{upTo:180000,akdi:3.58,gec:3.88},{upTo:null,akdi:4.08,gec:4.38}],
 minPay:[{upTo:100000,pct:20},{upTo:200000,pct:30},{upTo:null,pct:40}],kkdf:15,bsmv:15};
export const defaultRules=()=>JSON.parse(JSON.stringify(RULE_DEFAULTS));
export const defaultRates=()=>Object.fromEntries(Object.entries(RATE_DEFAULTS).map(([k,v])=>[k,{rate:v.rate,dep:v.dep,tax:v.tax,inf:v.inf,exp:v.exp}]));
export const THEME_VARS=['--bg','--surface','--surface-2','--fg','--muted','--line','--good','--warn','--bad','--shadow','color-scheme'];
/* ---------- takip ve pozisyonlar ---------- */
export const UNIT_DEF={kripto:'USD',yabanci:'USD',hisse:'TRY',doviz:'TRY',altin:'TRY'};
/* pozisyon fiyatı: dolar fiyatlı kriptoda nokta ondalıktır, TL fiyatlıda Türkçe tutar kuralı geçerli */
export const priceNum=(kind,v)=>UNIT_DEF[kind]==='USD'?numDec(v):num(v);
/* para birimine göre merkez bankasının adı (öneri metinlerinde) */
export const CB_NAMES={TRY:'TCMB',USD:'ABD Merkez Bankası (Fed)',EUR:'Avrupa Merkez Bankası',GBP:'İngiltere Merkez Bankası',CHF:'İsviçre Merkez Bankası',JPY:'Japonya Merkez Bankası'};
export const MARKETS={spot:'Spot',futures:'Futures'};
/* ---------- canlı fiyatlar: hesap ya da anahtar gerektirmeyen açık kaynaklar ----------
   kripto: Binance (USDT paritesi × USDT/TRY), döviz: Frankfurter (Avrupa Merkez Bankası günlük kuru),
   altın: Binance PAXG (1 ons altına endeksli) × USDT/TRY. Çeyrek/yarım/tam/cumhuriyet saf altın gramından hesaplanır, kuyumcu fiyatı değildir. */
export const AUTO_KINDS=new Set(['doviz','kripto','altin']);
export const TROY_OZ=31.1034768;
export const GOLD_PURE_GRAMS={GRAM:1,CEYREK:1.6038,YARIM:3.2076,TAM:6.4152,CUMHURIYET:6.6150,ONS:TROY_OZ};
export const PX_EVERY=60e3;
export const HORIZON=[0,1,3,6,12];
/* ---------- bozdurma farkı: elindekini hemen satsan banka/aracı kurum farkı kadar eksik alırsın ---------- */
export const SPREAD_DEF={doviz:1,altin:2,gumus:3,kripto:0.5,hisse:0.2,yabanci:0.5};
/* ---------- abonelikler ---------- */
export const KNOWN_SUBS=['netflix','spotify','youtube premium','youtube music','disney','amazon prime','prime video','apple music','apple tv','apple one','icloud','google one','chatgpt','openai','claude','anthropic','exxen','blutv','hbo max','bein connect','xbox game pass','game pass','playstation plus','ps plus','duolingo','adobe','microsoft 365','office 365','canva','notion','dropbox','storytel','audible','discord nitro','linkedin premium','github copilot','midjourney','fizy','muud','deezer','tidal','mubi','tinder plus','tinder gold','bumble premium','perplexity pro','chatgpt plus'];
export const WEEKDAYS=['Pazar','Pazartesi','Salı','Çarşamba','Perşembe','Cuma','Cumartesi'];
export const UP_KIND={inc:['recForm','Düzenli gelir','var(--good)','+'],loan:['loanForm','Borç ödemesi','var(--bad)','%'],sub:['subForm','Abonelik','var(--accent)','↻'],card:['openCard','Kart ekstresi','','₺']};
/* ---------- nakit akışı: önümüzdeki 60 gün ----------
   başlangıç = nakit + vadesiz hesaplar; düzenli gelirler yatış gününde, kart ekstreleri son ödeme gününde,
   hesaptan ödenen abonelikler ödeme gününde düşülür; istenirse günlük ortalama değişken harcama da düşülür */
export const FLOW_DAYS=60;
export const CARD_COLORS=['#0F5E5A','#1F3A8A','#3B2A5C','#8A1C3A','#1C1C1C','#9A5B0E','#2F6B3A','#5B6573'];
export const ACCENTS=[['#0F6E6A','Petrol'],['#1D4ED8','Lacivert'],['#9F1239','Bordo'],['#C2410C','Turuncu'],['#6D28D9','Mor'],['#15803D','Yeşil'],['#A16207','Altın'],['#334155','Antrasit']];
export const BGS=[['#14202E','Gece mavisi'],['#0D1312','Petrol siyahı'],['#1E1A2B','Mürdüm'],['#231A16','Kahve'],['#EEF2F7','Buz mavisi'],['#F1F5EF','Adaçayı'],['#F6EFF3','Gül kurusu'],['#FFFFFF','Beyaz']];
/* ---------- çizim ---------- */
export const NAV=[['home','Özet','home'],['cards','Kartlar','card'],['add','Ekle','plus'],['tx','Hareketler','list'],['watch','Takip','trend']];
