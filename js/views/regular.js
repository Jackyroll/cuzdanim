import {UP_KIND,WEEKDAYS} from '../config.js';
import {acctList,cardOf,incOf} from '../finance/ledger.js';
import {dailyVar,dayTxt,flowSeries,nextOcc,nextSubDate,recMonthly,recName,recWhen,subCandidates,subMonthly} from '../finance/recurring.js';
import {state,ui} from '../store.js';
import {delBtn,openSheet,opt,val} from '../ui/components.js';
import {TODAY,esc,fc,fm,fm0,fmDate,fmDateL,ic,safeColor,ymd} from '../util.js';

export function upcomingRow(u){const[act,label,bg,sym]=UP_KIND[u.kind];const when=u.late?`<span class="pill bad">${u.due<TODAY?`${Math.round((TODAY-u.due)/864e5)} gün gecikti`:'faiz işliyor'}</span>`:`${fmDate(u.d)} · ${dayTxt(u.d)}`;
 return`<button class="item" data-a="${act}" data-id="${esc(u.id)}"${u.i!=null?` data-i="${u.i}"`:''}><span class="ic" style="background:${u.color?safeColor(u.color):bg}">${sym}</span><div><div class="t">${esc(u.name)}</div><div class="m">${label} · ${when}</div></div><div class="a num ${u.kind==='inc'?'pos':''}">${u.kind==='inc'?'+':'−'}${fm(u.amount)}</div></button>`}
export function flowChart(pts){const W=340,H=190,L=8,R=8,T=16,B=28;const n=pts.length-1;const xs=k=>L+(W-L-R)*k/n;
 let lo=Math.min(0,...pts.map(p=>p.bal)),hi=Math.max(...pts.map(p=>p.bal));const pv=(hi-lo)*.1||1000;lo-=pv;hi+=pv;const ys=v=>T+(H-T-B)*(1-(v-lo)/(hi-lo));
 const path=pts.map((p,k)=>`${k?'L':'M'}${xs(k).toFixed(1)} ${ys(p.bal).toFixed(1)}`).join(' ');
 const mk=pts.reduce((a,p,k)=>p.bal<pts[a].bal?k:a,0);const lbl=fc;
 return`<svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="Önümüzdeki 60 günün tahmini bakiyesi">
 ${lo<0?`<rect x="${L}" y="${ys(0)}" width="${W-L-R}" height="${H-B-ys(0)}" fill="var(--bad)" fill-opacity=".08"/><line x1="${L}" x2="${W-R}" y1="${ys(0)}" y2="${ys(0)}" stroke="var(--bad)" stroke-dasharray="4 4"/><text x="${W-R}" y="${ys(0)-5}" text-anchor="end" font-size="10" fill="var(--bad)" font-family="Inter,sans-serif">0 ₺</text>`:''}
 <path d="${path}" fill="none" stroke="var(--accent)" stroke-width="2.5" stroke-linejoin="round"/>
 <circle cx="${xs(mk)}" cy="${ys(pts[mk].bal)}" r="4.5" fill="${pts[mk].bal<0?'var(--bad)':'var(--warn)'}" stroke="var(--surface)" stroke-width="2"/>
 <text x="${Math.min(Math.max(xs(mk),40),W-40)}" y="${ys(pts[mk].bal)+16}" text-anchor="middle" font-size="10.5" font-weight="600" fill="${pts[mk].bal<0?'var(--bad)':'var(--warn)'}" font-family="Inter,sans-serif">en düşük ${lbl(pts[mk].bal)}</text>
 ${[0,15,30,45,60].map((k,i)=>`<text x="${xs(k)}" y="${H-8}" text-anchor="${i===0?'start':i===4?'end':'middle'}" font-size="10.5" fill="var(--muted)" font-family="Inter,sans-serif">${k===0?'Bugün':new Intl.DateTimeFormat('tr-TR',{day:'numeric',month:'short'}).format(pts[k].d)}</text>`).join('')}</svg>`}
