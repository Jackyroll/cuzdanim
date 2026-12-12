import {parseEntry} from '../quick.js';
import {ASSET_TYPES,AUTOK,AUTO_TYPES,CARD_COLORS,GOLD_NAMES,assetKey,assetType,cleanSym,normSym,wkind} from '../config.js';
import {cardDebt,charges,dueOf,nextPayment,paymentTarget,stmtIdx,trackStart} from '../finance/cards.js';
import {acctList,acctOf,cardOf,isAcct,refundPart,transferTargets,txTotal} from '../finance/ledger.js';
import {rateOf} from '../finance/real.js';
import {recName,subFor} from '../finance/recurring.js';
import {state} from '../store.js';
import {dateField,delBtn,openSheet,opt,toast,val} from '../ui/components.js';
import {$,NF,TODAY,esc,fm,fmDate,fmIn,fmMonthName,ic,num,numDec,parseDMY,safeColor,toDMY,todayS} from '../util.js';
import {tradesHTML} from './assets.js';
import {instSelect,resolveInst} from './watch.js';

export function assetFields(a){return`
 <div class="grid2" data-show="asset assetcash"><label class="field"><span>Varlık adı</span><input id="as-name" name="aname" autocomplete="off" value="${esc(a.name||'')}"></label><label class="field" data-show="asset"><span>Kod / sembol</span><input id="as-code" name="acode" maxlength="24" autocomplete="off" autocapitalize="characters" value="${esc(a.code||'')}" placeholder="isteğe bağlı"></label></div>
 <p class="hint" data-auto-hint hidden>Kodu ve miktarı girersen fiyat kendiliğinden gelir ve değer güncellenir (Takip sekmesinde otomatik fiyatlar açık olmalı).</p>
 <div data-show="asset assetcash">${instSelect(a.inst)}</div>
 <div class="grid2" data-show="asset"><label class="field"><span>Miktar / adet</span><input id="as-qty" data-num="dec" name="qty" inputmode="decimal" value="${val(a.qty)}" placeholder="isteğe bağlı"></label><label class="field"><span>Güncel birim fiyat (₺)</span><input id="as-price" data-num="tl" name="price" inputmode="decimal" value="${val(a.price)}" placeholder="isteğe bağlı"></label></div>
 <div class="grid2" data-show="asset assetcash"><label class="field" data-show="asset"><span>Toplam alış maliyeti (₺)</span><input id="as-cost" data-num="tl" name="cost" inputmode="decimal" value="${val(a.cost)}" placeholder="getiri için"></label><label class="field"><span data-lbl-val>Güncel değer (₺)</span><input id="as-val" data-num="tl" name="value" inputmode="decimal" value="${val(a.value)}" placeholder="0,00"></label></div>
 <div class="stack" data-dep hidden style="gap:10px"><div class="grid2"><label class="field"><span>Yıllık brüt faiz (%)</span><input id="as-drate" data-num="dec" name="drate" inputmode="decimal" value="${val(a.drate)}" placeholder="ör. 40"></label>${dateField('as-mat','mat',a.mat,'Vade sonu')}</div>
  <p class="hint">Mevduatta “Toplam alış maliyeti” anaparadır, “Alış tarihi” başlangıç günüdür. Faiz oranı ve başlangıç girilince değer her gün stopaj düşülerek kendiliğinden artar; vade sonunda bildirim gelir.</p></div>
 <p class="hint" data-show="asset">Miktar ve birim fiyatı girersen güncel değer kendiliğinden hesaplanır. Getiri oranı alış maliyetine göre bulunur.</p>`}
