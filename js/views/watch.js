import {commit,render} from '../app.js';
import {AUTO_KINDS,GOLD_NAMES,INST_COLORS,MARKETS,UNIT_DEF,WKINDS,assetKey,normSym,priceNum,wkind} from '../config.js';
import {instOf,totals} from '../finance/ledger.js';
import {feeOf,posCalc} from '../finance/positions.js';
import {pxBusy,pxChanged,pxErr} from '../prices.js';
import {save,state,ui} from '../store.js';
import {assetItem,chgPill,dateField,delBtn,instPill,openSheet,opt,toast,topbar,val} from '../ui/components.js';
import {$,MASK,NF,esc,fmDate,fmIn,fmNative,fmQ,fmTime,fmU,hid,ic,num,numDec,pct,todayS,uid} from '../util.js';

export function posItem(p){const c=posCalc(p);const long=c.dir>0;const inst=instOf(p.inst);
 const meta=[`Giriş ${fmU(p.entry,c.unit)}`];if(c.px!=null)meta.push(`${p.status==='closed'?'Çıkış':'Şimdi'} ${fmU(c.px,c.unit)}`);
 const tags=[];if(p.sl)tags.push(`<span class="lvl sl">SL ${fmU(p.sl,c.unit)}</span>`);if(p.tp)tags.push(`<span class="lvl tp">TP ${fmU(p.tp,c.unit)}</span>`);
 if(inst)tags.push(instPill(inst));
 const hit=p.hit||{};const flag=p.status==='closed'?'<span class="pill">Kapandı</span>':hit.sl?'<span class="pill bad">Stop loss’a geldi</span>':hit.tp?'<span class="pill good">Kâr al’a geldi</span>':hit.liq?'<span class="pill bad">Likidasyona yakın</span>':'';
 const pnl=c.pnl==null?'<span class="muted">—</span>':hid()?MASK:fmU(c.pnl,c.unit,true);
 return`<button class="item" data-a="posDetail" data-id="${esc(p.id)}"><span class="ic" style="background:${wkind(p.kind).color}">${esc(p.sym.replace(/^.*:/,'').slice(0,4))}</span><div><div class="t">${esc(p.sym)} <span class="lvl">${MARKETS[p.market]}${c.fut?` · ${long?'Long':'Short'} ${c.lev}x`:''}</span></div><div class="m">${meta.join(' · ')}</div>${tags.length?`<div class="m" style="margin-top:4px">${tags.join('')}</div>`:''}${flag?`<div style="margin-top:4px">${flag}</div>`:''}</div><div class="a num ${c.pnl>0?'pos':c.pnl<0?'neg':''}">${pnl}${c.roe!=null?`<div>${chgPill(c.roe)}</div>`:''}</div></button>`}
