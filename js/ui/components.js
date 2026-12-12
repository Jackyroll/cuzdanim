import {nextPayment} from '../finance/cards.js';
import {isOpen,weakPassword} from '../vault.js';
import {assetKey,assetType,qtyUnit} from '../config.js';
import {acctOf,assetRet,cardOf,catOf,incOf,instOf,refundPart,srcName,txTotal} from '../finance/ledger.js';
import {assetReal,sellValue,spreadOf,staleDays} from '../finance/real.js';
import {subFor} from '../finance/recurring.js';
import {backupDue,state,storageOK,ui} from '../store.js';
import {$,MASK,NF0,TODAY,esc,fc,fm,fm0,fmDate,fmIn,fmMonth,hid,ic,pct,pd,rel,safeColor,toDMY} from '../util.js';

/* ---------- görünümler ---------- */
export function topbar(title,extra=''){const n=state.alerts.filter(a=>!a.read).length;return`<header class="topbar"><h1>${title}</h1><div style="display:flex;gap:8px">${extra}<button class="iconbtn bellbtn" data-a="alerts" aria-label="Bildirimler${n?', '+n+' okunmamış':''}">${ic('bell',1.8)}${n?`<span class="badge">${n>9?'9+':n}</span>`:''}</button><button class="iconbtn" data-a="settings" aria-label="Ayarlar">${ic('gear',1.8)}</button></div></header>`}
export function monthbar(){return`<div class="monthbar"><button data-a="month" data-d="-1" aria-label="Önceki ay">‹</button><b>${fmMonth(ui.month)}</b><button data-a="month" data-d="1" aria-label="Sonraki ay">›</button></div>`}
/* ekranın üstündeki uyarı bantları: en önemlisi önce */
export function sampleBanner(){let h='';const B=(txt,btn='')=>`<div class="banner"><span>${txt}</span>${btn}</div>`;
 if(!isOpen())return B('Deneme modundasın: örnek verilerle geziniyorsun, hiçbir şey kaydedilmiyor.','<button data-lk="leaveDemo">Kendi kasamı oluştur</button>');
 if(state.sample)h+=B('Şu an örnek veriler görüyorsun. Kendi kartlarını girmeden önce temizle.','<button data-a="clearSample">Örnekleri temizle</button>');
 /* son ödemesi 3 gün içinde ya da geçmiş kart ekstresi */
 const soon=state.cards.map(c=>({c,np:nextPayment(c)})).filter(x=>!x.np.estimate&&x.np.amount>0.5&&(x.np.late||(x.np.due-TODAY)/864e5<=3)).sort((p,q)=>p.np.due-q.np.due)[0];
 if(soon){const d=Math.round((soon.np.due-TODAY)/864e5);
  h+=B(`<b>${esc(soon.c.name)}</b>: ${soon.np.late?'son ödeme günü geçti, ödenmeyen kısma faiz işliyor':d===0?'son ödeme bugün':d===1?'son ödeme yarın':'son ödemeye '+d+' gün kaldı'} · ${fm(soon.np.amount)}`,`<button data-a="openCard" data-id="${esc(soon.c.id)}">Ekstreyi gör</button>`)}
 if(iosNotInstalled())h+=B('Ana ekrana ekle: Safari, ana ekrana eklenmemiş sitelerin verisini 7 gün kullanılmazsa silebilir. Paylaş › Ana Ekrana Ekle.');
 if(!state.sample&&backupDue(state)){const last=+state.settings.lastExport||0,days=Math.floor((Date.now()-last)/864e5);
  h+=B(`${last?`Son şifreli yedeğin ${days} gün önce.`:'Henüz yedek almadın.'} Sunucu olmadığı için verinin tek güvencesi bu dosya.`,'<button data-a="exportBk">Yedek indir</button>')}
 if(weakPassword())h+=B('Ana şifren artık önerilen kurala uymuyor; yedek dosyan için daha güçlü bir şifre seç.','<button data-a="pwForm">Şifreyi değiştir</button>');
 if(!storageOK)h+=B('Son değişiklikler bu cihaza kaydedilemedi. Ayarlar › Yedek ve veri bölümünden şifreli yedek indir.');
 return h}