export function txForm(id,preset={}){
 const t=state.tx.find(x=>x.id===id)||{type:'expense',amount:'',desc:'',catId:state.categories[0]?.id,source:state.cards[0]?.id||'cash',date:todayS,inst:1,loc:'',...preset};
 const kind=preset.kind||(t.type==='income'?t.catId:state.incomeCats[0]?.id);
 const types=[['expense','Gider'],['income','Gelir / Varlık'],['payment','Kart ödemesi'],['transfer','Aktarım']];
 const isExp=id&&t.type==='expense';const sub=isExp?subFor(t):null;const rec=t.recId?state.recurring.find(r=>r.id===t.recId):null;
 let refundInfo='';if(isExp&&t.refund){const k=cardOf(t.source);const rc=k?charges(k).find(c=>c.refund&&c.t===t):null;const part=refundPart(t);refundInfo=`${part?`${fm(part)} kısmi iade`:'İade edildi'} · ${fmDate(t.refund.date)}${rc?` · ${fm(-rc.amt)} ekstreye alacak yazıldı${rc.cancelled?`, kalan ${rc.cancelled} taksit iptal edildi`:''}`:''}`}
 openSheet(id?'Hareketi düzenle':'Yeni kayıt',`${isExp?`<div class="stack" style="gap:8px;margin-bottom:14px">${t.refund?`<div class="banner" style="background:color-mix(in srgb,var(--good) 13%,var(--surface))"><span>${esc(refundInfo)}</span></div>`:''}<div class="txacts">${t.refund?`<button type="button" class="btn sec" data-a="unrefund" data-id="${esc(id)}">İadeyi geri al</button>`:`<button type="button" class="btn sec" data-a="refund" data-id="${esc(id)}">↩ İade et</button>`}${sub?`<button type="button" class="btn sec" data-a="subForm" data-id="${esc(sub.id)}">↻ Abonelik: ${esc(sub.name)}</button>`:`<button type="button" class="btn sec" data-a="markSub" data-id="${esc(id)}">↻ Abonelik olarak ekle</button>`}</div></div>`:''}
 ${rec?`<div class="banner" style="margin-bottom:14px"><span>Bu kayıt “${esc(recName(rec))}” düzenli gelirinden geldi.</span><button data-a="recForm" data-id="${esc(rec.id)}">Düzenle</button></div>`:''}
 ${id?'':quickBar()}
 <form id="fTx" data-id="${esc(id||'')}" novalidate>
 <div class="seg" role="radiogroup" aria-label="Kayıt türü">${types.map(([k,l])=>`<label><input type="radio" name="type" value="${k}" ${t.type===k?'checked':''}><span>${l}</span></label>`).join('')}</div>
 <label class="field" data-show="income asset assetcash"><span>Tür</span><select id="tx-kind" name="kind"><optgroup label="Gelir">${state.incomeCats.map(c=>opt(c.id,c.name,c.id===kind)).join('')}</optgroup>${id?'':`<optgroup label="Varlık ekle">${ASSET_TYPES.map(a=>opt('a:'+a.id,a.name,'a:'+a.id===kind)).join('')}</optgroup>`}</select></label>
 <label class="field" data-show="expense income payment transfer"><span data-amt-lbl>Tutar (₺)</span><input id="tx-amount" data-num="tl" name="amount" inputmode="decimal" placeholder="0,00" value="${t.amount!==''?fmIn(t.amount):''}"></label>
 <div class="chips" id="pay-chips" data-show="payment"></div><p class="hint" id="pay-target" data-show="payment" style="margin:0"></p>
 ${transferFields(t)}
 <label class="field" data-show="expense income payment transfer"><span>Açıklama</span><input id="tx-desc" name="desc" value="${esc(t.desc)}" list="descs" autocomplete="off"></label>
 <datalist id="descs">${descOptions(t.type)}</datalist>
 ${assetFields({code:preset.acode||''})}
 <p class="hint" data-show="assetcash" style="margin:0">Bugünkü bakiyeyi yaz. Bugüne kadarki hareketler (bugün yatan maaş dahil) bu tutarın içinde sayılır; bundan sonrakiler eklenip düşülür.</p>
 <div class="grid2">${dateField('tx-date','date',t.date,'Tarih','data-show="expense income payment asset transfer"')}
 <label class="field" data-show="expense payment"><span data-lbl>Ödeme aracı</span><select id="tx-source" name="source" data-init="${esc(id?(t.source==='cash'&&t.acct?'acct:'+t.acct:t.source):(preset.source||defaultSrc()))}"></select></label>
 <label class="field" data-show="income payment"><span data-acct-lbl>Hesap</span>${acctList().length?'':'<button type="button" class="link" data-a="addAcct" style="justify-self:start">+ Hesap ekle</button>'}<select id="tx-acct" name="acct">${opt('','Hesaba bağlama',!(id?t.acct:(t.acct??acctList()[0]?.id)))}${acctList().map(a=>opt(a.id,a.name,a.id===(id?t.acct:(t.acct??acctList()[0]?.id)))).join('')}</select></label></div>
 <div class="grid2" data-show="expense"><label class="field"><span>Kategori</span><select id="tx-cat" name="catId">${state.categories.map(c=>opt(c.id,c.name,c.id===t.catId)).join('')}</select></label>
 <label class="field"><span>Taksit</span><select id="tx-inst" name="inst">${[1,2,3,4,5,6,7,8,9,10,11,12,18,24,36].map(n=>opt(n,n===1?'Tek çekim':n+' taksit',+t.inst===n)).join('')}</select></label></div>
 <div class="panel pad stack" id="instbox" style="gap:10px;box-shadow:none" hidden>
  <div class="grid2"><label class="field"><span>Aylık vade farkı (%)</span><input id="tx-rate" data-num="dec" name="rate" inputmode="decimal" placeholder="0" value="${t.rate?fmIn(t.rate):''}"></label>
  <label class="field"><span>Taksitli toplam fiyat (₺)</span><input id="tx-total" name="total" inputmode="decimal" placeholder="peşin fiyatla aynı" value="${+t.total>0?fmIn(t.total):''}"></label></div>
  <p class="hint" id="tx-instcalc"></p>
  <label class="field"><span>Peşin alırsan indirim (%, isteğe bağlı)</span><input id="tx-disc" name="disc" inputmode="decimal" placeholder="ör. 5"></label>
  <div id="tx-cmp" class="realbox" hidden></div></div>
 <div class="field" ${id?'hidden':'data-show="income"'}><label class="chk"><input type="checkbox" name="repeat" id="tx-rep"> Düzenli gelir olarak tekrarla</label>
  <div id="repbox" hidden class="stack" style="gap:6px;margin-top:6px"><select id="tx-freq" name="freq">${opt('monthly','Her ay, bu tarihteki gün',true)}${opt('weekly','Her hafta, bu tarihteki gün',false)}</select><span class="hint">Sonraki yatışlar kendiliğinden Hareketler’e eklenir. Düzenli ödemeler ve gelirler sayfasından değiştirebilirsin.</span></div></div>
 <label class="field" data-show="expense"><span>Konum etiketi</span><input id="tx-loc" name="loc" placeholder="ör. Kadıköy, Moda" value="${esc(t.loc||'')}" list="locs" autocomplete="off"></label>
 <datalist id="locs">${[...new Set(state.tx.map(x=>x.loc).filter(Boolean))].map(d=>`<option value="${esc(d)}">`).join('')}</datalist>
 
 <div class="btnrow"><button class="btn" type="submit">${id?'Kaydet':'Ekle'}</button>${id?delBtn('tx',id):''}</div></form>`);
 syncForm($('#fTx'))}
