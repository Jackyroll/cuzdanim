import {cardOf,catOf,incOf,monthSpend,txTotal} from '../finance/ledger.js';
import {state,ui} from '../store.js';
import {monthbar,topbar,txItem} from '../ui/components.js';
import {$,esc,fm,fmDateL,fmMonth,mIdx,norm} from '../util.js';

export function vTx(){
 return topbar('Hareketler')+`<div class="stack">`+monthbar()+`<div class="field"><input id="q" type="search" placeholder="Açıklama, kategori veya konum ara" value="${esc(ui.q)}" aria-label="Ara"></div>
 <div class="chips">${[['all','Tümü'],['expense','Giderler'],['income','Gelirler'],['payment','Kart ödemeleri'],['transfer','Aktarımlar']].map(([k,l])=>`<button class="chip-b ${ui.filter===k?'on':''}" data-a="filter" data-v="${k}">${l}</button>`).join('')}</div><div id="txlist"></div></div>`}
/* arama doluyken varsayılan olarak tüm aylarda arar ("Bu ay" seçilebilir); sonuçlar ay ve gün başlıklarıyla gruplanır */
export function renderTxList(){
 const el=$('#txlist');if(!el)return;const q=norm(ui.q);const allMonths=!!q&&ui.qScope!=='month';
 let list=state.tx.filter(t=>(allMonths||mIdx(t.date)===ui.month)&&(ui.filter==='all'||t.type===ui.filter));
 if(q)list=list.filter(t=>norm([t.desc,t.loc,t.type==='expense'?catOf(t.catId).name:t.type==='income'?incOf(t.catId).name:'',cardOf(t.source)?.name].join(' ')).includes(q));
 /* yeniden eskiye; aynı gün içinde en son girilen üstte */
 list.sort((a,b)=>a.date<b.date?1:a.date>b.date?-1:(+b.ts||0)-(+a.ts||0));
 const scope=q?`<div class="chips" style="margin-bottom:8px">${[['all','Tüm aylar'],['month','Bu ay']].map(([k,l])=>`<button class="chip-b ${(k==='all')===allMonths?'on':''}" data-a="qScope" data-v="${k}">${l}</button>`).join('')}</div>`:'';
 if(!list.length){el.innerHTML=scope+`<div class="panel empty">${q?'Aramana uyan hareket yok.':'Bu filtreye uyan hareket yok.'}</div>`;return}
 let summary;
 if(!q&&(ui.filter==='all'||ui.filter==='expense')){const ms=monthSpend(ui.month);
  summary=`${list.length} hareket${ms.total?` · bu ayın gideri ${fm(ms.total)}${ms.carried>0.5?` (${fm(ms.carried)} önceki aylardan taksit)`:''}`:''}`}
 else{const sum=list.filter(t=>t.type==='expense'&&!t.refund).reduce((a,t)=>a+txTotal(t),0);summary=`${list.length} hareket${sum?` · giderler ${fm(sum)}`:''}`}
 let h=scope+`<p class="small muted" style="margin:0 0 8px">${summary}</p><div class="panel list">`;let day='',mon=-1;
 for(const t of list){const m=mIdx(t.date);if(allMonths&&m!==mon){mon=m;h+=`<div class="dayh" style="font-weight:700">${fmMonth(m)}</div>`}
  if(t.date!==day){day=t.date;h+=`<div class="dayh">${fmDateL(day)}</div>`}h+=txItem(t)}
 el.innerHTML=h+`</div>`}