/* iPhone/iPad'de ana ekrana eklenmeden Safari'de mi açık? (7 gün kuralı yalnız orada geçerli) */
export function iosNotInstalled(){try{const ios=/iP(hone|ad|od)/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
 return ios&&!(window.matchMedia&&matchMedia('(display-mode: standalone)').matches)&&!navigator.standalone}catch(e){return false}}
export const eyeBtn=()=>`<button class="eye" data-a="hide" aria-pressed="${hid()}" aria-label="${hid()?'Tutarları göster':'Tutarları gizle'}">${ic(hid()?'eyeoff':'eye',1.8)}</button>`;
export function txItem(t,extra){
 if(extra&&extra.refund){const n=Math.max(1,+t.inst||1);const info=extra.partial?(n>1?'Kısmi iade · taksitler sürüyor':'Kısmi iade'):n>1?`Taksitli işlem iadesi${extra.cancelled?` · kalan ${extra.cancelled} taksit iptal edildi`:''}`:'İade';
  return`<button class="item" data-a="editTx" data-id="${esc(t.id)}"><span class="ic" style="background:var(--good)">↩</span><div><div class="t">İade · ${esc(t.desc||catOf(t.catId).name)}</div><div class="m">${info}</div></div><div class="a num pos">+${fm(-extra.amt)}<small>${fmDate(t.refund.date)}</small></div></button>`}
 let color,letter,title=t.desc||'',meta=[],amt,sign='';
 if(t.type==='income'){const c=incOf(t.catId);color=c.color;letter=c.name.charAt(0);title=title||c.name;meta.push(esc(c.name));if(acctOf(t.acct))meta.push('→ '+esc(acctOf(t.acct).name));if(t.recId)meta.push('<span class="pill">Düzenli</span>');sign='+';amt=t.amount}
 else if(t.type==='transfer'){const nm=id=>{const a=state.assets.find(x=>x.id===id);return a?a.name:'silinmiş varlık'};color='var(--accent)';letter='⇄';title=title||'Aktarım';meta.push(`${esc(nm(t.from))} → ${esc(nm(t.to))}`);amt=t.amount}
 else if(t.type==='loanpay'){color='var(--bad)';letter='%';title=title||'Kredi taksiti';meta.push('Kredi taksiti');if(acctOf(t.acct))meta.push(esc(acctOf(t.acct).name));amt=t.amount;sign='−'}
 else if(t.type==='payment'){const c=cardOf(t.source);color=c?c.color:'#555';letter='₺';title=title||'Kart ödemesi';meta.push((c?esc(c.name):'Kart')+' ödemesi');amt=t.amount}
 else{const c=catOf(t.catId);color=c.color;letter=(c.name||'?').charAt(0);meta.push(esc(c.name));meta.push(esc(srcName(t)));amt=extra?extra.amt:txTotal(t);sign='−'}
 if(t.inst>1&&t.type==='expense')meta.push(`<span class="pill acc">${extra?`Taksit ${extra.k+1}/${extra.n}`:`${t.inst} taksit`}</span>`);
 if(t.type==='expense'&&!extra&&+t.total>+t.amount)meta.push(`vade farkı ${fm(t.total-t.amount)}`);
 if(t.type==='expense'&&subFor(t))meta.push('<span class="pill acc">Abonelik</span>');
 if(t.refund&&!extra)meta.push(refundPart(t)?`<span class="pill good">${fm(refundPart(t))} iade</span>`:'<span class="pill good">İade edildi</span>');
 const loc=t.loc?`<span class="loc">${ic('pin')}${esc(t.loc)}</span>`:'';
 return`<button class="item" data-a="editTx" data-id="${esc(t.id)}"><span class="ic" style="background:${safeColor(color)}">${esc(letter)}</span><div><div class="t">${esc(title)}</div><div class="m">${meta.join(' · ')}</div>${loc?`<div class="m">${loc}</div>`:''}</div><div class="a num ${t.type==='income'?'pos':''}"><span class="${t.refund&&!extra?'strike':''}">${sign}${fm(amt)}</span>${extra||t.inst>1?`<small>${extra?fmDate(t.date):'Toplam'}</small>`:''}</div></button>`}