/* aynı açıklamayla girilen son giderin kategorisini ve ödeme aracını öner (yalnız yeni kayıtta) */
export const descKey=d=>(d||'').trim().toLocaleLowerCase('tr').replace(/ı/g,'i');
export function rememberTx(f,desc){const k=descKey(desc);if(!k||formMode(f)!=='expense')return;
 const last=[...state.tx].reverse().find(x=>x.type==='expense'&&descKey(x.desc)===k);if(!last)return;
 const cat=f.elements.catId;if(cat&&state.categories.some(c=>c.id===last.catId))cat.value=last.catId;
 const src=f.elements.source,want=last.source==='cash'&&last.acct?'acct:'+last.acct:last.source;
 if(src&&[...src.options].some(o=>o.value===want))src.value=want}
/* peşin fiyat, aylık vade farkı ve taksitli toplam birbirinden hesaplanır (basit vade farkı: toplam = peşin × (1 + oran × taksit)) */
export function syncInst(f,src){const box=f.querySelector('#instbox');if(!box)return;const n=+f.inst.value||1;const on=formMode(f)==='expense'&&n>1;box.hidden=!on;
 const lbl=f.querySelector('[data-amt-lbl]');if(lbl)lbl.textContent=on?'Peşin fiyat (₺)':'Tutar (₺)';if(!on)return;
 const P=num(f.amount.value);
 if(src==='total'){const T=num(f.total.value);if(P>0&&T>0)f.rate.value=fmIn(+(((T/P-1)/n)*100).toFixed(3))}
 else if(src&&f.rate.value.trim()!==''){const r=num(f.rate.value);if(P>0)f.total.value=fmIn(+(P*(1+r/100*n)).toFixed(2))}
 const T=num(f.total.value)||P;const c=f.querySelector('#tx-instcalc');
 const date=parseDMY(f.date&&f.date.value)||todayS;const card=cardOf(f.source&&f.source.value);let note='',past=false;
 if(card){const base=stmtIdx(card,date),open=stmtIdx(card,todayS),since=trackStart(card);past=base<open;
  if(since){const pre=Math.min(n,Math.max(0,stmtIdx(card,since)-base));if(pre>0)note=` · Takipten önceki ${pre} taksit ödenmiş sayılır; kalan ${n-pre} taksit (${NF.format(T/n*(n-pre))}) ekstrelere yansır.`}}
 if(c)c.textContent=P>0?`Aylık taksit ${NF.format(T/n)} · vade farkı ${NF.format(Math.max(0,T-P))} (toplamda %${((T/P-1)*100).toLocaleString('tr-TR',{maximumFractionDigits:2})})${note}`:'Önce peşin fiyatı gir.';
 /* taksit mi peşin mi: taksitlerin bugünkü değeri, paranın net mevduat faiziyle beklediği varsayımıyla */
 const cmp=f.querySelector('#tx-cmp');const R=rateOf('TRY');if(!cmp)return;if(!(P>0)||!R||past){cmp.hidden=true;return}
 const disc=Math.min(90,Math.max(0,num(f.disc&&f.disc.value)));const cashCost=P*(1-disc/100);const rm=Math.pow(1+R.net/100,1/12)-1;
 let pv=0;for(let k=1;k<=n;k++)pv+=(T/n)/Math.pow(1+rm,k);const diff=cashCost-pv;cmp.hidden=false;
 cmp.innerHTML=Math.abs(diff)<1?`<b>İkisi de aynı</b><span>Taksitlerin bugünkü değeri peşin fiyatla neredeyse eşit.</span>`
  :`<b>${diff>0?'Taksit daha avantajlı':'Peşin daha avantajlı'}: ~${esc(NF.format(Math.abs(diff)))} fark</b><span>Peşin: <b class="num">${esc(NF.format(cashCost))}</b>${disc?` (%${esc(fmIn(disc))} indirimle)`:''}. Taksitle: ${n} × ${esc(NF.format(T/n))}; paran bu sürede net %${esc(fmIn(+R.net.toFixed(1)))} mevduatta beklerse taksitlerin bugünkü değeri <b class="num">${esc(NF.format(pv))}</b>.</span><span class="small muted">Taksitlerin her ay ödendiği ve paranın o güne kadar faizde durduğu varsayılır.</span>`}
