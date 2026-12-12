import {RULES_AT} from '../config.js';
import {buildStatements,cardDebt,limitInfo,minPaySim,nextPayment,statement} from '../finance/cards.js';
import {cardOf,catOf,portions,totals,txTotal} from '../finance/ledger.js';
import {state,ui} from '../store.js';
import {sampleBanner,topbar,txItem} from '../ui/components.js';
import {TODAY,esc,fc,fm,fm0,fmDate,fmIn,fmMonS,fmMonthName,ic,mIdx,safeColor,shade,ymd} from '../util.js';

export function vInstallments(){
 const P=portions().filter(p=>p.n>1);const cur=mIdx(TODAY);
 const active={};for(const p of P){if(p.m<cur)continue;(active[p.t.id]=active[p.t.id]||{t:p.t,left:0,cnt:0}).left+=p.amt;active[p.t.id].cnt++}
 const list=Object.values(active).sort((a,b)=>b.left-a.left);
 const months=[0,1,2,3,4,5].map(k=>({m:cur+k,v:P.filter(p=>p.m===cur+k).reduce((a,p)=>a+p.amt,0)}));const max=Math.max(1,...months.map(x=>x.v));
 const totalLeft=list.reduce((a,x)=>a+x.left,0);
 let h=`<header class="topbar"><button class="back" data-a="go" data-v="home">${ic('back')}Özet</button></header><div class="stack"><h1 style="font-size:22px">Taksitlerim</h1>
 <div class="panel pad"><div class="kv"><span>Kalan toplam taksit borcu</span><strong class="num">${fm(totalLeft)}</strong><span>Aktif taksitli alım</span><strong class="num">${list.length}</strong></div>
 <div class="bars" aria-label="Önümüzdeki 6 ayın taksit yükü">${months.map((x,i)=>`<div class="col ${i===0?'cur':''}"><em class="num">${x.v?fc(x.v):''}</em><i style="height:${(x.v/max*80).toFixed(1)}%"></i><span>${fmMonS(x.m)}</span></div>`).join('')}</div></div>
 <div class="panel list">`;
 h+=list.length?list.map(x=>{const t=x.t;const k=cardOf(t.source);const paidN=t.inst-x.cnt;return`<button class="item" data-a="editTx" data-id="${esc(t.id)}"><span class="ic" style="background:${safeColor(catOf(t.catId).color)}">${esc(catOf(t.catId).name.charAt(0))}</span><div><div class="t">${esc(t.desc)}</div><div class="m">${k?esc(k.name):'Nakit'} · <span class="pill acc">${paidN}/${t.inst} geçti</span> · aylık ${fm0(txTotal(t)/t.inst)}</div><div class="bar" style="margin-top:6px"><i style="width:${(paidN/t.inst*100).toFixed(0)}%"></i></div></div><div class="a num">${fm(x.left)}<small>${x.cnt} taksit kaldı</small></div></button>`}).join(''):'<div class="empty">Aktif taksitin yok.</div>';
 return h+`</div></div>`}
export function ccVisual(c,tag='div'){const L=limitInfo(c);const avail=L.avail;
 return`<${tag} class="cc" ${tag==='button'?`data-a="openCard" data-id="${esc(c.id)}"`:''} style="background:linear-gradient(135deg,${safeColor(c.color)},${shade(safeColor(c.color),-.45)})"><div class="top"><div><div class="bank">${esc(c.bank||'Banka')}</div><div class="nm">${esc(c.name)}</div></div><span class="chip"></span></div><div class="no">${c.last4?'•••• •••• •••• '+esc(c.last4):'••••'}</div><div class="bot"><div><span>Kullanılabilir limit${L.shared?' (ortak)':''}</span><strong class="num">${fm(avail)}</strong></div><div style="text-align:right"><span>Kesim</span><strong>Her ayın ${+c.cutDay||1}. günü</strong></div></div></${tag}>`}
