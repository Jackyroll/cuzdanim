import {CB_NAMES,HORIZON,RATES_AT} from '../config.js';
import {curName,heldCurrencies,rateOf,realRate,yearLoss} from '../finance/real.js';
import {tipsData} from '../finance/tips.js';
import {state,ui} from '../store.js';
import {esc,fc,fm,fm0,fmDate,ic,pctTR} from '../util.js';

/* Kuruş: piksel çizim bir madeni para. mood: happy | worried */
export function kurus(mood='happy',px=6){const c=[],eye=[];const P=(x,y,f,arr=c)=>arr.push(`<rect x="${x}" y="${y}" width="1.04" height="1.04" fill="${f}"/>`);
 for(let y=0;y<14;y++)for(let x=0;x<14;x++){const d=Math.hypot(x+.5-7,y+.5-7);if(d>6.9)continue;P(x,y,d>5.8?'#B7791F':d>4.9&&d<5.6?'#E9A52E':(x+y<8?'#FFD970':'#F4B73A'))}
 const D='#3A2A12';
 [[4,5],[4,6],[9,5],[9,6]].forEach(([x,y])=>P(x,y,D,eye));P(4,5,'#FFF7D6',eye);P(9,5,'#FFF7D6',eye);
 P(3,8,'#F28B82');P(10,8,'#F28B82');
 if(mood==='worried'){[[6,9],[7,9],[5,10],[8,10]].forEach(([x,y])=>P(x,y,D));[[3,4],[4,3],[9,3],[10,4]].forEach(([x,y])=>P(x,y,D));P(12,2,'#7CC7FF');P(12,3,'#7CC7FF');P(11,3,'#BFE6FF')}
 else{[[5,9],[8,9],[6,10],[7,10]].forEach(([x,y])=>P(x,y,D));P(15,0,'#FFE9A8');P(14,1,'#FFE9A8');P(16,1,'#FFE9A8');P(15,2,'#FFE9A8');P(14,6,'#B7791F');P(15,5,'#B7791F')}
 P(-1,8,'#B7791F');P(-2,9,'#B7791F');
 [[5,14],[5,15],[8,14],[8,15]].forEach(([x,y])=>P(x,y,D));P(4,15,D);P(9,15,D);
 return`<svg class="kurus" width="${px*19}" height="${px*19}" viewBox="-2 -2 19 19" shape-rendering="crispEdges" role="img" aria-label="Kuruş, ${mood==='worried'?'endişeli':'mutlu'}">${c.join('')}<g class="k-eyes">${eye.join('')}</g></svg>`}
export function rateStrip(T){const cs=heldCurrencies();if(!cs.length)return'';const sell=T&&T.sellLoss>1?`<div>Hepsini hemen bozdursan bozdurma farkı yüzünden ~${fm0(T.sellLoss)} eksik alırsın.</div>`:'';
 return`<div class="ratestrip">${cs.map(c=>{const R=rateOf(c);if(!R)return'';return`<div><b>${esc(curName(c))}</b> · mevduat net ~${pctTR(R.net.toFixed(1))} · enflasyon son 12 ay ${pctTR(R.inf)}${R.exp!==R.inf?`, beklenen ${pctTR(R.exp)}`:''} · <span class="${R.fwd>0?'neg':''}">nakitte bekleyen paranın alım gücü önümüzdeki 1 yılda ~${pctTR(yearLoss(R).toFixed(1))} azalır</span></div>`}).join('')}<div>Getirilerin yanındaki “reel”, alış tarihinden bu yana enflasyon düşülmüş yaklaşık getiridir.</div>${sell}</div>`}
export function tipsTeaser(){const tips=tipsData().filter(t=>!t.ok);const c=tips.find(t=>t.kind==='cash');const cr=tips.find(t=>t.kind==='credit');
 const line=cr&&cr.u>=.5?`Kart limitin %${Math.round(cr.u*100)} dolu; kredi notun için %30’un altına in.`:c?`Boşta bekleyen ${fm0(c.excess)} bir yılda bugünkü parayla ~${fm0(c.excess-c.pts[4].cash)} değer kaybedebilir.`:cr?`Kart limitin %${Math.round(cr.u*100)} dolu; %30’un altı kredi notun için daha iyi.`:tips.length?`${tips.length} önerim var, bir göz atar mısın?`:'Şimdilik her şey yolunda görünüyor.';
 return`<button class="teaser panel" data-a="go" data-v="tips">${kurus(c||cr?'worried':'happy',3)}<div><b>${tips.length?`Kuruş’un ${tips.length} önerisi var`:'Kuruş’tan not'}</b><span>${line}</span></div><span class="chev" aria-hidden="true">›</span></button>`}