export function assetForm(id){const a=state.assets.find(x=>x.id===id);if(!a)return;
 openSheet('Varlığı düzenle',`<form id="fAsset" data-id="${esc(id)}" novalidate>
 <label class="field"><span>Varlık türü</span><select id="as-kind" name="kind">${ASSET_TYPES.map(x=>opt('a:'+x.id,x.name,x.id===a.type)).join('')}</select></label>
 ${assetFields(a)}
 ${isAcct(a)?`<p class="hint" data-bal-hint>Bu hesabın bakiyesi hareketlerden hesaplanıyor: son düzeltmeden (${fmDate(a.baseDate||todayS)}) bu yana giren ve çıkanlarla şu an <b>${fm(a.value)}</b>. Bankadaki gerçek bakiye farklıysa yukarıya yaz; hesap bundan sonra o tutardan devam eder.</p>`:''}
 ${dateField('as-date','date',a.date,'Alış tarihi','data-show="asset"')}
 <div class="btnrow"><button class="btn" type="submit">Kaydet</button>${delBtn('asset',id)}</div></form>
 ${assetType(a.type).group!=='cash'&&a.type!=='mevduat'?tradesHTML(a):''}`);
 syncForm($('#fAsset'));
 /* alım-satım kaydı varsa adet ve maliyet kayıtlardan hesaplanır: elle değiştirilemez */
 if(a.trades&&a.trades.length)for(const id of['as-qty','as-cost']){const el=$('#'+id);if(el){el.readOnly=true;el.title='Alım-satım kayıtlarından hesaplanır';const h=document.createElement('small');h.className='hint';h.textContent='Alım-satım kayıtlarından hesaplanır';el.after(h)}}}
export function formMode(f){const r=f.querySelector('[name=type]:checked');const type=r?r.value:'income';if(type!=='income')return type;
 const k=f.querySelector('[name=kind]').value;if(k.startsWith('a:'))return assetType(k.slice(2)).group==='cash'?'assetcash':'asset';return'income'}
/* gider: kartlar + hesaplar (bakiyeden düşer) + diğer nakit; kart ödemesi: sadece kartlar */
/* açıklama önerileri yalnız aynı türdeki kayıtlardan (gider formunda "Maaş" ya da "Kart borcu ödemesi" çıkmasın) */
/* aktarım: nereden → nereye (hesaplar ve fiyatı elle girilen yatırımlar) */
function transferFields(t){const list=transferTargets();const lbl=a=>a.name+(isAcct(a)?' (hesap)':' · '+assetType(a.type).name);
 const from=t.from||(list.find(isAcct)||list[0]||{}).id,to=t.to||(list.find(a=>a.id!==from)||{}).id;
 if(list.length<2)return'<p class="hint" data-show="transfer" style="margin:0">Aktarım için en az iki hesap ya da varlık gerekir. Önce Gelir / Varlık’tan hesap ekle.</p>';
 return`<div class="stack" data-show="transfer" style="gap:10px"><label class="field"><span>Nereden</span><select id="tx-from" name="from">${list.map(a=>opt(a.id,lbl(a),a.id===from)).join('')}</select></label>
 <label class="field"><span>Nereye</span><select id="tx-to" name="to">${list.map(a=>opt(a.id,lbl(a),a.id===to)).join('')}</select></label></div>
 <p class="hint" data-show="transfer" style="margin:0">Aktarım harcama ya da gelir sayılmaz. Fona ya da mevduata aktarınca varlığın değeri ve maliyeti artar; geri çekince azalır.</p>`}
