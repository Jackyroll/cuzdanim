import {calendarItems} from '../ics.js';
import {bioAvailable,bioEnabled,isOpen} from '../vault.js';
import {ACCENTS,BGS,RATES_AT,RULES_AT,SPREAD_DEF} from '../config.js';
import {rules} from '../finance/cards.js';
import {feeOf} from '../finance/positions.js';
import {curName} from '../finance/real.js';
import {state} from '../store.js';
import {openSheet,opt} from '../ui/components.js';
import {colorPicker} from '../ui/theme.js';
import {$,esc,fm0,fmDate,fmIn,fmTime,ic,safeColor} from '../util.js';

export function ratesEditor(){const r=state.settings.rates||{};
 const inp=(c,f,l)=>`<label><span>${l}</span><input inputmode="decimal" data-rate="${esc(c)}" data-f="${f}" value="${fmIn(r[c][f]??0)}"></label>`;
 return`<div class="field"><span>Faiz ve enflasyon oranları (yıllık %)</span><div class="stack" style="gap:12px">${Object.keys(r).map(c=>`<div class="ratebox"><b>${esc(curName(c))}</b><div class="rategrid">${inp(c,'dep','Mevduat (brüt)')}${inp(c,'tax','Stopaj')}${inp(c,'inf','Enflasyon (son 12 ay)')}${inp(c,'exp','Beklenen (12 ay)')}${inp(c,'rate',c==='TRY'?'TCMB faizi':'Merkez bankası')}</div></div>`).join('')}
 <div class="raterow add"><input id="rate-new" maxlength="3" placeholder="Kod, ör. CHF" autocomplete="off" autocapitalize="characters"><button class="btn sec" type="button" data-a="addRate">+ Para birimi</button></div></div>
 <span class="hint">Hazır değerler ${fmDate(state.settings.ratesAt||RATES_AT)} tarihli. TL mevduat faizi bankaların 32 günlük ortanca faizi, stopaj 6 aya kadar vadeli TL mevduatta %17,5. Döviz mevduatı Türkiye’deki bankaların tipik faizi, stopajı %25. Hesaplarda bankada eline geçen net faiz kullanılır; merkez bankası faizi sadece bilgi için.</span>
 ${state.settings.ratesEdited?'<button class="btn sec" type="button" data-a="resetRates">Hazır değerlere dön</button>':''}</div>`}
export function rulesEditor(){const R=rules(),S=state.settings;
 const lim=v=>v==null?'üstü':'≤ '+fm0(v);
 const inp=(path,v,l)=>`<label><span>${l}</span><input inputmode="decimal" data-rule="${path}" value="${fmIn(v??0)}"></label>`;
 return`<div class="field"><span>Kart ve kredi kuralları</span><div class="stack" style="gap:12px">
 <div class="ratebox"><b>Kredi kartı aylık faizi (%)</b>${R.card.map((t,i)=>`<div class="rategrid g3"><label><span>Borç ≤</span><input inputmode="decimal" data-rule="card.${i}.upTo" value="${t.upTo==null?'':fmIn(t.upTo)}" placeholder="${i?'üstü':''}" ${t.upTo==null?'disabled':''}></label>${inp(`card.${i}.akdi`,t.akdi,'Akdi')}${inp(`card.${i}.gec`,t.gec,'Gecikme')}</div>`).join('')}</div>
 <div class="ratebox"><b>Asgari ödeme (kart limitine göre)</b><div class="rategrid">${R.minPay.map((t,i)=>`<label><span>Limit ${lim(t.upTo)}</span><input inputmode="decimal" data-rule="minPay.${i}.pct" value="${fmIn(t.pct)}"></label>`).join('')}</div></div>
 <div class="ratebox"><b>Faize eklenen vergiler (%)</b><div class="rategrid">${inp('kkdf',R.kkdf,'KKDF')}${inp('bsmv',R.bsmv,'BSMV')}</div></div></div>
 <span class="hint">${S.rulesEdited?`Bu değerleri sen düzenledin (${fmDate(S.rulesAt||RULES_AT)}).`:`Hazır değerler ${fmDate(RULES_AT)} tarihli TCMB ve BDDK kurallarıdır.`} Mevzuat değişirse buradan güncelle; ekstre faizi, asgari ödeme ve kredi taksiti hesapları bu değerleri kullanır.</span>
 ${S.rulesEdited?'<button class="btn sec" type="button" data-a="resetRules">Hazır değerlere dön</button>':''}</div>`}