export function positionsHTML(){const open=state.positions.filter(p=>p.status==='open');const closed=state.positions.filter(p=>p.status==='closed');
 let tl=0,has=false,expo=0,marg=0,slSum=0,noSl=0;for(const p of open){const c=posCalc(p);if(c.pnlTL!=null){tl+=c.pnlTL;has=true}expo+=c.sizeTL||0;marg+=c.marginTL||0;if(c.slLossTL!=null)slSum+=c.slLossTL;else noSl++}
 const nw=totals().net;const H=v=>hid()?MASK:v;
 let h=open.length?`<div class="banner" style="background:color-mix(in srgb,var(--bad) 13%,var(--surface))"><span><b>Fiyatlar dakikada bir yenilenir</b> ve yalnızca uygulama açıkken kontrol edilir. Stop loss uyarıları emir değildir; kaldıraçlı işlemlerde stop emrini mutlaka borsada ver.</span></div>`:'';
 h+=`<div class="panel pad"><div class="kv"><span>Açık pozisyon</span><strong class="num">${open.length}</strong><span>Kâr/zarar (ücret düşülmüş)</span><strong class="num ${tl>=0?'pos':'neg'}">${has?H((tl>=0?'+':'−')+NF.format(Math.abs(tl))):'—'}</strong>
 ${open.length?`<span>Pozisyon büyüklüğü</span><strong class="num">${H(NF.format(expo))}</strong><span>Teminat</span><strong class="num">${H(NF.format(marg))}</strong>
 <span>Büyüklük / net varlık</span><strong class="num ${nw>0&&expo/nw>.5?'neg':''}">${nw>0?'%'+Math.round(expo/nw*100):'—'}</strong>
 <span>Tüm SL’ler tetiklenirse</span><strong class="num ${slSum<0?'neg':''}">${H((slSum<0?'−':'+')+NF.format(Math.abs(slSum)))}${nw>0&&slSum<0?` <small>(net varlığın %${(Math.abs(slSum)/nw*100).toFixed(1)}’i)</small>`:''}</strong>`:''}</div>
 ${noSl?`<p class="hint" style="margin:8px 0 0;color:var(--bad)">${noSl} pozisyonda stop loss yok; zarar sınırsız büyüyebilir.</p>`:''}</div>`;
 h+=`<div class="panel list">${open.length?open.map(posItem).join(''):'<div class="empty">Açık pozisyon yok. Sağ üstteki + ile spot veya futures pozisyonu ekle.</div>'}</div>`;
 if(closed.length)h+=`<div class="sec-h"><h2>Kapanan pozisyonlar</h2></div><div class="panel list">${closed.slice().reverse().slice(0,20).map(posItem).join('')}</div>`;
 return h+`<p class="hint">Kâr/zarar, açılış ve kapanış için tahmini işlem ücreti düşülerek hesaplanır (futures %${fmIn(feeOf('futures'))}, spot %${fmIn(feeOf('spot'))}; Ayarlar’dan değiştirilebilir). Futures fonlama ücretleri dahil değildir. Kripto fiyatları Binance’in spot fiyatıdır; işlem yaptığın borsadaki fiyattan biraz farklı olabilir.</p>`}
export function instSelect(sel){return`<div class="field"><label for="i-sel">Kurum / uygulama</label><select id="i-sel" name="instId">${opt('','Seçilmedi',!sel)}${state.insts.map(i=>opt(i.id,i.name,i.id===sel)).join('')}${opt('__new','+ Yeni kurum ekle…',false)}</select><input id="i-new" name="instNew" placeholder="Kurum ya da uygulama adı" autocomplete="off" hidden style="margin-top:6px"></div>`}
export function resolveInst(d){if(d.instId!=='__new')return d.instId||'';const name=(d.instNew||'').trim().slice(0,40);if(!name)return'';
 const ex=state.insts.find(i=>i.name.toLocaleLowerCase('tr-TR')===name.toLocaleLowerCase('tr-TR'));if(ex)return ex.id;
 const i={id:'i'+uid(),name,color:INST_COLORS[state.insts.length%INST_COLORS.length]};state.insts.push(i);return i.id}