/* iade: tamamı ya da bir kısmı (ör. sepetten tek ürün) */
export function refundForm(id){const t=state.tx.find(x=>x.id===id);if(!t)return;const total=txTotal(t);const n=Math.max(1,+t.inst||1);
 openSheet('İade',`<form id="fRefund" data-id="${esc(id)}" class="stack" novalidate><p style="margin:0"><b>${esc(t.desc||'Harcama')}</b> · ${fm(total)}${n>1?` · ${n} taksit`:''}</p>
 <label class="field"><span>İade edilen tutar (₺)</span><input name="amount" inputmode="decimal" autocomplete="off" value="${esc(fmIn(total))}"></label>
 <p class="hint" style="margin:0">Tamamı iade edildiyse olduğu gibi bırak. Sepetten bir ürün döndüyse yalnızca o ürünün tutarını yaz.${n>1?' Tam iadede kalan taksitler iptal olur; kısmi iadede taksitler sürer, iade tutarı ekstreye alacak yazılır.':''}</p>
 ${dateField('rf-date','date',todayS,'İade tarihi')}
 <button class="btn" type="submit">İadeyi kaydet</button></form>`)}
export function descOptions(mode){const type=mode==='payment'?'payment':mode==='expense'?'expense':mode==='transfer'?'transfer':'income';
 return[...new Set(state.tx.filter(x=>x.type===type).map(x=>x.desc).filter(Boolean))].slice(-60).map(d=>`<option value="${esc(d)}">`).join('')}
/* kart ödemesinde hazır tutarlar ve ödemenin hangi ekstreye sayılacağı */
export function payHelp(f){const chips=f.querySelector('#pay-chips'),tg=f.querySelector('#pay-target');if(!chips||formMode(f)!=='payment')return;
 const card=cardOf(f.elements.source&&f.elements.source.value);if(!card){chips.innerHTML='';tg.textContent='';return}
 const np=nextPayment(card),all=cardDebt(card);const opts=[[np.estimate?'Bu dönem':'Ekstre borcu',np.amount],['Asgari',np.min],['Tüm borç',all]].filter(([,v],i,a)=>v>0.5&&a.findIndex(x=>Math.abs(x[1]-v)<0.5)===i);
 chips.innerHTML=opts.map(([l,v])=>`<button type="button" class="chip-b" data-a="payAmt" data-v="${v.toFixed(2)}">${l} ${fm(v)}</button>`).join('');
 const date=parseDMY(f.elements.date&&f.elements.date.value)||todayS;const pt=paymentTarget(card,date);
 tg.textContent=pt.bill?`${fmMonthName(pt.bill.i)} ekstresine ${pt.onTime?'zamanında':'geç'} ödeme · ekstrede kalan ${fm(pt.rest)}${pt.onTime?'':' (son ödeme günü geçtiği için faiz işler)'}`:'Ödenmemiş ekstre yok; bu ödeme açık döneme ön ödeme sayılır ve sonraki ekstreden düşer.'}
export function srcOptions(mode,sel){const cards=state.cards.map(c=>opt(c.id,c.name+(c.last4?' ••'+c.last4:''),sel===c.id)).join('');
 if(mode==='payment')return cards;
 return cards+acctList().map(a=>opt('acct:'+a.id,a.name+' (hesap)',sel==='acct:'+a.id)).join('')+opt('cash','Diğer nakit (bakiyeye yansımaz)',sel==='cash')}
export function defaultSrc(){const l=state.settings.lastSrc;if(l&&(cardOf(l)||(l.startsWith('acct:')&&acctOf(l.slice(5)))||l==='cash'))return l;
 return state.cards[0]?.id||(acctList()[0]?'acct:'+acctList()[0].id:'cash')}
