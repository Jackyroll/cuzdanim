import {cardDebt} from '../finance/cards.js';
import {acctList,instOf} from '../finance/ledger.js';
import {loanCalc} from '../finance/loans.js';
import {state} from '../store.js';
import {dateField,delBtn,instPill,openSheet,opt,val} from '../ui/components.js';
import {$,NF,TODAY,esc,fm,fm0,fmDate,ic,num,numDec,todayS,ymd} from '../util.js';
import {instSelect} from './watch.js';

export function tradesHTML(a){const tr=(a.trades||[]).slice().sort((x,y)=>x.date<y.date?1:-1);const avg=a.qty>0&&tr.length?a.cost/a.qty:null;const nf=v=>(+v).toLocaleString('tr-TR',{maximumFractionDigits:8});
 return`<div class="sec-h"><h2>Alım / satım kayıtları</h2></div>
 ${tr.length?`<div class="kv small" style="margin-bottom:8px"><span>Elde</span><strong class="num">${nf(a.qty||0)} adet</strong>${avg!=null?`<span>Ortalama maliyet</span><strong class="num">${fm(avg)}</strong>`:''}<span>Gerçekleşen kâr/zarar</span><strong class="num ${(a.realized||0)>=0?'pos':'neg'}">${fm(a.realized||0)}</strong></div>`:''}
 <div class="panel list">${tr.length?tr.map(t=>`<div class="item"><span class="ic" style="background:${t.side==='buy'?'var(--accent)':t.side==='sell'?'var(--warn)':'var(--good)'}">${t.side==='buy'?'A':t.side==='sell'?'S':'T'}</span><div><div class="t">${t.side==='buy'?'Alış':t.side==='sell'?'Satış':'Temettü'} · ${fmDate(t.date)}</div><div class="m num">${t.side==='div'?'':`${nf(t.qty)} × ${fm(t.price)}`}${t.fee?` · ücret ${fm(t.fee)}`:''}</div></div><div class="a num">${fm(t.side==='div'?t.amount:t.qty*t.price)}<small><button type="button" class="link" data-a="delTrade" data-asset="${a.id}" data-id="${esc(t.id)}">Sil</button></small></div></div>`).join(''):'<div class="empty">Kayıt yok. Aynı varlıktan farklı tarihlerde alım ya da satım yaptıysan buraya ekle; ortalama maliyet ve gerçekleşen kâr hesaplanır.</div>'}</div>
 <form id="fTrade" data-id="${esc(a.id)}" novalidate class="panel pad" style="margin-top:10px;box-shadow:none">
 <div class="seg">${[['buy','Alış'],['sell','Satış'],['div','Temettü']].map(([k,l],i)=>`<label><input type="radio" name="side" value="${k}" ${i===0?'checked':''}><span>${l}</span></label>`).join('')}</div>
 <div class="grid2"><label class="field" data-tq><span>Adet</span><input name="qty" inputmode="decimal" id="tr-qty" data-num="dec"></label><label class="field" data-tq><span>Birim fiyat (₺)</span><input name="price" inputmode="decimal" id="tr-price" data-num="tl"></label><label class="field" data-td hidden><span>Temettü tutarı (₺)</span><input name="amount" inputmode="decimal" id="tr-amt"></label><label class="field" data-tq><span>İşlem ücreti (₺)</span><input name="fee" inputmode="decimal" id="tr-fee" placeholder="0"></label></div>
 ${dateField('tr-date','date',todayS,'Tarih')}
 <button class="btn sec" type="submit">Kaydı ekle</button></form>`}
export function debtsHTML(){const cd=state.cards.reduce((s,c)=>s+cardDebt(c),0);
 const rows=state.loans.map(l=>{const c=loanCalc(l);const meta=l.kind==='kredi'?`${c.left} taksit kaldı · aylık ${fm0(c.pay)}${c.next?` · sonraki ${fmDate(c.next)}`:''}`:l.kind==='kmh'?`Kredili hesap · aylık faiz ~${fm0(c.pay)}`:`Kişiye borç${l.due?` · ${fmDate(l.due)}`:''}`;const ins=instOf(l.inst);
  return`<button class="item" data-a="loanForm" data-id="${esc(l.id)}"><span class="ic" style="background:var(--bad)">${l.kind==='kredi'?'%':l.kind==='kmh'?'K':'₺'}</span><div><div class="t">${esc(l.name)}</div><div class="m">${meta}${ins?' · '+instPill(ins):''}</div></div><div class="a num">${fm(c.remain)}${l.kind==='kredi'?'<small>kalan anapara</small>':''}</div></button>`}).join('');
 return`<div class="sec-h"><h2>Borçlarım</h2><button class="link" data-a="loanForm">+ Borç ekle</button></div><div class="panel list">${state.cards.length?`<button class="item" data-a="go" data-v="cards"><span class="ic" style="background:var(--accent);color:var(--on-accent)">${ic('card',1.8).replace('<svg','<svg width="20" height="20"')}</span><div><div class="t">Kredi kartları</div><div class="m">${state.cards.length} kart · taksitler ve faiz dahil</div></div><div class="a num">${fm(cd)}</div></button>`:''}${rows||(state.cards.length?'':'<div class="empty">Borç yok.</div>')}</div>`}