export function posForm(id,preset={}){const p=state.positions.find(x=>x.id===id)||{market:'futures',side:'long',kind:'kripto',sym:'',entry:'',qty:'',margin:'',lev:10,sl:'',tp:'',inst:'',date:todayS,note:'',...preset};
 openSheet(id?'Pozisyonu düzenle':'Yeni pozisyon',`<form id="fPos" data-id="${esc(id||'')}" novalidate>
 <div class="seg" role="radiogroup" aria-label="Piyasa">${[['spot','Spot'],['futures','Futures']].map(([k,l])=>`<label><input type="radio" name="market" value="${k}" ${p.market===k?'checked':''}><span>${l}</span></label>`).join('')}</div>
 <div class="seg" role="radiogroup" aria-label="Yön" data-show="futures">${[['long','Long'],['short','Short']].map(([k,l])=>`<label><input type="radio" name="side" value="${k}" ${p.side===k?'checked':''}><span>${l}</span></label>`).join('')}</div>
 <div class="grid2"><label class="field"><span>Tür</span><select id="p-kind" name="kind">${WKINDS.map(k=>opt(k.id,k.name,k.id===p.kind)).join('')}</select></label><label class="field"><span>Sembol</span><input id="p-sym" name="sym" value="${esc(p.sym)}" autocapitalize="characters" autocomplete="off"></label></div>
 <div class="grid2"><label class="field"><span data-ul="Giriş fiyatı">Giriş fiyatı</span><input id="p-entry" data-num="px" name="entry" inputmode="decimal" value="${val(p.entry)}"></label>
  <label class="field" data-show="spot"><span>Miktar (adet)</span><input id="p-qty" data-num="dec" name="qty" inputmode="decimal" value="${val(p.qty)}"></label>
  <label class="field" data-show="futures"><span data-ul="Teminat">Teminat</span><input id="p-margin" data-num="tl" name="margin" inputmode="decimal" value="${val(p.margin)}"></label>
  <label class="field" data-show="futures"><span>Kaldıraç (x)</span><input id="p-lev" name="lev" inputmode="numeric" value="${esc(p.lev||10)}"></label></div>
 <p class="hint" id="p-calc"></p>
 <div class="grid2"><label class="field"><span data-ul="Stop loss">Stop loss</span><input id="p-sl" data-num="px" name="sl" inputmode="decimal" value="${val(p.sl)}" placeholder="isteğe bağlı"></label><label class="field"><span data-ul="Kâr al (TP)">Kâr al (TP)</span><input id="p-tp" data-num="px" name="tp" inputmode="decimal" value="${val(p.tp)}" placeholder="isteğe bağlı"></label></div>
 <div class="grid2">${instSelect(p.inst)}${dateField('p-date','date',p.date,'Açılış tarihi')}</div>
 <label class="field"><span>Not</span><input id="p-note" name="note" value="${esc(p.note||'')}" autocomplete="off" placeholder="isteğe bağlı"></label>
 <div class="btnrow"><button class="btn" type="submit">${id?'Kaydet':'Pozisyonu ekle'}</button>${id?delBtn('pos',id):''}</div></form>`);
 syncPosForm()}
export function syncPosForm(){const f=$('#fPos');if(!f)return;const market=f.querySelector('[name=market]:checked').value;
 f.querySelectorAll('[data-show]').forEach(el=>el.hidden=el.dataset.show!==market);
 const kind=f.kind.value;const sym=normSym(kind,f.sym.value);f.sym.placeholder='ör. '+wkind(kind).ex;
 const q=state.quotes[kind+':'+sym];const unit=(q&&q.cur)||UNIT_DEF[kind]||'TRY';const us=unit==='TRY'?'₺':unit==='USD'?'$':unit;
 f.querySelectorAll('[data-ul]').forEach(el=>el.textContent=`${el.dataset.ul} (${us})`);
 const px=v=>priceNum(kind,v);const entry=px(f.entry.value);const calc=$('#p-calc');let t='';
 if(market==='futures'){const lev=Math.max(1,Math.round(numDec(f.lev.value))||1),m=num(f.margin.value),side=f.querySelector('[name=side]:checked').value;
  if(entry>0&&m>0){const size=m*lev;const liq=lev>1?(side==='short'?entry*(1+1/lev):entry*(1-1/lev)):null;t=`Pozisyon büyüklüğü ${fmU(size,unit)} · ≈ ${(size/entry).toLocaleString('tr-TR',{maximumFractionDigits:6})} adet${liq?` · tahmini likidasyon ${fmU(liq,unit)}`:''}`}}
 else{const qn=num(f.qty.value);if(entry>0&&qn>0)t=`Maliyet ${fmU(entry*qn,unit)}`}
 if(q&&q.native!=null)t+=(t?' · ':'')+`Güncel fiyat ${fmU(q.native,unit)}`;
 if(calc)calc.textContent=t}