export function syncForm(f){if(!f)return;const mode=formMode(f);
 f.querySelectorAll('[data-show]').forEach(el=>el.hidden=!el.dataset.show.split(' ').includes(mode));
 const isA=mode.startsWith('asset');
 const dl=f.querySelector('[data-lbl-date]');if(dl)dl.textContent=isA?'Alış tarihi (isteğe bağlı)':'Tarih';
 const vl=f.querySelector('[data-lbl-val]');if(vl)vl.textContent=mode==='assetcash'?(f.id==='fAsset'?'Bankadaki gerçek bakiye (₺)':'Bugünkü bakiye (₺)'):'Güncel değer (₺)';
 const bh=f.querySelector('[data-bal-hint]');if(bh)bh.hidden=mode!=='assetcash';
 const k=f.querySelector('[name=kind]');const an=f.querySelector('[name=aname]');if(an&&k&&k.value.startsWith('a:'))an.placeholder=assetType(k.value.slice(2)).ph;
 const aT=k&&k.value.startsWith('a:')?k.value.slice(2):'';const isAuto=mode==='asset'&&AUTO_TYPES.includes(aT);
 const ah=f.querySelector('[data-auto-hint]');if(ah)ah.hidden=!isAuto;
 const ac=f.querySelector('[name=acode]');if(ac)ac.placeholder=isAuto?'ör. '+wkind(AUTOK[aT]).ex:'isteğe bağlı';
 const src=f.querySelector('[name=source]');if(src){const lbl=f.querySelector('[data-lbl]');lbl.textContent=mode==='payment'?'Ödenen kart':'Ödeme aracı';
  const cur=src.value||src.dataset.init||'';src.innerHTML=srcOptions(mode,cur)}
 const dsc=f.querySelector('#descs');if(dsc)dsc.innerHTML=descOptions(mode);
 if(mode==='payment')payHelp(f);
 const al=f.querySelector('[data-acct-lbl]');if(al)al.textContent=mode==='payment'?'Ödendiği hesap':'Yattığı hesap';
 const d=f.querySelector('[name=desc]');if(d)d.placeholder=mode==='payment'?'Kart borcu ödemesi':mode==='income'?'ör. Aralık maaşı':mode==='transfer'?'ör. Fona aktarım':'ör. Kahve Durağı';
 const sub=f.querySelector('button[type=submit]');if(sub&&!f.dataset.id)sub.textContent=isA?'Varlığı ekle':'Ekle';
 const dep=f.querySelector('[data-dep]');if(dep)dep.hidden=!(mode==='asset'&&aT==='mevduat');
 if(f.id==='fTx')syncInst(f)}
export function readAsset(d,mode){const type=d.kind.slice(2);const at=assetType(type);const isInv=mode==='asset';
 const qty=isInv?numDec(d.qty):0;let price=isInv?num(d.price):0;let value=num(d.value);
 const code=isInv?(AUTO_TYPES.includes(type)?(normSym(AUTOK[type],d.acode)||cleanSym(d.acode)):cleanSym(d.acode)):'';
 const key=isInv?assetKey({type,code}):null;const q=key&&state.quotes[key];
 if(!value&&qty&&!price&&q&&q.price!=null)price=q.price;
 if(!value&&qty&&price)value=qty*price;
 const isDep=isInv&&type==='mevduat';const drate=isDep?numDec(d.drate):0;let mat='';
 if(isDep&&d.mat&&d.mat.trim()){mat=parseDMY(d.mat);if(!mat){toast('Vade sonunu gg/aa/yyyy biçiminde gir');return null}}
 if(isDep&&!value&&drate>0&&num(d.cost)>0)value=num(d.cost);
 /* otomatik fiyatlı varlıkta fiyat henüz yoksa: maliyet varsa geçici değer olarak alınır ve "fiyat bekleniyor" işaretlenir; yoksa sorulur */
 let pricePending=false;
 if(!(value>0)&&key&&qty>0){if(num(d.cost)>0){value=num(d.cost);pricePending=true}else{toast('Güncel fiyatı ya da değeri yaz; ya da canlı fiyatları açıp maliyeti gir');return null}}
 if(!(value>0)){toast(isInv?'Güncel değeri gir (ya da miktar ve birim fiyatı)':'Bakiyeyi gir');return null}
 let date='';if(isInv&&d.date&&d.date.trim()){date=parseDMY(d.date);if(!date){toast('Tarihi gg/aa/yyyy biçiminde gir');return null}}
 if(isDep&&drate>0&&!date){toast('Mevduat faizi için başlangıç (alış) tarihini gir');return null}
 const o={type,name:(d.aname||'').trim()||(AUTOK[type]==='altin'&&GOLD_NAMES[code]?GOLD_NAMES[code]:code)||at.name,code,qty,price,cost:isInv?num(d.cost):0,value:Math.round((value||0)*100)/100,date,inst:resolveInst(d),upd:Date.now()};
 if(pricePending)o.pricePending=true;
 if(isDep){o.drate=drate;o.mat=mat;o.matNotified=false}return o}
