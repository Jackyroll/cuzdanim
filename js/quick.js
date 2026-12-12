/* Sesle ya da tek satırla hızlı kayıt: "324 lira kahve, Bonus'tan, Kadıköy'de" gibi Türkçe bir cümleyi
   tutar, açıklama, kategori, kart/hesap, konum, tarih ve taksite ayırır. Tamamen cihazda çalışır; sunucu yok.
   Sonuç yalnızca formu doldurur: kullanıcı kaydetmeden önce görür ve düzeltir. */
import {state} from './store.js';
import {TODAY,ymd} from './util.js';

/* Türkçe küçük harf ve sadeleştirme: "Bonus'tan" → "bonus'tan", "İ" → "i" */
const low=s=>String(s||'').toLocaleLowerCase('tr-TR');
const fold=s=>low(s).replace(/ı/g,'i').replace(/ş/g,'s').replace(/ğ/g,'g').replace(/ü/g,'u').replace(/ö/g,'o').replace(/ç/g,'c').replace(/â/g,'a');
const cap=s=>s?s.charAt(0).toLocaleUpperCase('tr-TR')+s.slice(1):s;

/* ---------- sayılar: rakamla ya da yazıyla ("iki bin beş yüz", "3 buçuk bin") ---------- */
const UNITS={sifir:0,bir:1,iki:2,uc:3,dort:4,bes:5,alti:6,yedi:7,sekiz:8,dokuz:9,on:10,yirmi:20,otuz:30,kirk:40,elli:50,altmis:60,yetmis:70,seksen:80,doksan:90};
const MULT={yuz:100,bin:1000,milyon:1e6};
/* "1.250" → 1250, "1.250,50" → 1250.5, "324,90" → 324.9 */
function digitValue(t){if(!/^\d[\d.,]*$/.test(t))return null;let s=t;
 if(/^\d{1,3}(\.\d{3})+(,\d+)?$/.test(s))s=s.replace(/\./g,'').replace(',','.');else if(/^\d+,\d+$/.test(s))s=s.replace(',','.');else if(/^\d{1,3}(,\d{3})+$/.test(s))s=s.replace(/,/g,'');
 const n=parseFloat(s);return isFinite(n)?n:null}
const isNumWord=w=>digitValue(w)!=null||w in UNITS||w in MULT||w==='bucuk';
/* ardışık sayı sözcüklerini tek değere çevirir */
/* "iki bin beş yüz" → 2500, "3 buçuk bin" → 3500, "yüz yirmi" → 120 */
function wordsToNumber(ws){let total=0,cur=0,any=false;
 for(const w of ws){const d=digitValue(w);
  if(d!=null){cur+=d;any=true}
  else if(w in UNITS){cur+=UNITS[w];any=true}
  else if(w==='yuz'){cur=(cur||1)*100;any=true}
  else if(w==='bucuk')cur+=0.5;
  else if(w in MULT){total+=(cur||1)*MULT[w];cur=0;any=true}}
 return any?total+cur:null}

/* ---------- ayrıştırma ---------- */
/* para birimi sözcüğü ve ekli hâlleri: lira, liralık, tl, tl'lik */
const CURRENCY=new Set(['lira','tl','₺','turk','liralik','lirali','tllik','tl\'lik','lirayi','lirasi']);
const FILLER=new Set(['aldim','verdim','odedim','harcadim','yaptim','ettim','icin','ile','para','parasi','bir','surada','surda','orada','burada','ve','de','da','kart','karti','kartla','kartindan','karttan','kartimdan','kartimla','lirasi','lirasini','lirayi','lirayla','tutarinda','toplam','yeni','gider','harcama','odeme','odemesi','kayit','ekle','yaz','bugun','hesap','hesaptan','hesabimdan','hesabindan',
 /* kart ağı ve tür sözcükleri: kart adı değilse açıklamaya girmez */
 'troy','visa','mastercard','master','maestro','amex','kredi','banka','sanal',
 'gectim','gecirdim','cektim','kartimdan','kartindan','kartiyla','kartimla','kartla','kartimi','yatti','geldi','gecti','yattii','borcu','borc','borcunu','borcuna','ekstre','ekstresi','ekstreyi','odedim','kazandim']);