export function posDetail(id){const p=state.positions.find(x=>x.id===id);if(!p)return;const c=posCalc(p);const long=c.dir>0;const inst=instOf(p.inst);
 const d=v=>v==null?'':` (${pct(Math.round(v*100)/100)})`;const H=v=>hid()?MASK:v;
 const rows=[['Piyasa',MARKETS[p.market]+(c.fut?` · ${long?'Long':'Short'} · ${c.lev}x`:'')],['Giriş fiyatı',fmU(p.entry,c.unit)],[p.status==='closed'?'Çıkış fiyatı':'Güncel fiyat',c.px!=null?fmU(c.px,c.unit):'Henüz yok'],
  ['Miktar',c.qty.toLocaleString('tr-TR',{maximumFractionDigits:6})+' adet'],[c.fut?'Teminat':'Maliyet',H(fmU(c.margin,c.unit))],c.fut?['Pozisyon büyüklüğü',H(fmU(c.size,c.unit))]:null,
  ['Kâr / zarar',c.pnl!=null?H(fmU(c.pnl,c.unit,true)+(c.pnlTL!=null&&c.unit!=='TRY'?' ≈ '+NF.format(c.pnlTL):'')):'—'],['Getiri (teminata göre)',c.roe!=null?pct(Math.round(c.roe*100)/100):'—'],
  c.liq?['Tahmini likidasyon',fmU(c.liq,c.unit)+d(c.dLiq)]:null,p.sl?['Stop loss',fmU(p.sl,c.unit)+d(c.dSl)]:null,p.tp?['Kâr al',fmU(p.tp,c.unit)+d(c.dTp)]:null,
  inst?['Kurum',inst.name]:null,['Açılış',fmDate(p.date)],p.status==='closed'&&p.exitDate?['Kapanış',fmDate(p.exitDate)]:null,p.note?['Not',p.note]:null].filter(Boolean);
 openSheet(`${p.sym} pozisyonu`,`<div class="stack"><div class="kv">${rows.map(([a,b])=>`<span>${esc(a)}</span><strong class="num">${esc(b)}</strong>`).join('')}</div>
 ${c.liq?'<p class="hint">Likidasyon fiyatı izole teminat varsayımıyla, bakım teminatı ve fonlama ücretleri hariç yaklaşık hesaplanır. Kesin değer için kurumunun uygulamasına bak.</p>':''}
 ${p.status==='open'?`<form id="fClose" data-id="${esc(p.id)}" novalidate><div class="grid2"><label class="field"><span>Çıkış fiyatı</span><input id="cl-price" data-num="px" name="exit" inputmode="decimal" value="${c.live!=null?fmIn(+c.live.toFixed(6)):''}"></label>${dateField('cl-date','date',todayS,'Kapanış tarihi')}</div><div class="btnrow"><button class="btn" type="submit">Pozisyonu kapat</button><button type="button" class="btn sec" data-a="posForm" data-id="${esc(p.id)}">Düzenle</button></div></form>`:''}
 <div class="btnrow">${delBtn('pos',p.id)}</div></div>`)}
/* ---------- takip sekmesi ---------- */
export function pxStatusHTML(){
 if(!state.px.on)return`<div class="panel note"><b>Canlı fiyatları aç</b><span>Döviz kurları Avrupa Merkez Bankası’ndan (günlük), kripto ve altın Binance’ten gelir. Hesap ya da anahtar gerekmez. Bu sunuculara yalnızca fiyatını istediğin sembollerin adı gider, hiçbir kişisel verin gönderilmez. BIST hisseleri ve fonlar için ücretsiz açık kaynak olmadığından onları Varlıklarım’dan elle güncellersin.</span><button class="btn" data-a="pxOn">Canlı fiyatları aç</button></div>`;
 if(pxErr&&!pxErr.partial)return`<div class="panel note"><b style="color:var(--bad)">${esc(pxErr.msg)}</b>${state.px.at?`<span>Gösterilen fiyatlar ${fmTime(state.px.at)} tarihli.</span>`:''}<button class="btn sec" data-a="pxRefresh">Yeniden dene</button></div>`;
 return`<div class="panel pxbar"><div><span class="dot ${pxBusy?'busy':''}"></span><span>${pxBusy?'Güncelleniyor…':state.px.at?'Son güncelleme '+fmTime(state.px.at):'Fiyatlar bekleniyor…'}${pxErr&&pxErr.partial?` · <span class="neg">bulunamadı: ${esc(pxErr.partial.join(', '))}</span>`:''}</span></div><button class="link" data-a="pxRefresh" ${pxBusy?'disabled':''}>Yenile</button></div>`}