export function catEditor(list,title){return`<div class="field"><span>${title}</span><div class="stack" style="gap:8px">${state[list].map(c=>`<div class="catrow"><input type="color" value="${safeColor(c.color)}" data-list="${list}" data-cat="${esc(c.id)}" data-f="color" aria-label="${esc(c.name)} rengi"><input type="text" value="${esc(c.name)}" data-list="${list}" data-cat="${esc(c.id)}" data-f="name" aria-label="Kategori adı"><button class="iconbtn" data-a="delCat" data-list="${list}" data-id="${esc(c.id)}" aria-label="${esc(c.name)} sil">${ic('close')}</button></div>`).join('')}</div>
 <button class="btn sec" data-a="addCat" data-list="${list}" type="button" style="margin-top:6px">+ Kategori ekle</button></div>`}
/* Ayarlar katlanır bölümlerden oluşur; açık bölümler yeniden çizimde açık kalır */
export const openSecs=new Set();
export const sec=(k,title,body)=>`<details class="sset" data-sec="${k}" ${openSecs.has(k)?'open':''}><summary>${title}</summary><div class="stack">${body}</div></details>`;
/* takvime aktarma seçenekleri */
export function icsSheet(){const ios=/iPad|iPhone|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
 const n=calendarItems().length;
 openSheet('Takvime aktar',`<form id="fIcs" class="stack" novalidate>
 <p style="margin:0">Önümüzdeki 12 ayın ödeme günleri tek bir takvim dosyası olarak iner. Her olay bir gün önce sabah 09:00’da hatırlatır.</p>
 <label class="chk"><input type="checkbox" name="cards" checked> Kart son ödeme günleri</label>
 <label class="chk"><input type="checkbox" name="loans" checked> Kredi taksitleri ve borçlar</label>
 <label class="chk"><input type="checkbox" name="subs" checked> Abonelik yenilemeleri</label>
 <label class="chk"><input type="checkbox" name="amounts" checked> Tutarları da yaz</label>
 <p class="hint" style="margin:0">Takvim uygulaman (iCloud, Google) olayları kendi sunucusunda şifresiz saklar. Kart adlarının ve tutarların orada görünmesini istemiyorsan <b>Tutarları da yaz</b>’ı kapat. Tutarlar bugünkü veriyle yazılır; kartın ya da kredin değişince yeniden aktar.</p>
 <button class="btn" type="submit"${n?'':' disabled'}>${n?'Takvim dosyasını indir':'Aktarılacak ödeme yok'}</button>
 <p class="small muted" style="margin:0">${ios?'İndirince açılan pencerede <b>Tümünü ekle</b>’ye dokun.':'İnen dosyaya dokun ve Takvim uygulamasıyla aç. Google Takvim telefonda dosya açmıyorsa bilgisayardan calendar.google.com › Ayarlar › İçe aktar ile ekle.'}</p></form>`)}