export function vCards(){
 if(ui.card&&cardOf(ui.card))return vCardDetail(cardOf(ui.card));
 const T=totals();
 let h=topbar('Kartlarım',`<button class="iconbtn" data-a="cardForm" aria-label="Kart ekle">${ic('plus')}</button>`)+`<div class="stack">`+sampleBanner();
 if(state.cards.length)h+=`<div class="panel pad"><div class="kv"><span>Toplam limit</span><strong class="num">${fm(T.lim)}</strong><span>Toplam borç</span><strong class="num">${fm(T.debt)}</strong><span>Kullanılabilir</span><strong class="num pos">${fm(T.avail)}</strong></div></div>`;
 if(!state.cards.length)h+=`<div class="panel empty">Henüz kart eklemedin. Kart adını, limitini ve ekstre kesim gününü girerek başla.<br><br><button class="btn" data-a="cardForm">Kart ekle</button></div>`;
 for(const c of state.cards){const np=nextPayment(c);const due=np.amount>0.5;
  h+=`<div class="cardrow">${ccVisual(c,'button')}<div class="panel cardsum"><div><span>${np.estimate?'Bu dönem (tahmini)':'Ekstre borcu'}</span><strong class="num">${fm0(np.amount)}</strong></div><div><span>Asgari</span><strong class="num">${due?fm0(np.min):'—'}</strong></div><div><span>${np.late?'Son ödeme geçti':'Son ödeme'}</span><strong class="${np.late?'neg':''}">${due?fmDate(np.due):'Borç yok'}</strong></div></div></div>`}
 return h+`</div>`}