export function cardForm(id){const c=cardOf(id)||{name:'',bank:'',last4:'',limit:'',cutDay:1,dueOffset:10,since:todayS,openBal:'',color:CARD_COLORS[state.cards.length%CARD_COLORS.length]};
 const color=safeColor(c.color);const offs=[...new Set([5,6,7,8,9,10,11,12,13,14,15,20,25,+c.dueOffset||10])].sort((a,b)=>a-b);
 const mins=[...new Set([20,30,40,...(+c.minPct>0?[+c.minPct]:[])])].sort((a,b)=>a-b);
 openSheet(id?'Kartı düzenle':'Kart ekle',`<form id="fCard" data-id="${esc(id||'')}" novalidate>
 <div class="grid2"><label class="field"><span>Banka</span><input id="c-bank" name="bank" value="${esc(c.bank)}" placeholder="Banka adı"></label><label class="field"><span>Kart adı</span><input id="c-name" name="name" value="${esc(c.name)}" placeholder="ör. Bonus, Maximum"></label></div>
 ${(()=>{const hasDeps=id&&state.cards.some(x=>x.shareWith===id);const roots=state.cards.filter(x=>x.id!==id&&!x.shareWith);
  return`<label class="field"><span>Limit</span><select id="c-share" name="shareWith" ${hasDeps?'disabled':''}>${opt('','Bu kartın kendi limiti var',!c.shareWith)}${roots.map(x=>opt(x.id,`${x.name} ile ortak limit`,c.shareWith===x.id)).join('')}</select></label>${hasDeps?'<p class="hint" style="margin:0">Başka kartlar bu kartın limitini paylaşıyor; bu yüzden bu kart ana kart olarak kalır.</p>':''}`})()}
 <div class="grid2"><label class="field"><span>Son 4 hane</span><input id="c-last4" name="last4" inputmode="numeric" maxlength="4" value="${esc(c.last4)}" placeholder="isteğe bağlı"></label><label class="field" id="c-limitf" ${c.shareWith?'hidden':''}><span>Limit (₺)</span><input id="c-limit" name="limit" inputmode="decimal" data-num="tl" value="${c.limit!==''&&c.limit?fmIn(c.limit):''}"></label></div>
 <label class="field"><span>Hesap kesim günü</span><select id="c-cut" name="cutDay">${Array.from({length:31},(_,i)=>opt(i+1,'Her ayın '+(i+1)+'. günü',(+c.cutDay||1)===i+1)).join('')}</select></label>
 <label class="field"><span>Son ödeme</span><select id="c-due" name="dueOffset">${offs.map(n=>opt(n,'Kesimden '+n+' gün sonra',(+c.dueOffset||10)===n)).join('')}</select><small class="hint" id="c-duehint"></small></label>
 <label class="field"><span>Asgari ödeme oranı</span><select id="c-min" name="minPct">${opt('','Otomatik (limite göre)',!(+c.minPct>0))}${mins.map(n=>opt(n,'%'+n,+c.minPct===n)).join('')}</select><small class="hint">Otomatik: limit 100 bin TL'ye kadar %20, 200 bin TL'ye kadar %30, üstü %40.</small></label>
 <div class="panel pad stack" style="gap:10px;box-shadow:none"><b style="font-size:14px">Takibe başlarken</b>
  ${dateField('c-since','since',trackStart(c)||'','Takip başlangıcı')}
  <p class="hint" style="margin:0">Bu tarihten önceki ekstreler ödenmiş sayılır; devam eden taksitlerin yalnız kalan payları borca eklenir. Geçmiş ekstreleri de izlemek istersen tarihi geriye al.</p>
  <label class="field"><span>Son ekstrenden ödenmemiş tutar (₺)</span><input id="c-openbal" name="openBal" inputmode="decimal" data-num="tl" placeholder="ödediysen boş bırak" value="${+c.openBal>0?fmIn(c.openBal):''}"></label>
  <p class="hint" style="margin:0">Bankanın son kestiği ekstreden henüz ödemediğin tutar. Önce kesim ve son ödeme gününü doğru seç: tutar o ekstrenin son ödeme tarihine göre izlenir.</p></div>
 <div class="field"><span>Kart rengi</span><div class="swatches">${CARD_COLORS.map(col=>`<button type="button" class="sw-b ${col===color?'on':''}" style="background:${col}" data-a="pickCardColor" data-c="${col}" aria-label="Renk ${col}"></button>`).join('')}<input type="color" id="c-color" name="color" value="${color}" aria-label="Özel renk"></div></div>
 <p class="hint">Tam kart numarası istenmez. Sadece tanımak için son 4 haneyi girebilirsin.</p>
 <div class="btnrow"><button class="btn" type="submit">${id?'Kaydet':'Kartı ekle'}</button>${id?delBtn('card',id):''}</div></form>`);
 cardDueHint($('#fCard'))}