export const chgPill=v=>v==null?'':`<span class="chg ${v>0.004?'up':v<-0.004?'down':'flat'}">${v>0.004?'▲ ':v<-0.004?'▼ ':''}%${Math.abs(v).toLocaleString('tr-TR',{minimumFractionDigits:2,maximumFractionDigits:2})}</span>`;
export function assetItem(a){const at=assetType(a.type);const r=assetRet(a);const meta=[esc(at.name)];
 const q=assetKey(a)&&state.quotes[assetKey(a)];const ins=instOf(a.inst);if(ins)meta.push(instPill(ins));
 if(q&&q.chg!=null)meta.push('bugün '+chgPill(q.chg));
 if(a.qty)meta.push(a.qty.toLocaleString('tr-TR',{maximumFractionDigits:8})+' '+esc(qtyUnit(a)));
 if(a.pricePending)meta.push('<span class="pill warn">fiyat bekleniyor</span>');
 else if(q&&q.at&&Date.now()-q.at>6*36e5)meta.push(`<span class="pill warn">fiyat ${rel(q.at)}</span>`);
 if(a.date&&r!==null&&!(a.trades&&a.trades.length)){const days=(TODAY-pd(a.date))/864e5;if(days>=30&&a.cost>0&&a.value>0){const an=(Math.pow(a.value/a.cost,365/days)-1)*100;meta.push('yıllık ~'+pct(Math.round(an*10)/10))}}
 if(a.type==='mevduat'&&a.drate>0)meta.push(`%${fmIn(a.drate)} brüt${a.mat?` · vade ${fmDate(a.mat)}`:''}`);
 if(a.realized)meta.push(`gerçekleşen <span class="${a.realized>=0?'pos':'neg'}">${hid()?MASK:(a.realized>=0?'+':'−')+NF0.format(Math.abs(a.realized))}</span>`);
 const sp=spreadOf(a);if(sp>0&&a.value>0)meta.push(`bozdursan ~${fm0(sellValue(a))}`);
 const sd=staleDays(a);if(sd!=null&&sd>14)meta.push(`<span class="pill warn">${sd} gün önce güncellendi</span>`);
 return`<button class="item" data-a="assetForm" data-id="${esc(a.id)}"><span class="ic" style="background:${safeColor(at.color)}">${esc((a.code||at.abbr).slice(0,4))}</span><div><div class="t">${esc(a.name||at.name)}</div><div class="m">${meta.join(' · ')}</div></div><div class="a num">${fm(a.value)}${r!==null?`<small class="${r>=0?'pos':'neg'}">${pct(Math.round(r*100)/100)}</small>`:''}${(()=>{const rr=assetReal(a);return rr==null?(r!==null&&!a.date?'<small class="rl">reel için alış tarihi gir</small>':''):`<small class="rl ${rr>=0?'pos':'neg'}">reel ${pct(Math.round(rr*10)/10)}</small>`})()}</div></button>`}
export function donut(rows,total){
 const R=52,C=2*Math.PI*R;let off=0;let segs='';
 for(const r of rows){const len=total?r.v/total*C:0;segs+=`<circle r="${R}" cx="66" cy="66" fill="none" stroke="${safeColor(r.color)}" stroke-width="20" stroke-dasharray="${Math.max(0,len-1.5)} ${C}" stroke-dashoffset="${-off}" transform="rotate(-90 66 66)"/>`;off+=len}
 return`<svg width="132" height="132" viewBox="0 0 132 132" role="img" aria-label="Kategori dağılımı"><circle r="${R}" cx="66" cy="66" fill="none" stroke="var(--surface-2)" stroke-width="20"/>${segs}<text x="66" y="62" text-anchor="middle" font-size="11" fill="var(--muted)" font-family="Inter,sans-serif">Toplam</text><text x="66" y="80" text-anchor="middle" font-size="14" font-weight="600" fill="var(--fg)" font-family="Sora,sans-serif">${fc(total)}</text></svg>`}
export const instPill=i=>`<span class="ipill"><i style="background:${safeColor(i.color)}"></i>${esc(i.name)}</span>`;
/* ---------- formlar ---------- */
/* ---------- alt sayfa (form) ----------
   Açılınca arka plan inert olur (Tab dışarı kaçmaz), yeni kayıtta tutar alanı odaklanır, kapanınca odak açan düğmeye döner.
   Android geri tuşu için geçmişe bir kayıt eklenir; geri tuşu alt sayfayı kapatır. */
