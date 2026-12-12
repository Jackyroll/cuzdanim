import {assetType} from '../config.js';
import {goalCalc,monthSpendByCat} from '../finance/loans.js';
import {state,ui} from '../store.js';
import {dateField,delBtn,openSheet,opt,val} from '../ui/components.js';
import {$,TODAY,dim,esc,fm0,fmDateY,fmIn,fmMonth,ic,mIdx,safeColor} from '../util.js';

export function vPlan(){const m=mIdx(TODAY);const sp=monthSpendByCat(m);const B=state.budgets||{};const day=TODAY.getDate(),dmn=dim(TODAY.getFullYear(),TODAY.getMonth());const pace=day/dmn*100;
 let h=`<header class="topbar"><button class="back" data-a="go" data-v="home">${ic('back')}Özet</button><button class="iconbtn" data-a="goalForm" aria-label="Hedef ekle">${ic('plus')}</button></header><div class="stack"><h1 style="font-size:22px">Bütçe ve hedefler</h1>`;
 const keys=Object.keys(B).filter(k=>B[k]>0);const tot=keys.reduce((s,k)=>s+B[k],0),used=keys.reduce((s,k)=>s+(sp[k]||0),0);
 h+=`<div class="sec-h"><h2>${fmMonth(m)} bütçesi</h2><span class="small muted">ay %${Math.round(pace)} tamamlandı</span></div>`;
 if(keys.length)h+=`<div class="panel pad"><div class="kv"><span>Toplam bütçe</span><strong class="num">${fm0(tot)}</strong><span>Harcanan</span><strong class="num ${used>tot?'neg':''}">${fm0(used)}</strong><span>Kalan</span><strong class="num">${fm0(Math.max(0,tot-used))}</strong></div></div>`;
 /* sıra ekrana girişte bir kez belirlenir; yazarken satırlar yer değiştirmez */
 if(!ui.planOrder)ui.planOrder=state.categories.slice().sort((a,b)=>(B[b.id]>0)-(B[a.id]>0)||(sp[b.id]||0)-(sp[a.id]||0)).map(c=>c.id);
 const cats=[...ui.planOrder.map(id=>state.categories.find(c=>c.id===id)).filter(Boolean),...state.categories.filter(c=>!ui.planOrder.includes(c.id))];
 h+=`<div class="panel list">${cats.map(c=>{const s=sp[c.id]||0,lim=+B[c.id]||0;const r=lim?s/lim*100:0;
  return`<div class="brow"><div class="bh"><span class="ipill"><i style="background:${safeColor(c.color)}"></i>${esc(c.name)}</span><span class="num ${lim&&s>lim?'neg':''}">${fm0(s)}${lim?` / ${fm0(lim)}`:''}</span></div>
  ${lim?`<div class="bar ${r>100?'bad':r>pace+10?'warn':''}" style="position:relative;overflow:visible"><i style="width:${Math.min(100,r).toFixed(1)}%"></i><em class="pace" style="left:${pace.toFixed(1)}%"></em></div><div class="small muted">${r>100?`${fm0(s-lim)} aşıldı`:r>pace+10?'Ayın bu noktası için hızlı gidiyorsun':`${fm0(lim-s)} kaldı`}</div>`:''}
  <label class="binp"><span>Aylık bütçe (₺)</span><input inputmode="decimal" data-budget="${esc(c.id)}" value="${lim?fmIn(lim):''}" placeholder="yok"></label></div>`}).join('')}</div>
  <p class="hint">Çubuktaki ince çizgi ayın ne kadarının geçtiğini gösterir; çubuk çizgiyi çok geçerse o kategoride hızlı harcıyorsun demektir. %80’e ulaşınca ve aşınca bildirim gelir.</p>`;
 h+=`<div class="sec-h"><h2>Birikim hedefleri</h2><button class="link" data-a="goalForm">+ Hedef ekle</button></div><div class="panel list">${state.goals.length?state.goals.map(g=>{const c=goalCalc(g);
  return`<button class="item" data-a="goalForm" data-id="${esc(g.id)}" style="grid-template-columns:40px 1fr auto"><span class="ic" style="background:var(--good)">%${Math.round(c.pct)}</span><div><div class="t">${esc(g.name)}</div><div class="m">${fm0(c.cur)} / ${fm0(g.target)}${g.date?` · ${fmDateY(g.date)}`:''}${c.asset?` · ${esc(c.asset.name)}`:''}</div><div class="bar" style="margin-top:6px"><i style="width:${c.pct.toFixed(0)}%"></i></div></div><div class="a num">${c.left<=0?'<span class="pos">Tamam</span>':c.per!=null?`${fm0(c.per)}<small>ayda ayır</small>`:`${fm0(c.left)}<small>kaldı</small>`}</div></button>`}).join(''):'<div class="empty">Hedef yok. Tatil, acil durum fonu ya da ev peşinatı gibi bir hedef ekle; ayda ne kadar ayırman gerektiğini hesaplayayım.</div>'}</div>
  <p class="hint">Hedefi bir varlığa (ör. para piyasası fonu) bağlarsan ilerleme o varlığın değerinden otomatik hesaplanır. Tutarlar enflasyona göre düzeltilmez; uzun vadeli hedeflerde hedef tutarı biraz yüksek tut.</p></div>`;
 return h}
export function goalForm(id){const g=state.goals.find(x=>x.id===id)||{name:'',target:'',date:'',assetId:'',saved:''};
 openSheet(id?'Hedefi düzenle':'Hedef ekle',`<form id="fGoal" data-id="${esc(id||'')}" novalidate>
 <label class="field"><span>Hedef adı</span><input name="name" id="g-name" value="${esc(g.name)}" autocomplete="off" placeholder="ör. Yaz tatili"></label>
 <label class="field"><span>Hedef tutar (₺)</span><input name="target" id="g-target" inputmode="decimal" value="${val(g.target)}"></label>
 ${dateField('g-date','date',g.date,'Hedef tarih (isteğe bağlı)')}
 <label class="field"><span>Birikimin durduğu varlık</span><select name="assetId" id="g-asset">${opt('','Bağlama, elle gireceğim',!g.assetId)}${state.assets.map(a=>opt(a.id,a.name||assetType(a.type).name,a.id===g.assetId)).join('')}</select></label>
 <label class="field" id="g-savedf"><span>Şu ana kadar biriken (₺)</span><input name="saved" id="g-saved" inputmode="decimal" value="${val(g.saved)}"></label>
 <div class="btnrow"><button class="btn" type="submit">Kaydet</button>${id?delBtn('goal',id):''}</div></form>`);const sel=$('#g-asset');if(sel)$('#g-savedf').hidden=!!sel.value}