export function loanForm(id){const l=state.loans.find(x=>x.id===id)||{kind:'kredi',name:'',principal:'',rate:'',term:12,start:ymd(new Date(TODAY.getFullYear(),TODAY.getMonth()+1,TODAY.getDate())),payment:'',acct:acctList()[0]?.id||'',auto:true,balance:'',due:'',inst:''};
 openSheet(id?'Borcu düzenle':'Borç ekle',`<form id="fLoan" data-id="${esc(id||'')}" novalidate>
 <div class="seg">${[['kredi','Kredi'],['kmh','KMH'],['kisi','Kişiye borç']].map(([k,lb])=>`<label><input type="radio" name="kind" value="${k}" ${l.kind===k?'checked':''}><span>${lb}</span></label>`).join('')}</div>
 <label class="field"><span>Ad</span><input name="name" id="l-name" value="${esc(l.name)}" autocomplete="off" placeholder="ör. İhtiyaç kredisi"></label>
 <div data-k="kredi" class="stack" style="gap:12px">
  <div class="grid2"><label class="field"><span>Çekilen tutar (₺)</span><input name="principal" id="l-p" inputmode="decimal" value="${val(l.principal)}"></label><label class="field"><span>Vade (ay)</span><input name="term" id="l-n" inputmode="numeric" value="${esc(l.term||'')}"></label></div>
  <div class="grid2"><label class="field"><span>Aylık faiz (%)</span><input name="rate" id="l-r" data-num="dec" inputmode="decimal" value="${l.kind==='kredi'?val(l.rate):''}" placeholder="ör. 3,49"></label><label class="field"><span>Aylık taksit (₺, biliyorsan)</span><input name="payment" id="l-pay" inputmode="decimal" value="${val(l.payment)}" placeholder="boşsa hesaplanır"></label></div>
  <label class="chk"><input type="checkbox" name="taxIncl" id="l-tax" ${l.taxIncl?'checked':''}> Faiz oranına KKDF ve BSMV dahil</label>
  ${dateField('l-start','start',l.start,'İlk taksit tarihi')}
  <label class="field"><span>Taksitin çekildiği hesap</span><select name="acct" id="l-acct">${opt('','Hesaba bağlama',!l.acct)}${acctList().map(a=>opt(a.id,a.name,a.id===l.acct)).join('')}</select></label>
  <label class="chk"><input type="checkbox" name="auto" id="l-auto" ${l.auto?'checked':''}> Taksit gününde hesaptan kendiliğinden düş</label>
  <p class="hint" id="l-calc"></p></div>
 <div data-k="kmh kisi" class="stack" style="gap:12px">
  <label class="field"><span>Güncel borç (₺)</span><input name="balance" id="l-b" inputmode="decimal" value="${val(l.balance)}"></label>
  <label class="field" data-k="kmh"><span>Aylık faiz (%)</span><input name="krate" id="l-kr" data-num="dec" inputmode="decimal" value="${l.kind==='kmh'?val(l.rate):''}" placeholder="4,08"></label>
  <div data-k="kisi">${dateField('l-due','due',l.due,'Ödeme tarihi (isteğe bağlı)')}</div></div>
 ${instSelect(l.inst)}
 <div class="btnrow"><button class="btn" type="submit">Kaydet</button>${id?delBtn('loan',id):''}</div></form>`);syncLoanForm()}
export function syncLoanForm(){const f=$('#fLoan');if(!f)return;const kind=f.querySelector('[name=kind]:checked').value;
 f.querySelectorAll('[data-k]').forEach(el=>el.hidden=!el.dataset.k.split(' ').includes(kind));
 const c=$('#l-calc');if(!c||kind!=='kredi')return;const P=num(f.principal.value),n=Math.round(num(f.term.value)),r=numDec(f.rate.value),pay=num(f.payment.value);
 if(!(P>0&&n>0)){c.textContent='';return}const x=loanCalc({kind:'kredi',principal:P,term:n,rate:r,payment:pay,taxIncl:f.taxIncl.checked,start:todayS});
 c.textContent=`Aylık taksit ${NF.format(x.pay)} · toplam geri ödeme ${NF.format(x.pay*n)} · toplam faiz ve vergi ${NF.format(Math.max(0,x.totalInt))}${x.solved?` · taksitten hesaplanan aylık faiz ~%${(x.rate*100).toLocaleString('tr-TR',{maximumFractionDigits:2})} (vergiler dahil)`:f.taxIncl.checked?'':' (KKDF ve BSMV eklendi)'}`}