/* kategori sözcükleri (varsayılan kategoriler; kullanıcı kategori adlarını değiştirdiyse adları da eşleşir) */
const CAT_WORDS={market:['market','migros','bim','a101','sok','carrefour','file','macro','bakkal','manav','kasap','firin','ekmek','sut'],
 yeme:['yemek','restoran','lokanta','doner','pizza','burger','kebap','lahmacun','pide','tost','corba','balik','yemeksepeti','getir','trendyol yemek','aksam yemegi','ogle yemegi'],
 kahve:['kahve','starbucks','cafe','kafe','cay','simit','pogaca','tatli','dondurma','atistirmalik','espresso','latte'],
 ulasim:['taksi','otobus','metro','metrobus','marmaray','vapur','dolmus','benzin','akaryakit','mazot','yakit','uber','bitaksi','istanbulkart','otopark','kopru','otoyol','bilet','tren'],
 fatura:['fatura','elektrik','dogalgaz','su faturasi','internet','telefon faturasi','aidat','kira'],
 alisveris:['alisveris','giyim','kiyafet','ayakkabi','elbise','tisort','pantolon','zara','lcw','koton','trendyol','hepsiburada','amazon','teknoloji','telefon'],
 eglence:['sinema','tiyatro','konser','oyun','bar','eglence','mac bileti'],
 seyahat:['otel','ucak','ucak bileti','tatil','seyahat','pansiyon'],
 saglik:['eczane','ilac','doktor','hastane','dis','saglik','vitamin'],
 abonelik:['netflix','spotify','youtube','abonelik','icloud','disney','amazon prime','chatgpt']};
const INC_WORDS={maas:['maas','maasim'],burs:['burs','kyk'],harclik:['harclik'],ekis:['ek is','serbest','freelance'],prim:['prim','ikramiye'],emekli:['emekli'],kira:['kira geliri'],getiri:['faiz','temettu'],iade:['iade','geri odeme'],hediye:['hediye']};
const GENERIC=new Set(['alisveris','alisverisi','alisverisini','harcamasi','odemesi','urun','sey','birsey']);
const INCOME_HINT=/\b(yatti|geldi|gelir|aldim maas|maas yatti|kazandim)\b/;