let opener=null,skipPop=false;
const setInert=on=>{for(const el of[document.getElementById('app'),document.querySelector('.nav')])if(el)el.inert=on};
export const sheetOpen=()=>!!$('#sheet').innerHTML;
export function openSheet(title,body){const was=sheetOpen();if(!was)opener=document.activeElement;
 $('#sheet').innerHTML=`<div class="scrim" data-a="scrim"><div class="sheet" role="dialog" aria-modal="true" aria-label="${esc(title)}" tabindex="-1"><div class="grab"></div><div class="sheet-h"><h2>${esc(title)}</h2><button class="iconbtn" data-a="closeSheet" aria-label="Kapat">${ic('close')}</button></div>${body}</div></div>`;
 setInert(true);
 const sh=$('#sheet .sheet'),f=sh.querySelector('form');const amt=f&&f.id==='fTx'&&!f.dataset.id?f.querySelector('#tx-amount'):null;
 (amt||sh).focus({preventScroll:true});
 if(!was&&!(history.state&&history.state.sheet))history.pushState({...(history.state||{}),sheet:true},'')}
let closedAt=0;
export const sheetClosedAt=()=>closedAt;
export function closeSheet(fromPop){closedAt=Date.now();if(!sheetOpen())return;$('#sheet').innerHTML='';setInert(false);
 if(opener&&document.contains(opener))opener.focus({preventScroll:true});opener=null;
 if(!fromPop&&history.state&&history.state.sheet){skipPop=true;history.back()}}
/* geri tuşu: önce açık alt sayfayı kapatır; yoksa ekranın kendi geri davranışı (onBack) çalışır */
let backFn=()=>false;
export const onBack=fn=>{backFn=fn};
if(typeof window!=='undefined'&&window.addEventListener)window.addEventListener('popstate',()=>{
 if(skipPop){skipPop=false;if(sheetOpen())history.pushState({...(history.state||{}),sheet:true},'');return}
 if(sheetOpen()){closeSheet(true);return}
 backFn()});
export const opt=(v,l,sel)=>`<option value="${esc(v)}" ${sel?'selected':''}>${esc(l)}</option>`;
export const delBtn=(a,id)=>`<button type="button" class="btn danger" data-a="del" data-k="${a}" data-id="${esc(id)}">Sil</button>`;
export const val=n=>n!==''&&n!=null&&n!==0?fmIn(n):'';
export function dateField(id,name,v,label,attrs=''){return`<div class="field" ${attrs}><label for="${id}" data-lbl-date>${label}</label><div class="datebox"><input id="${id}" name="${name}" data-date inputmode="numeric" placeholder="gg/aa/yyyy" maxlength="10" autocomplete="off" value="${toDMY(v)}"><span class="cal" title="Takvimden seç">${ic('cal',1.8)}<input type="date" tabindex="-1" aria-label="Takvimden tarih seç" data-for="${id}" value="${v||''}"></span></div></div>`}
/* "Silindi · Geri al": 8 sn açık kalır; başka bir bildirim ya da kayıt gelince kapanır (geri alma eski veriyi yazmasın) */
export function undoToast(m,onUndo,ms=8000){toast(m);const t=document.querySelector('.toast');if(!t)return;t.classList.add('undo');t.removeAttribute('aria-hidden');
 const b=document.createElement('button');b.type='button';b.className='undo-b';b.textContent='Geri al';
 b.addEventListener('click',e=>{e.stopPropagation();t.remove();onUndo()});t.appendChild(b);const live=document.getElementById('live');if(live)setTimeout(()=>{live.textContent=m+'. Geri almak için Geri al düğmesine dokun.'},40);
 setTimeout(()=>t.remove(),ms)}
export function toast(m){document.querySelectorAll('.toast').forEach(x=>x.remove());const t=document.createElement('div');t.className='toast';t.textContent=m;t.setAttribute('aria-hidden','true');document.body.appendChild(t);setTimeout(()=>{if(!t.classList.contains('undo'))t.remove()},2600);
 /* ekran okuyucu için kalıcı canlı bölge */
 const live=document.getElementById('live');if(live){live.textContent='';setTimeout(()=>{live.textContent=m},30)}}