export function vFlow(){const withVar=ui.flowVar!==false;const f=flowSeries(withVar);
 let h=`<header class="topbar"><button class="back" data-a="go" data-v="home">${ic('back')}Özet</button></header><div class="stack"><h1 style="font-size:22px">Nakit akışı</h1>`;
 if(!acctList().length)return h+`<div class="panel empty">Nakit akışı için önce bir vadesiz hesap ya da nakit ekle. + düğmesi › Gelir / Varlık › Vadesiz hesap.</div></div>`;
 h+=f.neg?`<div class="banner" style="background:color-mix(in srgb,var(--bad) 14%,var(--surface))"><span><b>${fmDate(f.neg.d)}</b> civarı bakiyen eksiye düşebilir (${fm0(f.neg.bal)}). Ödemelerini ya da harcamalarını buna göre planla.</span></div>`
  :`<div class="banner" style="background:color-mix(in srgb,var(--good) 12%,var(--surface))"><span>Önümüzdeki 60 günde hesap bakiyen eksiye düşmüyor görünüyor.</span></div>`;
 h+=`<div class="panel pad"><div class="kv"><span>Bugün hesaplarında</span><strong class="num">${fm(f.start)}</strong><span>En düşük (${fmDate(f.min.d)})</span><strong class="num ${f.min.bal<0?'neg':''}">${fm(f.min.bal)}</strong><span>60 gün sonra (tahmini)</span><strong class="num">${fm(f.end)}</strong></div></div>`;
 h+=`<div class="panel pad">${flowChart(f.pts)}</div>`;
 h+=`<div class="chips"><button class="chip-b ${withVar?'on':''}" data-a="flowVar">${withVar?'✓ ':''}Günlük harcama tahmini (${fm0(dailyVar())}/gün)</button></div>`;
 const byDay=[];for(const e of f.ev){const k=Math.round((e.d-TODAY)/864e5);let g=byDay.find(x=>x.k===k);if(!g){g={k,d:e.d,ev:[]};byDay.push(g)}g.ev.push(e)}
 h+=`<div class="panel list">${byDay.length?byDay.map(g=>`<div class="dayh"><span>${fmDateL(g.d)}</span><span class="num">gün sonu ${fm(f.pts[g.k].bal)}</span></div>`+g.ev.map(e=>`<div class="item"><span class="ic" style="background:${e.amt>0?'var(--good)':e.kind==='card'?'var(--bad)':'var(--accent)'}">${e.amt>0?'+':e.kind==='card'?'₺':'↻'}</span><div><div class="t">${esc(e.label)}</div></div><div class="a num ${e.amt>0?'pos':''}">${e.amt>0?'+':'−'}${fm(Math.abs(e.amt))}</div></div>`).join('')).join(''):'<div class="empty">Önümüzdeki 60 günde planlı gelir ya da ödeme yok.</div>'}</div>`;
 return h+`<p class="hint">Başlangıç: nakit ve vadesiz hesaplarının toplamı. Düzenli gelirler yatış gününde, kart ekstreleri son ödeme gününde, hesaptan ödenen abonelikler ödeme gününde hesaba katılır. Dönem içi ekstre bugüne kadarki harcamaları içerir; günlük harcama tahmini son 90 günün taksitsiz, abonelik dışı harcamalarının ortalamasıdır.</p></div>`}