export function watchItem(w){const k=wkind(w.kind);const q=state.quotes[w.kind+':'+w.sym];const name=q&&q.name&&q.name!==w.sym?q.name:k.name;
 let since='';if(q&&q.price!=null&&w.addedPrice){const d=(q.price/w.addedPrice-1)*100;since=`<small>eklediğinden beri ${pct(Math.round(d*100)/100)}</small>`}
 const price=!AUTO_KINDS.has(w.kind)?'<span class="muted">otomatik fiyat yok</span>':q?(q.price==null?'<span class="muted">Bulunamadı</span>':fmQ(q.price)):'<span class="muted">—</span>';
 return`<button class="item" data-a="watchDetail" data-id="${esc(w.id)}"><span class="ic" style="background:${k.color}">${esc(w.sym.replace(/^.*:/,'').slice(0,4))}</span><div><div class="t">${esc(w.sym)}</div><div class="m">${esc(name)}</div></div><div class="a num">${price}${q&&q.chg!=null?`<div>${chgPill(q.chg)}</div>`:''}${since}</div></button>`}
export function watchListHTML(){const list=state.watch;
 const held=state.assets.filter(a=>{const k=assetKey(a);return k&&AUTO_KINDS.has(k.split(':')[0])&&!list.some(w=>w.kind+':'+w.sym===k)});
 let h=`<div class="panel list">${list.length?list.map(watchItem).join(''):`<div class="empty">${held.length?'Elindeki döviz, altın ve kriptoların fiyatı aşağıda kendiliğinden güncellenir. Başka bir sembolü izlemek için sağ üstteki + ile ekle.':'Takip listen boş. Sağ üstteki + ile döviz, kripto ya da altın ekle.'}</div>`}</div>`;
 if(held.length)h+=`<div class="sec-h"><h2>Elindekiler</h2></div><div class="panel list">${held.map(assetItem).join('')}</div>`;
 const quick=[['doviz','USD'],['doviz','EUR'],['altin','GRAM'],['altin','CEYREK'],['kripto','BTC'],['kripto','ETH']].filter(([k,s])=>!list.some(w=>w.kind===k&&w.sym===s));
 if(quick.length)h+=`<div class="sec-h"><h2>Hızlı ekle</h2></div><div class="qadd">${quick.map(([k,s])=>`<button class="chip-b" data-a="quickWatch" data-k="${k}" data-s="${s}">+ ${GOLD_NAMES[s]||s}</button>`).join('')}</div>`;
 return h+`<p class="hint">Altın fiyatı ons altının dolar fiyatından hesaplanır; çeyrek, yarım ve tam altında saf altın gramı esas alınır, kuyumcu işçiliği dahil değildir. Kripto fiyatları USDT paritesinden TL’ye çevrilir.</p>`}