export function realChart(pts,E){const W=340,H=220,L=14,R=14,T=30,B=36;const xs=m=>L+(W-L-R)*(m/12);
 const vals=pts.flatMap(p=>[p.cash,p.earn]).concat(E);let lo=Math.min(...vals),hi=Math.max(...vals);const pv=(hi-lo)*.18||E*.05;lo-=pv;hi+=pv;
 const ys=v=>T+(H-T-B)*(1-(v-lo)/(hi-lo));const lbl=fc;
 const path=k=>pts.map((p,i)=>`${i?'L':'M'}${xs(p.m).toFixed(1)} ${ys(p[k]).toFixed(1)}`).join(' ');
 const area=`M${xs(0)} ${ys(E)} `+pts.map(p=>`L${xs(p.m).toFixed(1)} ${ys(p.cash).toFixed(1)}`).join(' ')+` L${xs(12)} ${ys(E)} Z`;
 const xl=['Bugün','1 ay','3 ay','6 ay','1 yıl'];
 return`<svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="Nakdin reel değeri: bugün, 1, 3, 6 ay ve 1 yıl sonra">
 <path d="${area}" fill="var(--bad)" fill-opacity=".12"/>
 <line x1="${L}" x2="${W-R}" y1="${ys(E)}" y2="${ys(E)}" stroke="var(--muted)" stroke-dasharray="4 4" stroke-width="1"/>
 <text x="${W-R}" y="${ys(E)-6}" text-anchor="end" font-size="10" fill="var(--muted)" font-family="Inter,sans-serif">bugünkü değer</text>
 <path d="${path('earn')}" fill="none" stroke="var(--accent)" stroke-width="2.5" stroke-linejoin="round"/>
 <path d="${path('cash')}" fill="none" stroke="var(--bad)" stroke-width="3" stroke-linejoin="round"/>
 ${pts.map((p,i)=>`<circle cx="${xs(p.m)}" cy="${ys(p.cash)}" r="${i===4?5.5:4}" fill="var(--bad)" stroke="var(--surface)" stroke-width="2"/>${i?`<text x="${xs(p.m)}" y="${ys(p.cash)+18}" text-anchor="${i===4?'end':'middle'}" font-size="${i===4?12:10.5}" font-weight="${i===4?700:600}" fill="var(--bad)" font-family="Inter,sans-serif">${lbl(p.cash)}</text>`:''}`).join('')}
 <circle cx="${xs(12)}" cy="${ys(pts[4].earn)}" r="4.5" fill="var(--accent)" stroke="var(--surface)" stroke-width="2"/>
 <text x="${xs(12)}" y="${ys(pts[4].earn)-10}" text-anchor="end" font-size="10.5" font-weight="600" fill="var(--accent)" font-family="Inter,sans-serif">${lbl(pts[4].earn)}</text>
 ${HORIZON.map((m,i)=>`<text x="${xs(m)}" y="${i===1?H-22:H-8}" text-anchor="${i===0?'start':i===4?'end':'middle'}" font-size="11" fill="var(--muted)" font-family="Inter,sans-serif">${xl[i]}</text>`).join('')}
 </svg>`}