export function vRegular(){const tab=ui.rtab||'subs';
 let h=`<header class="topbar"><button class="back" data-a="go" data-v="home">${ic('back')}Özet</button><button class="iconbtn" data-a="${tab==='subs'?'subForm':'recForm'}" aria-label="${tab==='subs'?'Abonelik ekle':'Düzenli gelir ekle'}">${ic('plus')}</button></header><div class="stack"><h1 style="font-size:22px">Düzenli ödemeler ve gelirler</h1>
 <div class="tabs">${[['subs','Abonelikler'],['inc','Düzenli gelirler']].map(([k,l])=>`<button class="${tab===k?'on':''}" data-a="rtab" data-v="${k}">${l}</button>`).join('')}</div>`;
 if(tab==='subs'){const act=state.subs.filter(s=>s.status==='active'),off=state.subs.filter(s=>s.status!=='active');const mo=act.reduce((a,s)=>a+subMonthly(s),0);
  h+=`<div class="panel pad"><div class="kv"><span>Aktif abonelik</span><strong class="num">${act.length}</strong><span>Aylık toplam</span><strong class="num">${fm(mo)}</strong><span>Yıllık toplam</span><strong class="num">${fm(mo*12)}</strong></div></div>`;
  const row=s=>{const d=nextSubDate(s);const k=cardOf(s.source);return`<button class="item" data-a="subForm" data-id="${esc(s.id)}"><span class="ic" style="background:var(--accent);color:var(--on-accent)">${esc((s.name||'?').charAt(0).toUpperCase())}</span><div><div class="t">${esc(s.name)}</div><div class="m">${s.cycle==='yearly'?'Yıllık':'Aylık'} · ${k?esc(k.name):'Nakit / hesap'}${s.status==='active'?` · Sonraki ${fmDate(d)} (${dayTxt(d)})`:''}${s.auto?' · <span class="pill">Otomatik</span>':''}</div></div><div class="a num">${fm(s.amount)}<small>${s.cycle==='yearly'?'yılda':'ayda'}</small></div></button>`};
  h+=`<div class="panel list">${act.length?act.slice().sort((a,b)=>nextSubDate(a)-nextSubDate(b)).map(row).join(''):'<div class="empty">Henüz abonelik yok.<br><br><button class="btn" data-a="subForm">Abonelik ekle</button></div>'}</div>`;
  const cand=subCandidates();
  if(cand.length)h+=`<div class="sec-h"><h2>Abonelik olabilir</h2></div><div class="panel list">${cand.map(c=>`<div class="crow"><div><div class="t" style="font-weight:500">${esc(c.t.desc)}</div><div class="small muted">${c.known&&c.n<2?'Bilinen abonelik servisi':`${c.n} kez, ${c.cycle==='yearly'?'yılda':'ayda'} bir`} · ${fm(c.amount)}</div></div><button class="btn" data-a="candAdd" data-k="${esc(c.key)}">Ekle</button><button class="btn sec" data-a="candNo" data-k="${esc(c.key)}">Değil</button></div>`).join('')}</div>`;
  if(off.length)h+=`<div class="sec-h"><h2>İptal edilenler</h2></div><div class="panel list">${off.map(row).join('')}</div>`;
  h+=`<p class="hint">Netflix, Spotify, YouTube Premium gibi bilinen servisler ve her ay benzer tutarla tekrar eden harcamalar “Abonelik olabilir” listesinde çıkar. Yeni bir abonelik için sağ üstteki + düğmesini kullan.</p>`}
 else{const rs=state.recurring;const mo=rs.filter(r=>r.active).reduce((a,r)=>a+recMonthly(r),0);const y=new Date(TODAY);y.setDate(y.getDate()-1);
  h+=`<div class="panel pad"><div class="kv"><span>Aylık beklenen düzenli gelir</span><strong class="num pos">${fm(mo)}</strong></div></div>`;
  h+=`<div class="panel list">${rs.length?rs.map(r=>{const d=r.active?nextOcc(r,ymd(y)):null;const c=incOf(r.catId);return`<button class="item" data-a="recForm" data-id="${esc(r.id)}"><span class="ic" style="background:${safeColor(c.color)}">${esc(c.name.charAt(0))}</span><div><div class="t">${esc(recName(r))}</div><div class="m">${esc(c.name)} · ${recWhen(r)}${d?` · Sonraki ${fmDate(d)} (${dayTxt(d)})`:' · <span class="pill">Durduruldu</span>'}</div></div><div class="a num pos">+${fm(r.amount)}</div></button>`}).join(''):'<div class="empty">Düzenli gelir yok. Sağ üstteki + ile maaş, burs, harçlık ya da mevduattan aylık çekim gibi düzenli gelirlerini planla.</div>'}</div>
  <p class="hint">Ödeme günü gelince gelir kendiliğinden Hareketler’e eklenir ve bildirim düşer. Uygulamayı o gün açmasan da sonraki açılışta eksik günler eklenir.</p>`}
 return h+`</div>`}
