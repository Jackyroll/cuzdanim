import {isOpen} from '../vault.js';
import {onboardingSteps} from '../finance/tips.js';
import {GROUPS,assetType} from '../config.js';
import {acctList,catOf,incOf,instOf,portions,totals} from '../finance/ledger.js';
import {monthSpendByCat} from '../finance/loans.js';
import {flowSeries,subMonthly,upcoming} from '../finance/recurring.js';
import {state,ui} from '../store.js';
import {assetItem,donut,eyeBtn,monthbar,sampleBanner,topbar,txItem} from '../ui/components.js';
import {MASK,TODAY,esc,fm,fm0,fmDate,fmMonth,hid,ic,mIdx,pct,rel,safeColor} from '../util.js';
import {debtsHTML} from './assets.js';
import {upcomingRow} from './regular.js';
import {rateStrip,tipsTeaser} from './tips.js';

export function vHome(){
 const T=totals();const m=ui.month;const P=portions();
 const inMonth=P.filter(p=>p.m===m);const spend=inMonth.reduce((a,p)=>a+p.amt,0);
 const incs=state.tx.filter(t=>t.type==='income'&&mIdx(t.date)===m);const income=incs.reduce((a,t)=>a+t.amount,0);
 const incBy={};for(const t of incs)incBy[t.catId]=(incBy[t.catId]||0)+t.amount;
 const incTop=Object.entries(incBy).sort((a,b)=>b[1]-a[1]).slice(0,2).map(([id])=>esc(incOf(id).name)).join(', ');
 const byCat={};for(const p of inMonth){byCat[p.t.catId]=(byCat[p.t.catId]||0)+p.amt}
 const rows=Object.entries(byCat).map(([id,v])=>({...catOf(id),v})).sort((a,b)=>b.v-a.v);
 const used=T.lim?T.debt/T.lim:0;
 const r=v=>v===null||hid()?'':`<em>${pct(Math.round(v*100)/100)}</em>`;
 const rl=v=>v!=null&&!hid()?`<em class="rlh">reel ${pct(Math.round(v*10)/10)}</em>`:'';
 let h=topbar('Cüzdanım',`<button class="iconbtn" data-a="voiceAdd" aria-label="Sesle kayıt ekle">${ic('mic',1.8)}</button>`)+`<div class="stack">`+sampleBanner();
 /* başlangıç rehberi: yeni kasada ne sırayla girileceğini gösterir */
 if(isOpen()&&!state.sample&&!state.settings.onboardDone){const st=onboardingSteps(state),done=st.filter(x=>x.done).length;
  if(done<st.length)h+=`<section class="panel pad stack" style="gap:10px" aria-label="Başlangıç"><div style="display:flex;justify-content:space-between;align-items:center"><b>Başlangıç · ${done}/${st.length}</b><button class="link" data-a="onboardDone">Gizle</button></div>
   ${st.map(x=>`<button class="item" data-a="${x.a}" ${x.done?'disabled':''} style="grid-template-columns:28px 1fr"><span class="ic" style="width:28px;height:28px;background:${x.done?'var(--good)':'var(--surface-2)'};color:${x.done?'#fff':'var(--muted)'}">${x.done?'✓':''}</span><div><div class="t" style="${x.done?'text-decoration:line-through;opacity:.6':''}">${x.t}</div>${x.done?'':`<div class="m">${x.d}</div>`}</div></button>`).join('')}</section>`}
 /* 1. varlık özeti */
 h+=`<section class="hero" aria-label="Varlık özeti"><div class="hero-top"><span>Toplam varlık</span>${eyeBtn()}</div><div class="big num">${fm(T.assets)}</div>
  <div class="htable num">
   <div><span>Nakit varlık</span><strong>${fm(T.cash)}</strong></div>
   <div><span>Para piyasası fonu</span><strong>${fm(T.ppf)}${r(T.ppfRet)}${rl(T.ppfReal)}</strong></div>
   <div><span>Yatırımlar ve diğer</span><strong>${fm(T.invest)}${r(T.invRet)}${rl(T.invReal)}</strong></div>
   <div class="tot"><span>Borçlar (kart${T.loans?' + kredi':''})</span><strong>−${fm(T.allDebt)}</strong></div>
   <div class="tot"><span>Net varlık</span><strong>${fm(T.net)}</strong></div>
  </div></section>`;
 /* 2. Kuruş ve kısayollar */
 h+=tipsTeaser()+shortcutsHTML();
 /* 3. ay özeti */
 h+=monthbar();
 h+=`<div class="tiles">
  <button class="panel tile" data-a="go" data-v="cards" style="grid-column:1/-1;text-align:left;font:inherit;color:inherit"><div style="display:flex;justify-content:space-between;gap:8px;align-items:baseline"><span class="label">Kart limitleri</span><span class="small num ${used>.5?'neg':used>.3?'':'muted'}">%${Math.round(used*100)} dolu</span></div>
   <div class="v num">${fm(T.avail)} <span class="small muted" style="font-family:var(--f-body);font-weight:400">kullanılabilir</span></div>
   <div class="bar ${used>.5?'bad':used>.3?'warn':''}" style="position:relative;overflow:visible"><i style="width:${Math.min(100,used*100).toFixed(1)}%"></i>${T.lim?'<em class="pace" style="left:30%" title="Kredi notu için %30 sınırı"></em>':''}</div>
   <div class="s num">Toplam limit ${fm0(T.lim)} · Borç ${fm0(T.debt)}</div></button>
  <button class="panel tile" data-a="goRegular" data-v="inc" style="text-align:left;font:inherit;color:inherit"><span class="label">Gelir</span><div class="v num pos">${fm0(income)}</div><div class="s">${incTop||'Bu ay gelir yok'}</div></button>
  <button class="panel tile" data-a="go" data-v="tx" style="text-align:left;font:inherit;color:inherit"><span class="label">Gider</span><div class="v num">${fm0(spend)}</div><div class="s num ${income-spend>=0?'pos':'neg'}">Fark ${hid()?MASK:(income-spend>=0?'+':'−')+fm0(Math.abs(income-spend))}</div></button>
 </div>`;
 /* 4. son hareketler */
 const last=[...state.tx].sort((a,b)=>a.date<b.date?1:a.date>b.date?-1:(b.ts||0)-(a.ts||0)).slice(0,5);
 h+=`<div class="sec-h"><h2>Son hareketler</h2><button class="link" data-a="go" data-v="tx">Tümü ›</button></div><div class="panel list">${last.length?last.map(t=>txItem(t)).join(''):'<div class="empty">Henüz hareket yok. Alttaki + ile ilk harcamanı ekle.</div>'}</div>`;
 /* 5. yaklaşanlar: ekstreler, abonelikler, düzenli gelirler, kredi taksitleri */
 const up=upcoming(35).slice(0,5);
 if(up.length)h+=`<div class="sec-h"><h2>Yaklaşanlar</h2><button class="link" data-a="goRegular" data-v="subs">Düzenliler ›</button></div><div class="panel list">${up.map(upcomingRow).join('')}</div>`;
 /* 6. harcama dağılımı */
 h+=`<div class="sec-h"><h2>Nereye harcadın?</h2><span class="small muted">${fmMonth(m)}</span></div><div class="panel pad">`;
 if(!rows.length)h+=`<div class="empty">Bu ay için harcama yok.</div>`;
 else{const top=rows[0];h+=`<div class="topcat"><span class="sw" style="background:${safeColor(top.color)}"></span><div><div class="small muted">En çok harcama</div><b>${esc(top.name)}</b> <span class="num">${fm(top.v)} · %${Math.round(top.v/spend*100)}</span></div></div>`;
  const shown=rows.slice(0,6);const rest=rows.slice(6).reduce((a,x)=>a+x.v,0);if(rest>0)shown.push({name:'Diğerleri',color:'#9AA5A2',v:rest});
  h+=`<div class="donutwrap">${donut(shown,spend)}<div class="legend">${shown.map(x=>`<div class="lg"><span class="dot" style="background:${safeColor(x.color)}"></span><span class="n">${esc(x.name)}</span><span class="num">${fm0(x.v)}</span></div>`).join('')}</div></div>`}
 h+=`</div>`;
 /* 7. varlıklar ve borçlar */
 h+=`<div class="sec-h"><h2>Varlıklarım</h2>${state.px.on&&state.px.at?`<span class="small muted">fiyatlar ${rel(state.px.at)}</span>`:''}<button class="link" data-a="addAsset">+ Varlık ekle</button></div>`+rateStrip(T);
 if(state.assets.length)h+=`<div class="tabs"><button class="${ui.agroup!=='inst'?'on':''}" data-a="agroup" data-v="type">Türe göre</button><button class="${ui.agroup==='inst'?'on':''}" data-a="agroup" data-v="inst">Kuruma göre</button></div>`;
 h+=`<div class="panel list">`;
 const agroups=ui.agroup==='inst'?[...state.insts.map(i=>[i.name,state.assets.filter(a=>a.inst===i.id)]),['Kurum seçilmemiş',state.assets.filter(a=>!instOf(a.inst))]]:GROUPS.map(([g,n])=>[n,state.assets.filter(a=>assetType(a.type).group===g)]);
 if(!state.assets.length)h+=`<div class="empty">Henüz varlık yok. + düğmesine dokun, “Gelir / Varlık”ı seç ve türü listeden belirle: nakit, vadesiz hesap, mevduat, fon, hisse, kripto, altın…</div>`;
 else for(const[name,l0]of agroups){const list=l0.slice().sort((a,b)=>b.value-a.value);if(!list.length)continue;
  h+=`<div class="dayh"><span>${esc(name)}</span><span class="num">${fm(list.reduce((s,a)=>s+(+a.value||0),0))}</span></div>`+list.map(assetItem).join('')}
 h+=`</div>`+debtsHTML();
 return h+`</div>`}