export function vCardDetail(c){
 const b=buildStatements(c);const open=b.open;const keys=Object.keys(b.map).map(Number);const maxI=Math.max(open+1,...keys);const minI=Math.min(open-1,...keys);
 const from=Math.max(minI,open-11);const idxs=[];for(let i=from;i<=maxI;i++)idxs.push(i);
 const np=nextPayment(c);
 if(ui.stmt===null||ui.stmt<from||ui.stmt>maxI)ui.stmt=!np.estimate?np.i:open;
 const st=statement(c,ui.stmt);const debt=cardDebt(c);const L=limitInfo(c);const used=L.used;const yr=TODAY.getFullYear();
 /* sekme adı: "Kasım" (başka yılsa "Kasım 2025"); açık dönem "Dönem içi"; ödenmemiş geçmiş ekstrede kırmızı nokta, ödenmişte ✓ */
 const label=i=>{if(i===open)return'Dönem içi';const m=fmMonthName(i)+(Math.floor(i/12)!==yr?' '+Math.floor(i/12):'');const x=b.map[i];
  const mark=i<open&&x?(x.left>0.5?' <i class="dot" aria-label="ödenmedi"></i>':x.owed>0.5?' <span aria-label="ödendi">✓</span>':''):'';return m+mark};
 let h=`<header class="topbar"><button class="back" data-a="closeCard">${ic('back')}Kartlar</button><button class="link" data-a="cardForm" data-id="${esc(c.id)}">Kartı düzenle</button></header><div class="stack">`;
 h+=ccVisual(c);
 h+=`<div class="panel pad stack" style="gap:10px"><div class="label">Sıradaki ödeme</div>${np.amount>0.5?`<div style="display:flex;justify-content:space-between;align-items:baseline;gap:8px"><strong class="num" style="font-family:var(--f-display);font-size:24px">${fm(np.amount)}</strong><span class="${np.late?'neg':''}">${np.late?'son ödeme günü geçti':fmDate(np.due)}</span></div><div class="small muted">${np.estimate?'Bu dönemin şimdiye kadarki tahmini; kesimde kesinleşir. ':''}Asgari ${fm(np.min)}${np.late?' · ödenmeyen kısma faiz işliyor':''}</div>`:`<div class="small muted">Şu an ödenecek borç yok.</div>`}</div>`;
 h+=`<div class="panel pad stack" style="gap:8px"><div style="display:flex;justify-content:space-between"><span class="label">Limit kullanımı</span><span class="small num">%${Math.round(used*100)}</span></div><div class="bar ${used>.85?'bad':used>.6?'warn':''}"><i style="width:${Math.min(100,used*100)}%"></i></div><div class="kv"><span>${L.shared?`Ortak limit (${L.cards.length} kart)`:'Kart limiti'}</span><strong class="num">${fm(L.limit)}</strong><span>Bu kartın borcu (taksitler dahil)</span><strong class="num">${fm(debt)}</strong>${L.shared?`<span>Ortak limitteki toplam borç</span><strong class="num">${fm(L.debt)}</strong>`:''}</div>${L.shared?`<p class="hint" style="margin:0">Limiti paylaşan kartlar: ${L.cards.map(x=>esc(x.name)).join(', ')}</p>`:''}</div>`;
 h+=`<div class="sec-h"><h2>Ekstreler</h2></div><div class="chips" role="tablist">${idxs.map(i=>`<button class="chip-b ${i===ui.stmt?'on':''} ${i>open?'future':''}" data-a="stmt" data-i="${i}" role="tab" aria-selected="${i===ui.stmt}">${label(i)}</button>`).join('')}</div>`;
 const isOpen=st.i===open,isFuture=st.i>open,closed=st.i<open;
 const head=isOpen?'Bu dönem (şimdiye kadar)':isFuture?'Gelecek ekstre (taksitler)':st.opening?'Takip başladığındaki ekstre':st.pre?'Takip öncesi':'Dönem borcu';
 /* açık dönemde gösterilen tutar: ödenmemiş son ekstre hariç, bu dönemin birikeni */
 const lastLeft=!np.estimate?np.amount:0;
 const big=isOpen?Math.max(0,st.total-lastLeft):isFuture?st.newSum:st.total;
 const row=(l,v,cls='')=>`<span>${l}</span><strong class="num ${cls}">${v}</strong>`;
 const rateTxt=st.rate?`gecikme %${fmIn(st.rate.gec)}, akdi %${fmIn(st.rate.akdi)} aylık`:'';
 const breakdown=isFuture||st.pre?'':st.opening?row('Açılış bakiyesi',fm(st.total)):row('Önceki bakiye',fm(st.prevBal))+(st.paidSum?row('Ödemeler','−'+fm(st.paidSum),'pos'):'')+row('Yeni harcamalar',fm(st.purchases))+(st.credits?row('İadeler','−'+fm(-st.credits),'pos'):'')+(st.interest>0.004?row(`Faiz (${rateTxt}, vergiler dahil, tahmini)`,fm(st.interest),'neg'):'');
 const billRows=closed&&!st.pre?row(`Asgari ödeme (%${st.minPct})`,fm(st.minPay))+row('Zamanında ödenen',fm(st.paidOnTime),'pos')+(st.paidLate?row('Geç ödenen',fm(st.paidLate)):'')+row('Kalan',fm(st.left),st.left>0.5?'neg':''):'';
 let actions='';
 if(closed&&st.left>0.5){const amt=st.left.toFixed(2),id=esc(c.id);
  actions=st.due<TODAY?`<div class="btnrow"><button class="btn sec" data-a="pay" data-id="${esc(id)}" data-amt="${amt}" data-date="${ymd(st.due)}">Zamanında ödedim</button><button class="btn" data-a="pay" data-id="${esc(id)}" data-amt="${amt}">Bugün ödüyorum</button></div>`:`<button class="btn block" data-a="pay" data-id="${esc(id)}" data-amt="${amt}">Ekstreyi öde</button>`}
 let sim='';
 if(closed&&st.left>0.5&&!st.rolled){const x=minPaySim(c,st.left);sim=`<div class="bigloss" style="background:color-mix(in srgb,var(--warn) 12%,var(--surface))"><span>Sadece asgari ödersen (yeni harcama yapmasan bile)</span><strong class="num" style="font-size:22px;color:var(--warn)">${x.never?'borç bitmiyor':x.months+' ayda biter'}</strong><em class="num">toplam ~${fm0(x.int)} faiz ödersin · tamamını ödersen faiz yok</em></div>`}
 h+=`<div class="panel pad stack" style="gap:12px"><div style="display:flex;justify-content:space-between;align-items:center;gap:8px"><div><div class="label">${head}</div><div class="num" style="font-family:var(--f-display);font-size:26px;font-weight:600">${fm(big)}</div></div><span class="pill ${st.status.c}">${st.status.t}</span></div>
 <div class="kv small"><span>Dönem</span><strong>${fmDate(st.start)} – ${fmDate(st.cut)}</strong><span>Son ödeme tarihi</span><strong>${fmDate(st.due)}</strong>${breakdown}${billRows}</div>
 ${closed&&st.rolled?`<p class="hint" style="margin:0">Son ödeme gününde ödenmeyen kısma faiz işledi; faiz bir sonraki ekstreye yansır.</p>`:''}${sim}${actions}</div>`;
 h+=`<div class="panel list">${st.items.length?st.items.map(x=>txItem(x.t,x)).join(''):`<div class="empty">${st.pre?'Bu dönem, kartın takibe başladığı tarihten önce.':'Bu dönemde işlem yok.'}</div>`}</div>`;
 if(st.payments.length)h+=`<div class="sec-h"><h2>Bu dönemde yapılan ödemeler</h2></div><div class="panel list">${st.payments.map(p=>txItem(p)).join('')}</div>`;
 h+=`<p class="hint">Faiz, gecikme faizi ve asgari ödeme ${fmDate(state.settings.rulesAt||RULES_AT)} tarihli kurallarla tahmini hesaplanır; bankanın ekstresi esastır. Kurallar değişirse Ayarlar’dan güncelle.${b.since?` Kart ${fmDate(b.since)} tarihinden beri takipte; önceki ekstreler ödenmiş sayılır.`:''}</p>`;
 return h+`</div>`}