export function settingsSheet(){const s=state.settings;const sc=$('.sheet')?.scrollTop||0;
 openSheet('Ayarlar',`<div class="stack">
 ${sec('security','Güvenlik',`<p class="hint" style="margin:0">Verilerin bu cihazda ana şifrenle şifrelenmiş olarak durur. Şifren hiçbir yere gönderilmez ve kaydedilmez; unutursan veriler kurtarılamaz.</p>
 <label class="field"><span>Otomatik kilit</span><select id="s-lock">${[1,5,15,30,60].map(n=>opt(n,n+' dakika işlem yapılmazsa',(+s.lockMin||5)===n)).join('')}</select></label>
 <div class="btnrow"><button class="btn sec" data-a="lockNow">Şimdi kilitle</button><button class="btn sec" data-a="pwForm">Ana şifreyi değiştir</button></div>
 ${isOpen()&&bioAvailable()?`<div class="field"><span>Parmak izi / Face ID</span><div class="note" style="padding:0"><span>${bioEnabled()?'Açık: kasayı parmak izin ya da yüzünle açabilirsin. Ana şifren yine çalışır; yedek dosyaları ana şifreyle açılır.':'Kasayı her seferinde ana şifre yazmadan, telefonun parmak izi ya da yüz tanımasıyla aç. Ana şifren yedek yol olarak kalır.'}</span>
  <button class="btn sec" data-sa="${bioEnabled()?'bioOff':'bioOn'}">${bioEnabled()?'Parmak izi ile açmayı kapat':'Parmak izi / Face ID ile açmayı kur'}</button></div></div>`:''}`)}
 ${sec('data','Yedek ve veri',`<div class="field"><span>Şifreli yedek</span><div class="note" style="padding:0">
  <span>Yedek dosyası da ana şifrenle şifrelenir; açmak için aynı şifre gerekir. Dosyayı bulutuna ya da e-postana koyabilirsin, şifren olmadan okunamaz.</span>
  <span class="small">${s.lastExport?`Son yedek: ${fmTime(s.lastExport)}`:'Henüz yedek almadın.'}</span>
  <div class="btnrow"><button class="btn" data-a="exportBk">Şifreli yedek indir</button></div>
  <label class="field"><span>Yedekten geri yükle (.cuzdan ya da eski sürümün .json yedeği)</span><input type="file" id="bkfile" accept=".cuzdan,.json,.txt,application/json,text/plain"></label>
  <button class="link" data-a="legacyImport" style="align-self:flex-start">Eski sürümden metin olarak aktar ›</button></div></div>
 <div class="field"><span>Takvime aktar</span><div class="note" style="padding:0"><span>Kart son ödeme günlerini, kredi taksitlerini ve abonelik yenilemelerini telefonunun takvimine ekle; bir gün önce hatırlatır.</span>
  <div class="btnrow"><button class="btn sec" data-a="icsSheet">📅 Ödeme günlerini takvime aktar</button></div></div></div>
 <div class="field"><span>Telefon değiştiriyorum</span><ol class="small" style="margin:0;padding-left:20px;line-height:1.6"><li>Bu cihazda <b>Şifreli yedek indir</b>e dokun ve dosyayı bulutuna ya da e-postana koy.</li><li>Yeni telefonda Cüzdanım’ı aç; ilk ekranda <b>Yedekten geri yükle</b>yi seç ve dosyayı göster.</li><li>Yedeği aldığın zamanki ana şifreni gir. Sonra yeni telefonda uygulamayı ana ekrana ekle.</li></ol></div>
 <div class="btnrow">${state.sample&&isOpen()?'<button class="btn sec" data-a="clearSample">Örnek verileri temizle</button>':''}<button class="btn danger" data-sa="wipeSheet">Tüm verileri sil</button></div>`)}
 ${sec('px','Canlı fiyatlar ve bildirimler',`<div class="field"><span>Canlı fiyatlar</span><div class="note" style="padding:0">${state.px.on?`<span>Açık. Döviz: Avrupa Merkez Bankası (Frankfurter), kripto ve altın: Binance. Uygulama açıkken dakikada bir yenilenir.</span><button class="btn sec" data-a="pxOff">Canlı fiyatları kapat</button>`:`<span>Kapalı. Açınca yalnızca takip ettiğin sembollerin adı fiyat sunucularına gider.</span><button class="btn sec" data-a="pxOn">Canlı fiyatları aç</button>`}</div></div>
 <div class="field"><span>Bildirimler</span><div class="note" style="padding:0"><span>Stop loss, kâr al ve likidasyon uyarıları uygulamanın içinde, zil simgesinde görünür. Fiyatlar yalnızca uygulama açıkken kontrol edilir.</span>${'Notification'in window?`<button class="btn sec" data-a="webNotify">${s.webNotify&&Notification.permission==='granted'?'Cihaz bildirimlerini kapat':'Cihaz bildirimlerini aç'}</button>`:''}<button class="btn sec" data-a="testNotify">Deneme bildirimi gönder</button></div></div>`)}
 ${sec('cats','Kategoriler, bankalar ve uygulamalar',`${catEditor('categories','Gider kategorileri')}
 ${catEditor('incomeCats','Gelir kategorileri')}
 ${catEditor('insts','Banka ve uygulamalar')}`)}
 ${sec('look','Görünüm',`<div class="field"><span>Tema</span><div class="seg">${[['system','Sistem'],['light','Açık'],['dark','Koyu'],['custom','Özel']].map(([k,l])=>`<label><input type="radio" name="theme" value="${k}" data-a="theme" ${s.theme===k?'checked':''}><span>${l}</span></label>`).join('')}</div></div>
 <div class="panel pad stack" style="gap:14px;box-shadow:none">
 ${colorPicker('bg','Arka plan rengi (Özel tema)',BGS)}
 <p class="hint">Arka planı seçince yüzeyler, çizgiler ve yazı rengi buna göre otomatik ayarlanır. Koyu bir renk seçersen koyu, açık bir renk seçersen açık tema olur.</p></div>
 <div class="panel pad" style="box-shadow:none">${colorPicker('accent','Vurgu rengi',ACCENTS)}</div>`)}
 ${sec('calc','Gelişmiş: oranlar ve hesap ayarları',`<div class="grid2"><label class="field"><span>Küçük harcama eşiği (₺)</span><input id="s-small" inputmode="decimal" value="${s.small}"></label><label class="field"><span>Tekrar analizi süresi</span><select id="s-window">${[7,10,14,21,30,60,90].map(n=>opt(n,'Son '+n+' gün',+s.window===n)).join('')}</select></label></div>
 ${ratesEditor()}
 ${rulesEditor()}
 <div class="field"><span>Bozdurma farkı (%)</span><div class="rategrid">${[['doviz','Döviz'],['altin','Altın'],['gumus','Gümüş'],['kripto','Kripto'],['hisse','BIST hisse'],['yabanci','Yabancı hisse']].map(([k,l])=>`<label><span>${l}</span><input inputmode="decimal" data-spread="${k}" value="${fmIn((state.settings.spreads||{})[k]??SPREAD_DEF[k])}"></label>`).join('')}</div>
  <span class="hint">Elindekini hemen satsan banka ya da aracı kurumun alış-satış farkı ve komisyonu yüzünden kabaca bu kadar eksik alırsın. Varlık listesinde “bozdursan” tutarı buna göre hesaplanır.</span></div>
 <label class="field"><span>Futures bakım teminatı oranı (%)</span><input id="s-mmr" inputmode="decimal" data-num="dec" value="${fmIn(state.settings.mmr==null?0.5:state.settings.mmr)}"><small class="hint">Tahmini likidasyon fiyatı bu oran kadar erken hesaplanır; borsanın oranına bak.</small></label>
 <div class="field"><span>Pozisyon işlem ücreti (%, işlem başına)</span><div class="rategrid">${[['futures','Futures'],['spot','Spot']].map(([k,l])=>`<label><span>${l}</span><input inputmode="decimal" data-fee="${k}" value="${fmIn(feeOf(k))}"></label>`).join('')}</div></div>
`)}
 ${s.ignored.length?`<button class="btn sec" data-a="resetIgnored">Gizlenen önerileri geri getir (${s.ignored.length})</button>`:''}
</div>`);
 const sh=$('.sheet');if(sh)sh.scrollTop=sc}
export function legacySheet(){openSheet('Eski sürümden aktar',`<div class="stack"><p class="small muted" style="margin:0">Cüzdanım’ın Claude üzerindeki eski sürümünde Ayarlar › Yedek ve veri › “Elle yedek al” ekranındaki metni kopyalayıp buraya yapıştır. Veriler bu cihazda şifrelenerek saklanır.</p>
 <label class="field"><span>Yedek metni</span><textarea id="bk" autocomplete="off" spellcheck="false"></textarea></label>
 <button class="btn" data-a="restore">Aktar</button></div>`)}