export function subForm(id,preset){const s=state.subs.find(x=>x.id===id)||{name:'',amount:'',cycle:'monthly',day:TODAY.getDate(),source:'cash',status:'active',...(preset||{})};
 openSheet(id?'Aboneliği düzenle':'Abonelik ekle',`<form id="fSub" data-id="${esc(id||'')}" novalidate>
 <div class="grid2"><label class="field"><span>Ad</span><input id="s-name" name="name" value="${esc(s.name)}" autocomplete="off" placeholder="ör. Spotify"></label><label class="field"><span>Tutar (₺)</span><input id="s-amt" name="amount" inputmode="decimal" value="${val(s.amount)}"></label></div>
 <div class="grid2"><label class="field"><span>Sıklık</span><select id="s-cyc" name="cycle">${opt('monthly','Aylık',s.cycle!=='yearly')}${opt('yearly','Yıllık',s.cycle==='yearly')}</select></label><label class="field"><span>Ödeme günü</span><select id="s-day" name="day">${Array.from({length:31},(_,i)=>opt(i+1,'Ayın '+(i+1)+'. günü',+s.day===i+1)).join('')}</select></label></div>
 <label class="field"><span>Ödeme aracı</span><select id="s-src" name="source">${opt('cash','Nakit / hesap',s.source==='cash')}${state.cards.map(c=>opt(c.id,c.name+' ••'+c.last4,s.source===c.id)).join('')}</select></label>
 <div class="seg">${[['active','Aktif'],['cancelled','İptal edildi']].map(([k,l])=>`<label><input type="radio" name="status" value="${k}" ${s.status===k?'checked':''}><span>${l}</span></label>`).join('')}</div>
 ${s.key?`<p class="hint">“${esc(s.name)}” açıklamalı harcamalar bu aboneliğe bağlanır.</p>`:''}
 <div class="btnrow"><button class="btn" type="submit">Kaydet</button>${id?delBtn('sub',id):''}</div></form>`)}
export function recForm(id,preset){const r=state.recurring.find(x=>x.id===id)||{catId:'maas',desc:'',amount:'',freq:'monthly',day:1,dow:1,active:true,...(preset||{})};
 openSheet(id?'Düzenli geliri düzenle':'Düzenli gelir ekle',`<form id="fRec" data-id="${esc(id||'')}" novalidate>
 <div class="grid2"><label class="field"><span>Tür</span><select id="r-cat" name="catId">${state.incomeCats.map(c=>opt(c.id,c.name,c.id===r.catId)).join('')}</select></label><label class="field"><span>Tutar (₺)</span><input id="r-amt" name="amount" inputmode="decimal" value="${val(r.amount)}"></label></div>
 <label class="field"><span>Açıklama</span><input id="r-desc" name="desc" value="${esc(r.desc)}" autocomplete="off" placeholder="ör. Maaş, KYK bursu, mevduattan aylık çekim"></label>
 <div class="seg">${[['monthly','Her ay'],['weekly','Her hafta']].map(([k,l])=>`<label><input type="radio" name="freq" value="${k}" ${r.freq===k?'checked':''}><span>${l}</span></label>`).join('')}</div>
 <label class="field" data-f="monthly" ${r.freq==='weekly'?'hidden':''}><span>Yatış günü</span><select id="r-day" name="day">${Array.from({length:31},(_,i)=>opt(i+1,'Ayın '+(i+1)+'. günü',+r.day===i+1)).join('')}</select></label>
 <label class="field" data-f="weekly" ${r.freq==='weekly'?'':'hidden'}><span>Yatış günü</span><select id="r-dow" name="dow">${WEEKDAYS.map((w,i)=>opt(i,w,+r.dow===i)).join('')}</select></label>
 <label class="field"><span>Yattığı hesap</span><select id="r-acct" name="acct">${opt('','Hesaba bağlama',!r.acct)}${acctList().map(a=>opt(a.id,a.name,a.id===r.acct)).join('')}</select></label>
 <label class="chk"><input type="checkbox" name="active" id="r-act" ${r.active?'checked':''}> Aktif (günü gelince kendiliğinden kaydet)</label>
 <p class="hint">Ayın 31’i gibi o ayda olmayan bir gün seçersen ayın son günü kullanılır.${id?'':' İlk kayıt bir sonraki yatış gününde oluşur.'}</p>
 <div class="btnrow"><button class="btn" type="submit">Kaydet</button>${id?delBtn('rec',id):''}</div></form>`)}