/* kart formunda sıradaki son ödeme gününü canlı göster (kesim günü ve gün farkından) */
export function cardDueHint(f){const h=f&&f.querySelector('#c-duehint');if(!h)return;const c={cutDay:+f.elements.cutDay.value||1,dueOffset:+f.elements.dueOffset.value||10};
 const open=stmtIdx(c,todayS);const d=dueOf(c,open-1)>=TODAY?dueOf(c,open-1):dueOf(c,open);h.textContent=`Sıradaki son ödeme günü: ${fmDate(d)}`}

/* ---------- hızlı kayıt: "324 lira kahve, Bonus'tan, Kadıköy'de" ----------
   Cümle cihazda ayrıştırılır (quick.js) ve formu doldurur; kullanıcı kontrol edip Ekle'ye basar. */
export const voiceSupported=()=>typeof window!=='undefined'&&!!(window.SpeechRecognition||window.webkitSpeechRecognition);
function quickBar(){return`<div class="quick"><input id="q-text" autocomplete="off" enterkeyhint="go" placeholder="Söyle ya da yaz: 324 lira kahve Bonus'tan" aria-label="Hızlı kayıt cümlesi">
 <button type="button" class="iconbtn mic" data-a="voice" aria-label="Sesle söyle" aria-pressed="false">${ic('mic',2)}</button></div><p class="hint" id="q-heard" hidden></p>`}
export function applyQuick(text){const f=$('#fTx');if(!f||!String(text||'').trim())return;const r=parseEntry(text);
 const radio=f.querySelector(`[name=type][value="${r.type}"]`);if(radio)radio.checked=true;
 if(r.type==='income'&&r.kind&&f.elements.kind)f.elements.kind.value=r.kind;
 syncForm(f);
 const set=(name,v)=>{const el=f.elements.namedItem(name);if(el&&v!=null&&v!=='')el.value=v};
 if(r.amount)set('amount',fmIn(r.amount));set('desc',r.desc);set('loc',r.loc);
 if(r.date){set('date',toDMY(r.date));const p=f.querySelector('input[data-for="tx-date"]');if(p)p.value=r.date}
 if(r.catId)set('catId',r.catId);
 if(r.source){if(r.type==='income'){if(r.source.startsWith('acct:'))set('acct',r.source.slice(5))}
  else{const src=f.elements.source;if(src&&[...src.options].some(o=>o.value===r.source))src.value=r.source}}
 if(r.inst){set('inst',String(r.inst));syncInst(f,'inst')}
 if(r.type==='payment')payHelp(f);
 const h=$('#q-heard');const parts=[r.amount?fm(r.amount):null,r.type==='income'?'gelir':r.type==='payment'?'kart ödemesi':null,...r.found.filter(x=>x&&x!=='tutar')].filter(Boolean);
 if(h){h.hidden=false;h.textContent=r.amount?`Anladığım: ${parts.join(' · ')}. Doğruysa Ekle'ye bas; değilse alanları düzelt.`:'Tutarı anlayamadım; "324 lira kahve" gibi söyle ya da tutarı aşağıya yaz.'}
 if(r.amount){const b=f.querySelector('button[type=submit]');if(b)b.focus({preventScroll:true})}}
/* ses tanıma: telefonun kendi hizmetiyle (Android'de Google, iPhone'da Apple) yazıya çevrilir */
let rec=null;
export function toggleVoice(){const btn=$('#sheet [data-a="voice"]'),inp=$('#q-text');if(!inp)return;
 if(rec){rec.stop();return}
 const SR=window.SpeechRecognition||window.webkitSpeechRecognition;
 if(!SR){toast('Bu tarayıcı sesle yazmayı desteklemiyor; klavyedeki mikrofonla söyleyebilirsin');inp.focus();return}
 rec=new SR();rec.lang='tr-TR';rec.interimResults=true;rec.continuous=false;rec.maxAlternatives=1;
 const ph=inp.placeholder;inp.placeholder='Dinliyorum…';if(btn){btn.classList.add('on');btn.setAttribute('aria-pressed','true')}
 let final='';
 rec.onresult=e=>{let t='';for(const x of e.results)t+=x[0].transcript;inp.value=t;if(e.results[e.results.length-1].isFinal)final=t};
 rec.onerror=e=>{toast(e.error==='not-allowed'||e.error==='service-not-allowed'?'Mikrofon izni verilmedi; tarayıcı ayarlarından izin ver':e.error==='no-speech'?'Ses duyulmadı, tekrar dene':'Ses tanınamadı, tekrar dene')};
 rec.onend=()=>{rec=null;inp.placeholder=ph;if(btn){btn.classList.remove('on');btn.setAttribute('aria-pressed','false')}if(final||inp.value)applyQuick(final||inp.value)};
 try{rec.start()}catch(err){rec=null;toast('Mikrofon başlatılamadı')}}