export function vWatch(){const tab=ui.wtab||'list';
 const plus=tab==='list'?`<button class="iconbtn" data-a="watchForm" aria-label="Takibe ekle">${ic('plus')}</button>`:tab==='pos'?`<button class="iconbtn" data-a="posForm" aria-label="Pozisyon ekle">${ic('plus')}</button>`:'';
 let h=topbar('Takip',plus)+`<div class="stack"><div class="tabs" role="tablist">${[['list','Takip listesi'],['pos','Pozisyonlar']].map(([k,l])=>`<button class="${tab===k?'on':''}" data-a="wtab" data-v="${k}" role="tab" aria-selected="${tab===k}">${l}</button>`).join('')}</div>`+pxStatusHTML();
 h+=tab==='pos'?positionsHTML():watchListHTML();
 return h+`</div>`}
export function watchForm(){openSheet('Takibe ekle',`<form id="fWatch" novalidate>
 <label class="field"><span>Tür</span><select id="w-kind" name="kind">${WKINDS.map(k=>opt(k.id,k.name,false)).join('')}</select></label>
 <label class="field"><span>Sembol / kod</span><input id="w-sym" name="sym" autocomplete="off" autocapitalize="characters" placeholder="${WKINDS[0].ex}"></label>
 <p class="hint" id="w-hint">${esc(WKINDS[0].hint)}</p>
 <button class="btn" type="submit">Takibe al</button></form>`)}
export function addWatch(kind,sym){const s=normSym(kind,sym);if(!s){toast(kind==='altin'?'GRAM, CEYREK, YARIM, TAM, CUMHURIYET veya ONS yaz':'Bir sembol gir');return false}
 if(state.watch.some(w=>w.kind===kind&&w.sym===s)){toast(s+' zaten takipte');return false}
 state.watch.push({id:uid(),kind,sym:s,at:todayS,addedPrice:null});commit(s+' takibe alındı');pxChanged();return true}
export function watchDetail(id){const w=state.watch.find(x=>x.id===id);if(!w)return;const k=wkind(w.kind);const q=state.quotes[w.kind+':'+w.sym]||{};
 const rows=[['Tür',k.name],['Fiyat',q.price!=null?fmQ(q.price,w.kind):'Henüz yok'],
  q.native!=null&&q.cur&&q.cur!=='TRY'?['Yerel fiyat',fmNative(q.native,q.cur)]:null,
  ['Günlük değişim',q.chg!=null?pct(Math.round(q.chg*100)/100):'—'],
  ['Takibe alındı',fmDate(w.at)+(w.addedPrice?' · '+fmQ(w.addedPrice,w.kind):'')],
  q.at?['Güncelleme',fmTime(q.at)]:null].filter(Boolean);
 openSheet(w.sym,`<div class="stack">${q.name?`<p class="small muted" style="margin:0">${esc(q.name)}</p>`:''}<div class="kv">${rows.map(([a,b])=>`<span>${esc(a)}</span><strong class="num">${esc(b)}</strong>`).join('')}</div>
 <div class="btnrow">${true?`<button class="btn" data-a="watchToAsset" data-id="${esc(w.id)}">Portföyüme ekle</button>`:''}<button class="btn sec" data-a="watchToPos" data-id="${esc(w.id)}">Pozisyon aç</button><button class="btn danger" data-a="del" data-k="watch" data-id="${esc(w.id)}">Takipten çıkar</button></div></div>`)}
export function alertsSheet(){const list=state.alerts;
 openSheet('Bildirimler',`<div class="stack">${list.length?`<div class="panel list">${list.map(a=>`<div class="alert ${a.read?'':'unread'}"><span class="dot ${esc(a.type)}"></span><div><b>${esc(a.title)}</b>${hid()?'':`<div class="small muted">${esc(a.body||'')}</div>`}<div class="small muted">${fmTime(a.at)}</div></div></div>`).join('')}</div><button class="btn sec" data-a="clearAlerts">Tümünü temizle</button>`:'<div class="empty">Henüz bildirim yok. Pozisyonlarına stop loss ya da kâr al eklediğinde, fiyat bu seviyelere gelince burada uyarı görürsün.</div>'}</div>`);
 if(list.some(a=>!a.read)){list.forEach(a=>a.read=true);save();render()}}