/* bir sözcük bir adla eşleşir mi? Türkçe ekleri tolere eder: "bonus'tan", "bonustan", "bonusla" → "bonus" */
const stem=w=>w.replace(/'.*$/,'');
/* bilinen sözcüklerin ekli hâlleri sadeleşir: kahveye → kahve, taksiyle → taksi */
const KNOWN=new Set(Object.values(CAT_WORDS).flat().filter(x=>!x.includes(' ')));
const SUFFIX=/(ye|ya|yle|yla|ne|na|e|a|de|da|te|ta|den|dan|ten|tan|le|la|yi|yi|i|u)$/;
function baseWord(w,known){const s=stem(w);if(known.has(s))return s;const m=SUFFIX.exec(s);if(m){const b=s.slice(0,-m[1].length);if(b.length>=3&&known.has(b))return b}return s}
const wordMatches=(w,name)=>{const s=stem(w);return s===name||(w.startsWith(name)&&w.length-name.length<=5)};

export function parseEntry(text,s=state,today=TODAY){
 const raw=String(text||'').trim();const out={raw,found:[]};if(!raw)return out;
 /* sözcükler: "1.250,50" gibi sayıların ayraçları korunur; virgül ancak arkasından boşluk gelirse ayırır.
    origWords asıl yazımı (büyük harf, kesme) tutar; words aynı sıradaki sadeleştirilmiş hâlidir */
 const origWords=raw.replace(/₺/g,' ₺ ').split(/[\s;!?]+|,(?=\s|$)/).map(t=>t.replace(/^[^\p{L}\d'₺]+|[^\p{L}\d']+$/gu,'')).filter(Boolean);
 const words=origWords.map(t=>t==='₺'?'lira':fold(t));
 const used=new Set();
 /* taksit: "6 taksit", "altı taksitle" */
 for(let i=0;i<words.length;i++)if(/^taksit/.test(words[i])&&i>0){const n=wordsToNumber([words[i-1]]);if(n>=2&&n<=36){out.inst=Math.round(n);used.add(i);used.add(i-1);out.found.push(`${out.inst} taksit`)}}
 /* tarih: dün, önceki gün, N gün önce */
 let dayOff=0;
 for(let i=0;i<words.length;i++){const w=words[i];
  if(w==='dun'){dayOff=-1;used.add(i)}
  else if((w==='evvelsi'||w==='onceki')&&words[i+1]==='gun'){dayOff=-2;used.add(i);used.add(i+1)}
  else if(w==='gun'&&words[i+1]==='once'&&i>0){const n=wordsToNumber([words[i-1]]);if(n>0&&n<=60){dayOff=-Math.round(n);used.add(i-1);used.add(i);used.add(i+1)}}}
 if(dayOff){const d=new Date(today);d.setDate(d.getDate()+dayOff);out.date=ymd(d);out.found.push(dayOff===-1?'dün':-dayOff+' gün önce')}
 /* tutar: önce "lira/tl" sözcüğünden hemen önceki sayı dizisi; yoksa ilk sayı dizisi */
 const runs=[];for(let i=0;i<words.length;i++){if(used.has(i)||!isNumWord(words[i]))continue;let j=i;while(j<words.length&&!used.has(j)&&isNumWord(words[j]))j++;runs.push([i,j]);i=j-1}
 /* para birimi yoksa yalnız rakam içeren dizi seçilir ("bir kahve" → tutar 1 sayılmasın) */
 let pick=runs.find(([,j])=>CURRENCY.has(words[j]||''))||runs.find(([i,j])=>!(words[j]||'').startsWith('taksit')&&words.slice(i,j).some(w=>digitValue(w)!=null));
 if(pick){let v=wordsToNumber(words.slice(pick[0],pick[1]));let end=pick[1];if(CURRENCY.has(words[end]||''))end++;
  /* "324 lira 50 kuruş" */
  if(words[end+1]&&/^kurus/.test(words[end+1])&&digitValue(words[end])!=null){v+=digitValue(words[end])/100;end+=2}
  if(v>0){out.amount=Math.round(v*100)/100;for(let k=pick[0];k<end;k++)used.add(k);out.found.push('tutar')}}
 /* kart, hesap ya da nakit */
 const cards=s.cards||[],accts=(s.assets||[]).filter(a=>a.type==='nakit'||a.type==='vadesiz');
 for(let i=0;i<words.length&&!out.source;i++){if(used.has(i))continue;const w=words[i];
  for(const c of cards){const parts=fold(c.name).split(/\s+/).filter(p=>p.length>=3&&p!=='kart'&&p!=='karti');const bank=fold(c.bank||'').split(/\s+/)[0];
   if(parts.some(p=>wordMatches(w,p))||(c.last4&&w.startsWith(c.last4))||(bank&&bank.length>=3&&wordMatches(w,bank)&&cards.filter(x=>fold(x.bank||'').startsWith(bank)).length===1)){out.source=c.id;used.add(i);
    /* kartın adındaki diğer sözcükler ve hemen ardından gelen "kartımdan" da tüketilir */
    for(let k=i+1;k<words.length&&k<=i+3;k++){if(parts.some(p=>wordMatches(words[k],p))||/^kart/.test(words[k]))used.add(k);else break}
    out.found.push(c.name);break}}
  if(out.source)break;
  for(const a of accts){const parts=fold(a.name).split(/\s+/).filter(p=>p.length>=3&&!['hesap','hesabi','hesabim','vadesiz'].includes(p));if(parts.some(p=>wordMatches(w,p))){out.source='acct:'+a.id;used.add(i);out.found.push(a.name);break}}
  if(!out.source&&/^nakit/.test(w)){out.source='cash';used.add(i);out.found.push('nakit')}}
 /* kart ödemesi: "Bonus'a 2000 lira ödeme", "kart borcu" */
 const flat=' '+words.join(' ')+' ';
 /* kategori ve gelir sözcükleri yalnız henüz kullanılmamış sözcüklerde aranır ("taksit" taksi sayılmasın, "maaş hesabı" gelir sayılmasın) */
 const free=()=>' '+words.filter((w,i)=>!used.has(i)).map(w=>baseWord(w,KNOWN)).join(' ')+' ';
 if(/ (kart borcu|ekstre|borcunu odedim|borcuna|karta odeme|kartina odeme) /.test(flat)&&cards.length){out.type='payment';if(!out.source||!cards.some(c=>c.id===out.source))out.source=cards[0].id}
 /* gelir */
 if(!out.type){const hint=INCOME_HINT.test(flat),fr=free();for(const[id,ws]of Object.entries(INC_WORDS)){const inFree=ws.some(x=>fr.includes(' '+x)),inAll=ws.some(x=>flat.includes(' '+x));
  if(inFree&&(hint||['maas','burs','harclik'].includes(id))||(hint&&inAll)){out.type='income';out.kind=s.incomeCats&&s.incomeCats.some(c=>c.id===id)?id:undefined;
   words.forEach((w,i)=>{if(ws.some(x=>w.startsWith(x.split(' ')[0])))used.add(i)});break}}}
 if(!out.type)out.type='expense';
 /* konum: kesme işaretli ve -de/-da/-te/-ta ekli özel ad ("Kadıköy'de"); bilinen konumlar da eşleşir */
 for(let i=0;i<origWords.length&&!out.loc;i++){const ow=origWords[i];const m=/^(\p{Lu}[\p{L}\d]*)'(de|da|te|ta|deki|daki)$/u.exec(ow);
  if(m&&!cards.some(c=>wordMatches(fold(ow),fold(c.name).split(/\s+/)[0]))){out.loc=m[1];const fi=words.indexOf(fold(ow));if(fi>=0)used.add(fi);out.found.push(out.loc)}}
 if(!out.loc)for(let i=0;i<origWords.length&&!out.loc;i++){if(used.has(i))continue;const ow=origWords[i];const m=/^(\p{Lu}[\p{L}]{2,}?)(de|da|te|ta|deki|daki)$/u.exec(ow);
  if(!m)continue;const base=fold(m[1]);if(KNOWN.has(base)||FILLER.has(fold(ow))||cards.some(c=>fold(c.name).split(/\s+/).includes(base)))continue;
  out.loc=m[1];used.add(i);out.found.push(out.loc)}
 if(!out.loc){const known=[...new Set((s.tx||[]).map(t=>t.loc).filter(Boolean))];for(const L of known){const f=fold(L);const first=f.split(/\s+/)[0];const idx=words.findIndex((w,i)=>!used.has(i)&&f.length>=3&&(stem(w)===first||(w.startsWith(first)&&/^(de|da|te|ta|deki|daki)$/.test(w.slice(first.length)))));if(idx>=0){out.loc=L;used.add(idx);out.found.push(L);break}}}
 /* açıklama: kalan anlamlı sözcükler (asıl yazımıyla) */
 const rest=[];for(let i=0;i<words.length;i++){if(used.has(i))continue;const w=words[i];if(FILLER.has(w)||CURRENCY.has(w)||FILLER.has(stem(w))||/^\d+$/.test(w))continue;/* ek atıldıysa asıl yazımdan aynı uzunlukta kes (Türkçe harfler korunur) */
  const b=baseWord(w,KNOWN),o=origWords[i]||w,os=stem(o);rest.push(b!==stem(w)?os.slice(0,b.length):os)}
 const meaningful=rest.filter(x=>!GENERIC.has(fold(x)));const desc=(meaningful.length?meaningful:rest).join(' ').replace(/'(tan|ten|dan|den|a|e|ya|ye|la|le)$/i,'').trim();
 if(desc&&out.type!=='payment')out.desc=cap(desc);
 /* kategori: aynı açıklamalı son kayıt; yoksa anahtar sözcük ya da kategori adı */
 if(out.type==='expense'){const key=fold(out.desc||'');
  const last=key&&[...(s.tx||[])].reverse().find(t=>t.type==='expense'&&fold(t.desc||'').trim()===key);
  if(last){if((s.categories||[]).some(c=>c.id===last.catId))out.catId=last.catId;if(!out.source)out.source=last.source==='cash'&&last.acct?'acct:'+last.acct:last.source}
  if(!out.catId){const f=' '+key+' '+free();
   for(const c of s.categories||[]){const n=fold(c.name).split(/[\s&-]+/)[0];if(n.length>=4&&f.includes(' '+n)){out.catId=c.id;break}}
   if(!out.catId)for(const[id,ws]of Object.entries(CAT_WORDS))if(ws.some(x=>f.includes(' '+x))&&(s.categories||[]).some(c=>c.id===id)){out.catId=id;break}}
  if(out.catId)out.found.push((s.categories.find(c=>c.id===out.catId)||{}).name)}
 return out}