export function vTips(){const tips=tipsData();const c=tips.find(t=>t.kind==='cash');const crb=tips.find(t=>t.kind==='credit'&&!t.ok);
 const say=crb&&crb.u>=.5?`Kart limitini çok dolduruyorsun (%${Math.round(crb.u*100)}). Bu kredi notunu aşağı çeker; önce buna bakalım.`:c?'Harcamalarına göre fazla nakit tutuyorsun. Para beklerken enflasyon onu sessizce eritiyor; aşağıda ne kadar eridiğini gösterdim.':tips.length?'Birkaç küçük önerim var.':'Nakdin ve harcamaların dengeli görünüyor. Böyle devam!';
 let h=`<header class="topbar"><button class="back" data-a="go" data-v="home">${ic('back')}Özet</button></header><div class="stack"><h1 style="font-size:22px">Öneriler</h1>
 <div class="hello">${kurus(c||crb?'worried':'happy',6)}<div class="bubble"><b>Selam, ben Kuruş.</b> ${say}</div></div>`;
 {const bad=tips.filter(x=>!x.ok).length,good=tips.length-bad;if(tips.length)h+=`<p class="small muted" style="margin:0">${bad?bad+' öneri':'Öneri yok'}${good?' · '+good+' konuda durumun iyi':''}</p>`}
 const cr=tips.find(x=>x.kind==='credit');
 if(cr){const p=cr.u*100;const lvl=p<10?'good':p<30?'acc':p<50?'warn':'bad';
  h+=`<section class="panel pad stack tipcard" style="gap:10px"><div class="tc-h"><span class="pill ${lvl}">Kart limiti ve kredi notu</span><span class="small muted">hedef %30’un altı</span></div>
  <h2 class="tc-t num">Kart limitin %${p.toFixed(0)} dolu</h2>
  <div class="bar ${p>50?'bad':p>30?'warn':''}" style="position:relative;overflow:visible"><i style="width:${Math.min(100,p).toFixed(1)}%"></i><em class="pace" style="left:30%" title="%30 sınırı"></em></div>
  <p>Toplam kart limitin <b class="num">${fm0(cr.lim)}</b>, taksitler dahil borcun <b class="num">${fm0(cr.debt)}</b>. ${p<10?'Kredi notu (Findeks) açısından ideal aralıktasın.':p<30?'İyi durumdasın; %10 civarına inersen kredi notun için daha da iyi olur.':`Kredi notunu (Findeks) korumak için limitini bu kadar doldurma; toplam kullanımı %30’un altında tut. Bunun için yaklaşık <b class="num">${fm0(cr.to30)}</b> borcun kapanmalı.`}</p>
  ${cr.LG.length>1?`<div class="stack" style="gap:6px">${cr.LG.map(g=>`<div class="bh small"><span>${esc(g.cards.map(x=>x.name).join(' + '))}${g.shared?' (ortak limit)':''}</span><span class="num ${g.used>.5?'neg':g.used>.3?'':'pos'}">%${Math.round(g.used*100)}</span></div>`).join('')}</div>`:''}
  <p class="small muted">Kredi notunu en çok etkileyenler: ekstreleri zamanında ve mümkünse tamamını ödemek, limitin büyük kısmını sürekli dolu tutmamak, en eski kartını kapatmamak ve kısa sürede çok sayıda kart ya da kredi başvurusu yapmamak. Limit artışı kullanım oranını düşürür ama harcamayı artırmak için kullanılmamalı. Findeks’in tam formülü açık değil; bunlar genel ilkelerdir, %30 sınırı yaygın kabul gören bir yaklaşımdır.</p></section>`}
 const ef=tips.find(x=>x.kind==='efund');
 if(ef){const m=ef.months;const lvl=m<1?'bad':m<3?'warn':m<=6?'good':'acc';const pctw=Math.min(100,m/6*100);
  h+=`<section class="panel pad stack tipcard" style="gap:10px"><div class="tc-h"><span class="pill ${lvl}">Acil durum fonu</span><span class="small muted">hedef 3–6 ay</span></div>
  <h2 class="tc-t num">${m.toLocaleString('tr-TR',{maximumFractionDigits:1})} aylık harcamana yetiyor</h2>
  <div class="bar ${m<1?'bad':m<3?'warn':''}"><i style="width:${pctw.toFixed(0)}%"></i></div>
  <p>Kolay ulaşılabilir TL varlıkların (nakit, vadesiz hesap, para piyasası fonu, vadeli mevduat) <b class="num">${fm0(ef.liquid)}</b>; aylık ortalama harcaman <b class="num">${fm0(ef.spend)}</b> (son üç ayın giderlerinden).
  ${m<3?` Beklenmedik bir masrafa ya da gelir kesintisine karşı en az 3 aylık harcama (<b class="num">${fm0(ef.spend*3)}</b>) kolay ulaşılabilir bir yerde durmalı. Eksik: <b class="num">${fm0(Math.max(0,ef.spend*3-ef.liquid))}</b>.`:m<=6?' İyi durumdasın. Bu parayı bozma; sadece faiz getiren ama birkaç günde çekilebilen bir yerde tut.':' 6 aydan fazlası acil durum için gerekmez; fazlasını uzun vadeli hedeflerin için değerlendirebilirsin.'}</p></section>`}
 if(c){const R=c.R,p=c.pts,y1=p[4];
  h+=`<section class="panel pad stack tipcard" style="gap:12px">
  <div class="tc-h"><span class="pill bad">Nakit uyarısı</span><span class="small muted">Türk lirası</span></div>
  <h2 class="tc-t">Nakdin değer kaybediyor</h2>
  <p>Aylık ortalama <b class="num">${fm0(c.spend)}</b> harcıyorsun; nakit ve vadesiz hesabında ise <b class="num">${fm0(c.cash)}</b> var. Önümüzdeki iki aydaki kart ödemeleri, taksitler ve abonelikler düşülünce hesabının en düşük noktası <b class="num">${fm0(c.low)}</b>; bir aylık harcamanı da kenara ayırınca <b class="num">${fm0(c.excess)}</b> boşta bekliyor.</p>
  <p class="small muted" style="margin:0">Aylık ortalama harcama, son üç ayın kart ve nakit giderlerinden hesaplanır; taksitler aylara bölünür.</p>
  <div class="ratechips"><span>Mevduat faizi <b>${pctTR(R.dep)}</b> brüt</span><span>Stopaj sonrası net <b>${pctTR(R.net.toFixed(1))}</b></span><span>Beklenen enflasyon (12 ay) <b>${pctTR(R.exp)}</b></span><span>Son 12 ay <b>${pctTR(R.inf)}</b></span></div>
  <div class="chips"><button class="chip-b ${ui.infMode!=='past'?'on':''}" data-a="infMode" data-v="exp">Beklenen enflasyonla</button><button class="chip-b ${ui.infMode==='past'?'on':''}" data-a="infMode" data-v="past">Son 12 ayın enflasyonuyla</button></div>
  <p>Boştaki parayı harcaman ya da riske atman gerekmiyor: acil durum fonun olarak kalabilir. Sadece değer kaybetmemesi için faiz getiren ama birkaç günde çekilebilen bir yerde (vadeli mevduat, para piyasası fonu gibi) tutmanı öneririz.</p>
  <div class="bigloss"><span>Hiçbir şey yapmazsan boştaki ${fm0(c.excess)}, 1 yıl sonra bugünkü parayla şu kadar eder:</span><strong class="num">${fm0(y1.cash)}</strong><em class="neg num">bugünkü parayla −${fm0(c.excess-y1.cash)}</em></div>
  <div class="realbox"><b>Net ${pctTR(R.net.toFixed(1))} mevduatta tutsaydın</b><span>1 yıl sonra hesabında <b class="num">${fm0(y1.nom)}</b> görürdün. Fiyatlar da ~${pctTR(R.fwd)} artarsa bu para bugünkü parayla <b class="num pos">${fm0(y1.earn)}</b> eder. Yani faiz enflasyonu yılda yaklaşık <b>${pctTR(realRate(R).toFixed(1))}</b> geçer (reel getiri).</span></div>
  ${realChart(p,c.excess)}
  <div class="legend2"><span><i class="lc cash"></i>Nakitte beklerse</span><span><i class="lc earn"></i>Net ${pctTR(R.net.toFixed(1))} mevduatta beklerse</span><span>· grafikteki tüm tutarlar bugünkü alım gücüyle</span></div>
  <div class="htable2"><div class="hd"><span></span><span>Nakitte</span><span>Faizde</span></div>${p.slice(1).map(x=>`<div><span>${x.m===12?'1 yıl':x.m+' ay'} sonra</span><strong class="num neg">${fm0(x.cash)}</strong><strong class="num pos">${fm0(x.earn)}<small>hesapta ${fm0(x.nom)}</small></strong></div>`).join('')}</div>
  <p class="hint">Tablodaki büyük rakamlar bugünkü alım gücüdür; “hesapta” yazan rakam o tarihte hesabında göreceğin tutardır. Mevduat senaryosu, bankaların ortalama mevduat faizinden stopaj düşülmüş net getiriyi kullanır ve faizin ve enflasyonun bir yıl boyunca aynı kaldığını varsayar. Kampanyalı ya da düşük faizli hesaplarda sonuç farklı olur. Bu bir yatırım tavsiyesi değildir.</p></section>`}
 for(const t of tips.filter(x=>x.kind==='fx')){const R=t.R;const better=R.net>R.fwd;
  h+=`<section class="panel pad stack tipcard" style="gap:10px"><div class="tc-h"><span class="pill acc">Döviz</span><span class="small muted">${esc(R.name)}</span></div>
  <p><b class="num">${t.native?t.native.toLocaleString('tr-TR',{maximumFractionDigits:2})+' '+esc(t.cur):esc(t.cur)}</b> (${fm0(t.tl)}) tutuyorsun. ${esc(curName(t.cur))} için yıllık enflasyon <b>${pctTR(R.inf)}</b>. ${esc(CB_NAMES[t.cur]||'Merkez bankası')} faizi ${pctTR(R.rate)} olsa da Türkiye’deki bankalar ${esc(t.cur)} mevduatına genelde ~${pctTR(R.dep)} veriyor (stopaj sonrası net ~${pctTR(R.net.toFixed(2))}).</p>
  <p>Nakitte beklerse ${esc(t.cur)} cinsinden alım gücü bir yılda yaklaşık <b class="neg">${pctTR(yearLoss(R).toFixed(1))}</b> azalır.${better?` Faiz getiren bir ${esc(t.cur)} hesabı bu kaybı karşılayabilir.`:` Bankadaki ${esc(t.cur)} mevduatı da bu kaybı karşılamıyor; dövizi TL’ye karşı koruma için tutuyorsan bu kayıp, o korumanın bedelidir.`}</p></section>`}
 const small=tips.find(x=>x.kind==='small');
 if(small){const W=+state.settings.window||10;h+=`<div class="sec-h"><h2>Kesebileceğin küçük harcamalar</h2><span class="small muted">Son ${W} gün</span></div><div class="panel">`+small.list.map(x=>`<div class="tip"><div class="h"><b>${esc(x.name)}</b><span class="num">${fm0(x.monthly)}/ay</span></div>
  <p>Son ${W} günde ${x.n} kez, ortalama ${fm0(x.avg)}. Haftada yaklaşık ${x.weekly.toLocaleString('tr-TR',{maximumFractionDigits:1})} kez${x.locs.length?` · ${esc(x.locs.slice(0,2).join(', '))}`:''}.</p>
  <div class="save">${x.toWeekly?'Haftada 1 keze':'Yarıya'} indirirsen yılda ~${fm0(x.yearlySave)} cebinde kalır.</div>
  <div class="acts"><button data-a="ignoreTip" data-k="${esc(x.key)}">Bu gerekli, gösterme</button></div></div>`).join('')+`</div><p class="hint">${fm0(state.settings.small)} ve altındaki, son ${W} günde en az 3 kez tekrar eden alımlar.</p>`}
 const sb=tips.find(x=>x.kind==='subs');
 if(sb)h+=`<section class="panel pad stack tipcard" style="gap:10px"><div class="tc-h"><span class="pill acc">Abonelikler</span></div><p>${sb.n} aktif aboneliğe ayda <b class="num">${fm(sb.mo)}</b>, yılda <b class="num">${fm(sb.mo*12)}</b> ödüyorsun. Son bir ayda kullanmadıklarını iptal etmeyi düşünebilirsin.</p><button class="btn sec" data-a="goRegular" data-v="subs">Aboneliklere bak</button></section>`;
 if(!tips.length)h+=`<div class="panel empty">Şu an öneri yok. Harcama ve varlık ekledikçe Kuruş seni uyarır.</div>`;
 return h+`<p class="disclaimer">Kuruş’un önerileri girdiğin verilere ve genel kurallara dayanan tahmini bilgilerdir; yatırım tavsiyesi değildir. Kredi notu (Findeks) yorumu da tahminidir, notun Kredi Kayıt Bürosu’nun kendi modeliyle hesaplanır.</p><p class="hint">Faiz ve enflasyon oranları ${fmDate(state.settings.ratesAt||RATES_AT)} tarihlidir; Ayarlar’dan güncelleyebilirsin. Geleceğe dönük hesaplarda varsayılan olarak beklenen enflasyon (TL için TCMB Piyasa Katılımcıları Anketi’ndeki 12 ay sonrası beklenti) kullanılır; geçmiş getirilerin reel hesabında ise son 12 ayın enflasyonu.</p></div>`}