/* ana sayfa kısayolları: her biri tek satır durum bilgisiyle */
export function shortcutsHTML(){const items=[];
 if(acctList().length){const f=flowSeries(ui.flowVar!==false);items.push(['flow','Nakit akışı',f.neg?`${fmDate(f.neg.d)} eksiye düşebilir`:`En düşük ${fm0(f.min.bal)}`,!!f.neg])}
 const B=state.budgets||{};const keys=Object.keys(B).filter(k=>B[k]>0);
 if(keys.length){const sp=monthSpendByCat(mIdx(TODAY));const tot=keys.reduce((s,k)=>s+B[k],0),usedB=keys.reduce((s,k)=>s+(sp[k]||0),0);items.push(['plan','Bütçe',`%${Math.round(usedB/tot*100)} kullanıldı`,usedB>tot])}
 else items.push(['plan','Bütçe ve hedefler',state.goals.length?`${state.goals.length} hedef`:'Belirle',false]);
 const instM=portions().filter(p=>p.n>1&&p.m===mIdx(TODAY)).reduce((a,p)=>a+p.amt,0);items.push(['installments','Taksitler',instM?`Bu ay ${fm0(instM)}`:'Aktif taksit yok',false]);
 const act=state.subs.filter(s=>s.status==='active');items.push(['regular','Düzenliler',act.length?`${act.length} abonelik · ${fm0(act.reduce((a,s)=>a+subMonthly(s),0))}/ay`:'Abonelik ve maaş günü',false]);
 return`<div class="shortcuts">${items.map(([v,t,s,bad])=>`<button class="panel sc ${bad?'bad':''}" data-a="go" data-v="${v}"><b>${t}</b><span class="num">${s}</span></button>`).join('')}</div>`}
