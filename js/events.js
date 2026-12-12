import {buildIcs} from './ics.js';
import {commit,goTo,openCardView,render} from './app.js';
import {armLock,exportBackup,importBackupFile,importLegacyText,lockApp,pwSheet} from './security.js';
import {RATES_AT,RULES_AT,assetKey,cleanSym,defaultRates,defaultRules,normSym,priceNum,wkind} from './config.js';
import {charges} from './finance/cards.js';
import {acctList,acctOf,applyTransfer,cardOf,isAcct,revertTransfer,setBalance,txTotal} from './finance/ledger.js';
import {checkBudgets,postLoans} from './finance/loans.js';
import {checkAlerts} from './finance/positions.js';
import {applyTrades} from './finance/real.js';
import {makeSub,postRecurring,recName,recWhen,subCandidates,subKey,subTx,syncSubs} from './finance/recurring.js';
import {Notifier} from './notify.js';
import {pxChanged,refreshPrices,schedulePrices,set_pxErr} from './prices.js';
import {freshState,save,set_state,state,ui} from './store.js';
import {closeSheet,delBtn,openSheet,sheetClosedAt,toast,undoToast} from './ui/components.js';
import {applyTheme,setColor} from './ui/theme.js';
import {$,NF,esc,fm,fmDate,fmIn,fromHsl,hexOk,norm,num,numDec,parseDMY,pd,safeColor,toDMY,todayS,uid} from './util.js';
import {loanForm,syncLoanForm} from './views/assets.js';
import {applyQuick,assetForm,cardDueHint,cardForm,formMode,payHelp,readAsset,refundForm,rememberTx,syncForm,syncInst,toggleVoice,txForm} from './views/forms.js';
import {goalForm} from './views/plan.js';
import {recForm,subForm} from './views/regular.js';
import {icsSheet,legacySheet,openSecs,settingsSheet} from './views/settings.js';
import {renderTxList} from './views/tx.js';
import {addWatch,alertsSheet,posDetail,posForm,resolveInst,syncPosForm,watchDetail,watchForm} from './views/watch.js';

/* ---------- olaylar ---------- */
document.addEventListener('click',e=>{
 const b=e.target.closest('[data-a]');if(!b)return;const a=b.dataset.a;
 if(a==='scrim'){if(e.target===b)closeSheet();return}
 if(a==='theme'){state.settings.theme=b.value;save();applyTheme();return}
 switch(a){
 case'go':{const v=b.dataset.v;
  /* uygulama içi geri düğmesi geçmişteki alt ekran kaydını da geri alsın */
  if(v==='home'&&history.state&&history.state.view&&!history.state.sheet&&['installments','regular','tips','flow','plan'].includes(ui.view)){history.back();break}
  goTo(v);break}
 case'addAcct':txForm(null,{type:'income',kind:'a:vadesiz'});break;
 case'addSalary':recForm(null,{catId:'maas'});break;
 case'onboardDone':state.settings.onboardDone=true;commit();break;
 case'linkRec':{for(const r of state.recurring)if(!r.acct)r.acct=b.dataset.id;closeSheet();commit('Düzenli gelir hesaba bağlandı');break}
 case'voice':toggleVoice();break;
 case'voiceAdd':txForm(null,{});setTimeout(toggleVoice,150);break;
 case'payAmt':{const a=$('#tx-amount');if(a){a.value=fmIn(+b.dataset.v);a.dispatchEvent(new Event('input',{bubbles:true}))}break}
 case'add':if(Date.now()-sheetClosedAt()<400)break;txForm(null,ui.view==='cards'&&ui.card&&cardOf(ui.card)?{source:ui.card}:{});break;
 case'addAsset':txForm(null,{type:'income',kind:'a:vadesiz'});break;
 case'hide':state.settings.hide=!state.settings.hide;save();render();break;
 case'settings':settingsSheet();break;
 case'closeSheet':closeSheet();break;
 case'month':ui.month+=+b.dataset.d;render();break;
 case'editTx':{const t=state.tx.find(x=>x.id===b.dataset.id);if(t&&t.type==='loanpay'){const l=state.loans.find(x=>x.id===t.loanId);openSheet('Kredi taksiti',`<div class="stack"><div class="kv"><span>Kredi</span><strong>${esc(t.desc)}</strong><span>Tarih</span><strong>${fmDate(t.date)}</strong><span>Tutar</span><strong class="num">${fm(t.amount)}</strong><span>Hesap</span><strong>${esc(acctOf(t.acct)?.name||'—')}</strong></div><p class="hint">Bu kayıt kredinin taksit gününde kendiliğinden oluşturuldu. Taksiti ödemediysen ya da başka hesaptan ödediysen silebilirsin.</p><div class="btnrow">${l?`<button class="btn sec" data-a="loanForm" data-id="${esc(l.id)}">Krediyi aç</button>`:''}${delBtn('tx',t.id)}</div></div>`);break}
  txForm(b.dataset.id);break}
 case'loanForm':loanForm(b.dataset.id);break;
 case'goalForm':goalForm(b.dataset.id);break;
 case'delTrade':{const a=state.assets.find(x=>x.id===b.dataset.asset);if(!a)break;a.trades=(a.trades||[]).filter(t=>t.id!==b.dataset.id);applyTrades(a);const k=assetKey(a),q=k&&state.quotes[k];if(q&&q.price!=null)a.value=Math.round(a.qty*q.price*100)/100;save();render();assetForm(a.id);toast('Kayıt silindi');break}
 case'assetForm':assetForm(b.dataset.id);break;
 case'openCard':openCardView(b.dataset.id,b.dataset.i?+b.dataset.i:null);break;
 case'closeCard':if(history.state&&history.state.view==='card'&&!history.state.sheet){history.back();break}ui.card=null;ui.stmt=null;render();break;
 case'stmt':ui.stmt=+b.dataset.i;render();break;
 case'cardForm':cardForm(b.dataset.id);break;
 case'pickCardColor':$('#c-color').value=b.dataset.c;document.querySelectorAll('#fCard .sw-b').forEach(x=>x.classList.toggle('on',x===b));break;
 case'pay':txForm(null,{type:'payment',source:b.dataset.id,amount:+b.dataset.amt,date:b.dataset.date||todayS,desc:'Kart borcu ödemesi',acct:acctList()[0]?.id});break;
 case'filter':ui.filter=b.dataset.v;render();break;
 case'qScope':ui.qScope=b.dataset.v;renderTxList();break;
 case'watchForm':watchForm();break;
 case'watchDetail':watchDetail(b.dataset.id);break;
 case'quickWatch':addWatch(b.dataset.k,b.dataset.s);break;
 case'watchToAsset':{const w=state.watch.find(x=>x.id===b.dataset.id);if(!w)break;closeSheet();const t=w.kind;txForm(null,{type:'income',kind:'a:'+t,acode:w.sym});break}
 case'watchToPos':{const w=state.watch.find(x=>x.id===b.dataset.id);if(!w)break;const q=state.quotes[w.kind+':'+w.sym];posForm(null,{kind:w.kind,sym:w.sym,market:w.kind==='kripto'?'futures':'spot',entry:q&&q.native!=null?+q.native.toFixed(6):''});break}
 case'wtab':ui.wtab=b.dataset.v;render();break;
 case'rtab':ui.rtab=b.dataset.v;render();break;
 case'flowVar':ui.flowVar=ui.flowVar===false;render();break;
 case'infMode':ui.infMode=b.dataset.v;render();break;
 case'addRate':{const inp=$('#rate-new');const c=cleanSym(inp&&inp.value).replace(/[^A-Z]/g,'').slice(0,3);
  if(c.length!==3){toast('3 harfli para birimi kodu yaz, ör. CHF');break}if(state.settings.rates[c]){toast(c+' zaten listede');break}
  state.settings.rates[c]={rate:0,inf:0};state.settings.ratesEdited=true;save();settingsSheet();toast(c+' eklendi; faiz ve enflasyonu gir');break}
 case'resetRules':state.settings.rules=defaultRules();state.settings.rulesEdited=false;state.settings.ruleEdits={};state.settings.rulesAt=RULES_AT;commit();settingsSheet();toast('Hazır kurallara dönüldü');break;
 case'resetRates':state.settings.rates=defaultRates();state.settings.ratesEdited=false;state.settings.rateEdits={};state.settings.ratesAt=RATES_AT;save();render();settingsSheet();toast('Hazır oranlara dönüldü');break;
 case'goRegular':ui.view='regular';ui.rtab=b.dataset.v||'subs';render();scrollTo(0,0);break;
 case'subForm':subForm(b.dataset.id);break;
 case'recForm':recForm(b.dataset.id);break;
 case'pickColor':setColor(b.dataset.key,b.dataset.c);break;
 case'refund':{refundForm(b.dataset.id);break}
 case'unrefund':{const t=state.tx.find(x=>x.id===b.dataset.id);if(!t)break;delete t.refund;closeSheet();commit('İade geri alındı');break}
 case'markSub':{const t=state.tx.find(x=>x.id===b.dataset.id);if(!t)break;const k=subKey(t);if(!k){toast('Önce harcamaya bir açıklama yaz');break}
  state.settings.subIgnored=state.settings.subIgnored.filter(x=>x!==k);const s=makeSub(t,false);state.subs.push(s);syncSubs();closeSheet();commit(`“${s.name}” aboneliklere eklendi`);break}
 case'candAdd':{const t=subTx().find(x=>subKey(x)===b.dataset.k);if(!t)break;const c=subCandidates().find(x=>x.key===b.dataset.k);const s=makeSub(t,false);if(c)s.cycle=c.cycle;state.subs.push(s);syncSubs();commit(`“${s.name}” aboneliklere eklendi`);break}
 case'candNo':state.settings.subIgnored.push(b.dataset.k);commit('Öneri gizlendi');break;
 case'nfilter':ui.nfilter=b.dataset.v;render();break;
 case'posForm':posForm(b.dataset.id);break;
 case'posDetail':posDetail(b.dataset.id);break;
 case'agroup':ui.agroup=b.dataset.v;render();break;
 case'alerts':alertsSheet();break;
 case'clearAlerts':state.alerts=[];save();closeSheet();render();break;
 case'testNotify':Notifier.send({type:'test',title:'Deneme bildirimi',body:'Uyarılar bu cihazda böyle görünecek.'});render();break;
 case'webNotify':{const off=()=>toast('Bu görünümde cihaz bildirimi açılamıyor; uyarılar uygulamanın içinde görünür');
  if(!('Notification'in window)){off();break}
  if(state.settings.webNotify&&Notification.permission==='granted'){state.settings.webNotify=false;save();settingsSheet();toast('Cihaz bildirimleri kapatıldı');break}
  try{Promise.resolve(Notification.requestPermission()).then(p=>{state.settings.webNotify=p==='granted';save();settingsSheet();if(p==='granted')toast('Cihaz bildirimleri açıldı');else off()},off)}catch(err){off()}break}
 case'pxOn':state.px.on=true;set_pxErr(null);save();render();if($('.sheet'))settingsSheet();schedulePrices();break;
 case'pxRefresh':set_pxErr(null);refreshPrices();break;
 case'pxOff':state.px.on=false;set_pxErr(null);schedulePrices();save();render();settingsSheet();toast('Canlı fiyatlar kapatıldı');break;
 case'ignoreTip':state.settings.ignored.push(b.dataset.k);commit('Öneri gizlendi');break;
 case'resetIgnored':state.settings.ignored=[];save();render();settingsSheet();toast('Öneriler geri geldi');break;
 case'accent':state.settings.accent=b.dataset.c;save();render();document.querySelectorAll('[data-a=accent]').forEach(x=>x.classList.toggle('on',x===b));$('#s-accent').value=b.dataset.c;break;
 case'addCat':{const list=b.dataset.list;const c={id:'c'+uid(),name:'Yeni kategori',color:'#'+Math.floor(0x404040+Math.random()*0x9F9F9F).toString(16).padStart(6,'0')};state[list].push(c);save();settingsSheet();const inp=document.querySelector(`input[data-cat="${esc(c.id)}"][data-f=name]`);if(inp){inp.scrollIntoView({block:'center'});inp.focus();inp.select()}break}
 case'delCat':{const list=b.dataset.list,id=b.dataset.id;if(list!=='insts'&&state[list].length<=1){toast('En az bir kategori kalmalı');break}
  if(b.dataset.armed!=='1'){b.dataset.armed='1';b.style.background='var(--bad)';b.style.color='#fff';b.setAttribute('aria-label','Silmeyi onayla');toast('Silmek için tekrar dokun');break}
  if(list==='insts'){state.insts=state.insts.filter(i=>i.id!==id);state.assets.forEach(a=>{if(a.inst===id)a.inst=''});state.positions.forEach(p=>{if(p.inst===id)p.inst=''});save();render();settingsSheet();toast('Kurum silindi');break}
  state[list]=state[list].filter(c=>c.id!==id);const isInc=list==='incomeCats';const fb=state[list].find(c=>c.id===(isInc?'gdiger':'diger'))||state[list][0];
  state.tx.forEach(t=>{if(t.catId===id&&(t.type==='income')===isInc)t.catId=fb.id});save();render();settingsSheet();toast('Silindi, kayıtları “'+fb.name+'” kategorisine taşındı');break}
 case'clearSample':{const s=freshState();s.settings={...state.settings,ignored:[]};s.categories=state.categories;s.incomeCats=state.incomeCats;s.insts=state.insts;s.px={...state.px};set_state(s);closeSheet();ui.card=null;commit('Örnek veriler temizlendi');pxChanged();break}
 case'legacyImport':legacySheet();break;
 case'exportBk':exportBackup();break;
 case'icsSheet':icsSheet();break;
 case'lockNow':lockApp();break;
 case'pwForm':pwSheet();break;
 case'restore':importLegacyText($('#bk').value);break;
 case'del':{
  if(b.dataset.armed!=='1'){b.dataset.armed='1';const n=b.dataset.k==='card'?state.tx.filter(t=>t.source===b.dataset.id&&(t.type==='expense'||(t.type==='payment'&&!t.acct))).length:0;
   b.textContent=n?`Karttaki ${n} harcama da silinir (hesaptan yapılan ödemeler kalır). Tekrar dokun`:'Silmek için tekrar dokun';return}
  const k=b.dataset.k,id=b.dataset.id;const before=structuredClone(state);
  if(k==='tx'){const t=state.tx.find(x=>x.id===id);if(t&&t.type==='transfer')revertTransfer(t);state.tx=state.tx.filter(x=>x.id!==id)}
  if(k==='card'){const gone=cardOf(id);const deps=state.cards.filter(c=>c.shareWith===id);
   /* ortak limit: ilk bağlı kart yeni ana kart olur, diğerleri ona bağlanır; limit katlanmaz */
   if(deps.length){const root=deps[0];root.shareWith='';root.limit=+gone.limit||0;for(const c of deps.slice(1))c.shareWith=root.id}
   state.subs.forEach(s=>{if(s.source===id)s.source='cash'});if(state.settings.lastSrc===id)state.settings.lastSrc='';
   state.cards=state.cards.filter(c=>c.id!==id);state.tx=state.tx.filter(t=>t.source!==id||t.type==='income'||(t.type==='payment'&&t.acct));ui.card=null}
  if(k==='asset')state.assets=state.assets.filter(x=>x.id!==id);
  if(k==='watch')state.watch=state.watch.filter(x=>x.id!==id);
  if(k==='pos')state.positions=state.positions.filter(x=>x.id!==id);
  if(k==='sub'){const s=state.subs.find(x=>x.id===id);if(s&&s.key&&!state.settings.subIgnored.includes(s.key))state.settings.subIgnored.push(s.key);state.subs=state.subs.filter(x=>x.id!==id)}
  if(k==='rec')state.recurring=state.recurring.filter(x=>x.id!==id);
  if(k==='loan')state.loans=state.loans.filter(x=>x.id!==id);
  if(k==='goal')state.goals=state.goals.filter(x=>x.id!==id);
  const px=k==='watch'||k==='asset'||k==='pos';closeSheet();commit();if(px)pxChanged();
  undoToast(k==='watch'?'Takipten çıkarıldı':'Silindi',()=>{set_state(before);commit('Geri alındı');if(px)pxChanged()});break}
 }
});
document.addEventListener('change',e=>{
 const t=e.target;const f=t.form;
 if(f&&(f.id==='fTx'||f.id==='fAsset')&&(t.name==='type'||t.name==='kind'))syncForm(f);
 if(f&&f.id==='fTx'&&t.name==='inst')syncInst(f,'inst');
 if(f&&f.id==='fTx'&&(t.name==='source'||t.name==='date')){payHelp(f);syncInst(f)}
 if(f&&f.id==='fTx'&&t.name==='desc'&&!f.dataset.id)rememberTx(f,t.value);
 if(t.id==='tx-rep'){const b=$('#repbox');if(b)b.hidden=!t.checked}
 if(f&&f.id==='fRec'&&t.name==='freq')f.querySelectorAll('[data-f]').forEach(el=>el.hidden=el.dataset.f!==t.value);
 if(f&&f.id==='fPos')syncPosForm();
 if(f&&f.id==='fLoan')syncLoanForm();
 if(t.id==='c-share'){const lf=$('#c-limitf');if(lf)lf.hidden=!!t.value}
 if(f&&f.id==='fCard'&&(t.name==='cutDay'||t.name==='dueOffset'))cardDueHint(f);
 if(f&&f.id==='fTrade'&&t.name==='side'){f.querySelectorAll('[data-tq]').forEach(el=>el.hidden=t.value==='div');f.querySelectorAll('[data-td]').forEach(el=>el.hidden=t.value!=='div')}
 if(t.id==='g-asset'){const s=$('#g-savedf');if(s)s.hidden=!!t.value}
 if(t.dataset&&t.dataset.budget){const v=num(t.value);if(v>0)state.budgets[t.dataset.budget]=v;else delete state.budgets[t.dataset.budget];save();checkBudgets();
  /* odak bir sonraki kutuya geçtikten sonra çiz: yazmaya başlanan rakam kaybolmasın */
  setTimeout(()=>{if(ui.view==='plan')render()},0);toast(v>0?'Bütçe kaydedildi':'Bütçe kaldırıldı');return}
 if(t.dataset&&t.dataset.spread){state.settings.spreads=state.settings.spreads||{};state.settings.spreads[t.dataset.spread]=Math.max(0,numDec(t.value));save();render();return}
 if(t.id==='s-mmr'){state.settings.mmr=Math.max(0,Math.min(50,numDec(t.value)));save();render();return}
 if(t.dataset&&t.dataset.fee){state.settings.fees=state.settings.fees||{};state.settings.fees[t.dataset.fee]=Math.max(0,numDec(t.value));save();render();return}
 if(t.id==='i-sel'){const n=$('#i-new');if(n){n.hidden=t.value!=='__new';if(!n.hidden)n.focus()}}
 if(t.dataset&&t.dataset.for){const tx=document.getElementById(t.dataset.for);if(tx&&t.value)tx.value=toDMY(t.value)}
 if(t.dataset&&t.dataset.rule){const R=state.settings.rules,path=t.dataset.rule.split('.');let o=R;for(const p of path.slice(0,-1))o=o[p];
  const v=numDec(t.value);if(!(v>=0)||!isFinite(v)){toast('Geçerli bir sayı yaz');return}o[path[path.length-1]]=v;state.settings.rulesEdited=true;state.settings.ruleEdits={...(state.settings.ruleEdits||{}),[t.dataset.rule]:true};state.settings.rulesAt=todayS;commit();return}
 if(t.dataset&&t.dataset.rate){const r=state.settings.rates[t.dataset.rate];if(r){r[t.dataset.f]=Math.max(0,numDec(t.value));state.settings.ratesEdited=true;state.settings.rateEdits={...(state.settings.rateEdits||{}),[t.dataset.rate+'.'+t.dataset.f]:true};save();render()}return}
 if(t.id==='w-kind'){const k=wkind(t.value);$('#w-sym').placeholder=k.ex;$('#w-hint').textContent=k.hint}
 if(t.id==='s-accent'){state.settings.accent=t.value;save();render()}
 if(t.id==='s-small'){state.settings.small=Math.max(1,num(t.value));save();render()}
 if(t.id==='s-window'){state.settings.window=+t.value;save();render()}
 if(t.id==='s-lock'){state.settings.lockMin=+t.value;save();armLock()}
 if(t.dataset&&t.dataset.cat){const c=state[t.dataset.list].find(x=>x.id===t.dataset.cat);if(c){c[t.dataset.f]=t.dataset.f==='name'?(t.value.trim()||c.name):t.value;save();render()}}
 if(t.id==='bkfile'&&t.files[0]){importBackupFile(t.files[0]);t.value=''}
});
document.addEventListener('input',e=>{const t=e.target;
 if(t.dataset&&t.dataset.num)numHint(t);
 if(t.id==='q'){ui.q=t.value;renderTxList();return}
 if(t.hasAttribute&&t.hasAttribute('data-date')){
  if(!(e.inputType||'').startsWith('delete')){const v=t.value.replace(/\D/g,'').slice(0,8);let o=v;if(v.length>4)o=v.slice(0,2)+'/'+v.slice(2,4)+'/'+v.slice(4);else if(v.length>2)o=v.slice(0,2)+'/'+v.slice(2);t.value=o}
  const iso=parseDMY(t.value);const p=document.querySelector(`input[data-for="${t.id}"]`);if(p&&iso)p.value=iso;return}
 if(t.form&&t.form.id==='fPos'){syncPosForm();return}
 if(t.form&&t.form.id==='fLoan'&&!t.hasAttribute('data-date')){syncLoanForm();return}
 if(t.form&&t.form.id==='fTx'&&['amount','rate','total','disc'].includes(t.name)){syncInst(t.form,t.name==='disc'?null:t.name);return}
 if(t.dataset&&t.dataset.cp){const box=t.closest('.cpick');if(!box)return;const key=box.dataset.key;const cp=t.dataset.cp;
  if(cp==='native')setColor(key,t.value,'native');
  else if(cp==='hex'){let v=t.value.trim();if(v&&v[0]!=='#')v='#'+v;if(hexOk(v))setColor(key,v,'hex')}
  else{const g=n=>+box.querySelector(`[data-cp="${n}"]`).value;setColor(key,fromHsl(g('h'),g('s'),g('l')),cp)}
  return}
 if((t.name==='qty'||t.name==='price')&&t.form&&t.form.elements.namedItem('price')){const f=t.form,val=f.elements.namedItem('value');const q=numDec(f.elements.namedItem('qty').value),p=num(f.elements.namedItem('price').value);if(q&&p&&val)val.value=fmIn(Math.round(q*p*100)/100)}
});
document.addEventListener('focusout',e=>{const t=e.target;if(t.hasAttribute&&t.hasAttribute('data-date')&&t.value&&!parseDMY(t.value))toast('Tarihi gg/aa/yyyy biçiminde gir')});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&$('#sheet').innerHTML)closeSheet();
 /* hızlı kayıt kutusunda Enter: cümleyi ayrıştırıp formu doldur */
 if(e.key==='Enter'&&e.target.id==='q-text'){e.preventDefault();applyQuick(e.target.value)}});
document.addEventListener('submit',e=>{
 e.preventDefault();const f=e.target;const d=Object.fromEntries(new FormData(f));const id=f.dataset.id;
 if(f.id==='fIcs'){const o={cards:!!d.cards,loans:!!d.loans,subs:!!d.subs,amounts:!!d.amounts};const r=buildIcs(o);if(!r.count){toast('Seçtiğin türde yaklaşan ödeme yok');return}
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([r.text],{type:'text/calendar;charset=utf-8'}));a.download='cuzdanim-odemeler.ics';document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},4000);
  closeSheet();toast(`${r.count} ödeme günü takvim dosyasına yazıldı`);return}
 if(f.id==='fRefund'){const t=state.tx.find(x=>x.id===id);if(!t)return;const total=txTotal(t);const amt=num(d.amount);
  if(!(amt>0)){toast('Geçerli bir tutar gir');return}if(amt>total+0.004){toast(`İade tutarı harcamadan (${NF.format(total)}) fazla olamaz`);return}
  const date=parseDMY(d.date);if(!date){toast('Tarihi gg/aa/yyyy biçiminde gir');return}if(date<t.date){toast('İade tarihi harcamadan önce olamaz');return}if(date>todayS){toast('İade tarihi bugünden ileri olamaz');return}
  t.refund={date,ts:Date.now()};if(amt<total-0.004)t.refund.amount=Math.round(amt*100)/100;
  const k=cardOf(t.source);const rc=k?charges(k).find(c=>c.refund&&c.t===t):null;closeSheet();
  commit(rc?`${t.refund.amount?'Kısmi iade':'İade'} kaydedildi: ${NF.format(-rc.amt)} ekstreye alacak yazıldı${rc.cancelled?`, ${rc.cancelled} taksit iptal edildi`:''}`:`${t.refund.amount?'Kısmi iade':'İade'} kaydedildi`);return}
 if(f.id==='fTx'){const mode=formMode(f);
  if(mode==='asset'||mode==='assetcash'){const a=readAsset(d,mode);if(!a)return;const na={id:uid(),...a};state.assets.push(na);if(isAcct(na))setBalance(na,na.value);closeSheet();commit('Varlık eklendi');pxChanged();
   /* ilk hesap eklendiyse hesabı olmayan düzenli gelirleri bu hesaba bağlamayı öner */
   const loose=state.recurring.filter(r=>!r.acct);if(isAcct(na)&&acctList().length===1&&loose.length)openSheet('Maaşın bu hesaba mı yatıyor?',`<div class="stack"><p style="margin:0">${loose.map(r=>esc(recName(r))).join(', ')} henüz bir hesaba bağlı değil. ${esc(na.name)} hesabına bağlarsam günü gelince bakiyeye eklenir.</p><div class="btnrow"><button class="btn" data-a="linkRec" data-id="${esc(na.id)}">Evet, bağla</button><button class="btn sec" data-a="closeSheet">Şimdi değil</button></div></div>`);
   return}
  const amt=num(d.amount);if(!(amt>0)){toast('Geçerli bir tutar gir');return}
  const date=parseDMY(d.date);if(!date){toast('Tarihi gg/aa/yyyy biçiminde gir');return}
  const o={type:d.type,amount:amt,desc:(d.desc||'').trim()||(d.type==='payment'?'Kart borcu ödemesi':''),date};
  if(d.type==='expense'){const sv=d.source||'cash';state.settings.lastSrc=sv;
   Object.assign(o,{catId:d.catId,source:sv.startsWith('acct:')?'cash':sv,inst:+d.inst||1,loc:(d.loc||'').trim()});if(sv.startsWith('acct:'))o.acct=sv.slice(5);
   if(o.inst>1){const T=num(d.total);if(T>0&&Math.abs(T-amt)>0.004){if(T<amt){toast('Taksitli fiyat peşin fiyattan düşük olamaz');return}o.total=Math.round(T*100)/100;o.rate=+(((T/amt-1)/o.inst)*100).toFixed(3)}}}
  else if(d.type==='payment'){if(!d.source){toast('Önce bir kart ekle');return}o.source=d.source;if(d.acct)o.acct=d.acct}
  else if(d.type==='transfer'){if(!d.from||!d.to||d.from===d.to){toast('Nereden ve nereye için farklı iki hesap seç');return}
   if(date>todayS){toast('Aktarım tarihi bugünden ileri olamaz');return}o.from=d.from;o.to=d.to;if(!o.desc)o.desc='Aktarım'}
  else{o.catId=d.kind;if(d.acct)o.acct=d.acct}
  let msg=id?'Kaydedildi':'Eklendi';
  if(id){const t=state.tx.find(x=>x.id===id);if(t.type==='transfer')revertTransfer(t);for(const k of['catId','source','inst','loc','total','rate','acct','from','to'])delete t[k];Object.assign(t,o);if(t.type==='transfer')applyTransfer(t)}
  else{const nt={id:uid(),ts:Date.now(),...o};state.tx.push(nt);if(nt.type==='transfer'){applyTransfer(nt);msg='Aktarıldı'}
   if(d.type==='income'&&d.repeat){const dd=pd(date);const r={id:'r'+uid(),acct:o.acct||'',catId:o.catId,desc:o.desc,amount:amt,freq:d.freq==='weekly'?'weekly':'monthly',day:dd.getDate(),dow:dd.getDay(),start:date,last:date,active:true};state.recurring.push(r);nt.recId=r.id;const n=postRecurring();msg=`Düzenli gelir planlandı: ${recWhen(r)}${n?` · ${n} geçmiş ödeme eklendi`:''}`}}
  if(d.type==='expense')syncSubs();
  closeSheet();commit(msg);return}
 if(f.id==='fSub'){const amt=num(d.amount);if(!(d.name||'').trim()||!(amt>0)){toast('Ad ve tutar gir');return}
  const o={name:d.name.trim(),amount:amt,cycle:d.cycle==='yearly'?'yearly':'monthly',day:+d.day||1,source:d.source||'cash',status:d.status==='cancelled'?'cancelled':'active',auto:false};
  if(id)Object.assign(state.subs.find(x=>x.id===id),o);else state.subs.push({id:uid(),key:norm(o.name),lastDate:'',...o});
  closeSheet();commit(id?'Abonelik güncellendi':'Abonelik eklendi');return}
 if(f.id==='fRec'){const amt=num(d.amount);if(!(amt>0)){toast('Tutarı gir');return}
  const o={catId:d.catId,desc:(d.desc||'').trim(),amount:amt,freq:d.freq==='weekly'?'weekly':'monthly',day:+d.day||1,dow:+d.dow||0,active:!!d.active,acct:d.acct||''};
  if(id){const r=state.recurring.find(x=>x.id===id);if(!r.active&&o.active)r.last=todayS;Object.assign(r,o)}else state.recurring.push({id:'r'+uid(),start:todayS,last:todayS,...o});
  postRecurring();closeSheet();commit(id?'Düzenli gelir güncellendi':`Düzenli gelir eklendi: ${recWhen(o)}`);return}
 if(f.id==='fAsset'){const a=readAsset(d,formMode(f));if(!a)return;const ex=state.assets.find(x=>x.id===id);const old=ex.value;Object.assign(ex,a);
  let msg='Varlık güncellendi';if(isAcct(ex)){if(Math.abs(a.value-old)>0.004){msg=`Bakiye ${fm(a.value)} olarak düzeltildi`;setBalance(ex,a.value)}else ex.value=old}
  if(ex.trades&&ex.trades.length){const v=ex.value;applyTrades(ex);ex.value=v}
  closeSheet();commit(msg);pxChanged();return}
 if(f.id==='fWatch'){if(addWatch(d.kind,d.sym))closeSheet();return}
 if(f.id==='fTrade'){const a=state.assets.find(x=>x.id===id);if(!a)return;const side=d.side;const date=parseDMY(d.date);if(!date){toast('Tarihi gg/aa/yyyy biçiminde gir');return}
  if(!a.trades||!a.trades.length){a.trades=[];if(a.qty>0&&a.cost>0)a.trades.push({id:uid(),side:'buy',date:a.date||date,qty:+a.qty,price:a.cost/a.qty,fee:0})}
  let t;if(side==='div'){const amt=num(d.amount);if(!(amt>0)){toast('Temettü tutarını gir');return}t={id:uid(),side,date,amount:amt}}
  else{const q=numDec(d.qty),p=num(d.price);if(!(q>0&&p>0)){toast('Adet ve birim fiyatı gir');return}if(side==='sell'){const held=heldAt(a.trades,date);if(q>held+1e-9){toast(`${toDMY(date)} tarihinde elinde ${held.toLocaleString('tr-TR',{maximumFractionDigits:8})} adet vardı; daha fazlasını satamazsın`);return}}t={id:uid(),side,date,qty:q,price:p,fee:num(d.fee)}}
  const prevQty=+a.qty||0,prevVal=+a.value||0;a.trades.push(t);applyTrades(a);
  const k=assetKey(a),qq=k&&state.quotes[k];
  if(qq&&qq.price!=null)a.value=Math.round(a.qty*qq.price*100)/100;else if(side!=='div'){const unit=prevQty>0?prevVal/prevQty:t.price;a.value=Math.round(Math.max(0,a.qty*unit)*100)/100}
  a.upd=Date.now();save();render();pxChanged();assetForm(a.id);toast(side==='div'?'Temettü eklendi':side==='buy'?'Alış eklendi':'Satış eklendi');return}
 if(f.id==='fLoan'){const kind=d.kind;const name=(d.name||'').trim()||(kind==='kredi'?'Kredi':kind==='kmh'?'Kredili mevduat hesabı':'Borç');const o={kind,name,inst:resolveInst(d)};
  if(kind==='kredi'){const P=num(d.principal),n=Math.round(num(d.term)),r=numDec(d.rate),pay=num(d.payment);const start=parseDMY(d.start);
   if(!(P>0&&n>0)){toast('Çekilen tutarı ve vadeyi gir');return}if(!(r>0)&&!(pay>0)){toast('Faiz oranını ya da taksit tutarını gir');return}if(!start){toast('İlk taksit tarihini gg/aa/yyyy biçiminde gir');return}
   Object.assign(o,{principal:P,term:n,rate:r,payment:pay,taxIncl:!!d.taxIncl,start,acct:d.acct||'',auto:!!d.auto})}
  else{const b=num(d.balance);if(!(b>0)){toast('Borç tutarını gir');return}o.balance=b;if(kind==='kmh')o.rate=numDec(d.krate)||4.08;
   if(kind==='kisi'){const dd=(d.due||'').trim();o.due=dd?parseDMY(dd):'';if(dd&&!o.due){toast('Tarihi gg/aa/yyyy biçiminde gir');return}}}
  if(id){const l=state.loans.find(x=>x.id===id);for(const k of['principal','term','rate','payment','taxIncl','start','acct','auto','balance','due'])delete l[k];Object.assign(l,o)}else state.loans.push({id:uid(),last:todayS,...o});
  postLoans();closeSheet();commit(id?'Borç güncellendi':'Borç eklendi');return}
 if(f.id==='fGoal'){const target=num(d.target);if(!(d.name||'').trim()||!(target>0)){toast('Hedef adını ve tutarını gir');return}
  const dd=(d.date||'').trim();const date=dd?parseDMY(dd):'';if(dd&&!date){toast('Tarihi gg/aa/yyyy biçiminde gir');return}
  const o={name:d.name.trim(),target,date,assetId:d.assetId||'',saved:d.assetId?0:num(d.saved)};
  if(id)Object.assign(state.goals.find(x=>x.id===id),o);else state.goals.push({id:uid(),...o});closeSheet();commit(id?'Hedef güncellendi':'Hedef eklendi');return}
 if(f.id==='fPos'){const kind=d.kind;const sym=normSym(kind,d.sym);if(!sym){toast(kind==='altin'?'GRAM, CEYREK, ONS gibi bir altın türü yaz':'Sembolü gir');return}
  const market=d.market==='futures'?'futures':'spot';const side=market==='futures'&&d.side==='short'?'short':'long';const px=v=>priceNum(kind,v);const entry=px(d.entry);if(!(entry>0)){toast('Giriş fiyatını gir');return}
  const lev=market==='futures'?Math.min(200,Math.max(1,Math.round(numDec(d.lev))||1)):1;const qty=market==='spot'?numDec(d.qty):0;const margin=market==='futures'?num(d.margin):0;
  if(market==='spot'&&!(qty>0)){toast('Miktarı gir');return}if(market==='futures'&&!(margin>0)){toast('Teminatı gir');return}
  const sl=px(d.sl)||0,tp=px(d.tp)||0;const long=side==='long';
  if(sl&&(long?sl>=entry:sl<=entry)){toast(long?'Long pozisyonda stop loss giriş fiyatının altında olmalı':'Short pozisyonda stop loss giriş fiyatının üstünde olmalı');return}
  if(tp&&(long?tp<=entry:tp>=entry)){toast(long?'Long pozisyonda kâr al giriş fiyatının üstünde olmalı':'Short pozisyonda kâr al giriş fiyatının altında olmalı');return}
  const date=parseDMY(d.date);if(!date){toast('Tarihi gg/aa/yyyy biçiminde gir');return}
  const o={market,side,kind,sym,entry,qty,margin,lev,sl,tp,inst:resolveInst(d),date,note:(d.note||'').trim().slice(0,200)};
  if(id){const p=state.positions.find(x=>x.id===id);const reset=p.sl!==sl||p.tp!==tp||p.entry!==entry||p.lev!==lev||p.side!==side||p.sym!==sym;Object.assign(p,o);if(reset)p.hit={}}
  else state.positions.push({id:uid(),status:'open',hit:{},...o});
  closeSheet();ui.view='watch';ui.wtab='pos';commit(id?'Pozisyon güncellendi':'Pozisyon eklendi');checkAlerts();pxChanged();return}
 if(f.id==='fClose'){const p=state.positions.find(x=>x.id===id);if(!p)return;const exit=priceNum(p.kind,d.exit);if(!(exit>0)){toast('Çıkış fiyatını gir');return}
  const date=parseDMY(d.date);if(!date){toast('Tarihi gg/aa/yyyy biçiminde gir');return}
  p.status='closed';p.exit=exit;p.exitDate=date;closeSheet();commit('Pozisyon kapatıldı');pxChanged();return}
 if(f.id==='fCard'){const share=d.shareWith&&cardOf(d.shareWith)&&d.shareWith!==id?d.shareWith:'';
  if(!d.name.trim()){toast('Kart adını gir');return}if(!share&&!(num(d.limit)>0)){toast('Limiti gir ya da ortak limitli olduğu kartı seç');return}
  const sinceTxt=(d.since||'').trim(),since=sinceTxt?parseDMY(sinceTxt):'';if(sinceTxt&&!since){toast('Takip başlangıcını gg/aa/yyyy biçiminde gir');return}if(since&&since>todayS){toast('Takip başlangıcı bugünden ileri olamaz');return}
  const o={name:d.name.trim(),bank:d.bank.trim(),last4:(d.last4||'').replace(/\D/g,'').slice(0,4),limit:num(d.limit),shareWith:share,cutDay:Math.min(31,Math.max(1,+d.cutDay||1)),dueOffset:Math.min(31,Math.max(0,+d.dueOffset||10)),color:safeColor(d.color),minPct:+d.minPct||0,since,openBal:Math.max(0,num(d.openBal))};
  if(id)Object.assign(cardOf(id),o);else state.cards.push({id:uid(),...o});closeSheet();commit(id?'Kart güncellendi':'Kart eklendi');return}
});

/* ayarlardaki katlanır bölümler: açık olanlar yeniden çizimde açık kalsın */
document.addEventListener('toggle',e=>{const d=e.target;if(d.dataset&&d.dataset.sec){if(d.open)openSecs.add(d.dataset.sec);else openSecs.delete(d.dataset.sec)}},true);

/* noktalı sayı girişinde nasıl okunduğunu alanın altında göster ("= 0,005"): binlik/ondalık karışıklığını kaydetmeden önce yakalamak için */
function numHint(t){const kind=t.form&&t.form.elements.namedItem('kind');
 const fn=t.dataset.num==='dec'?numDec:t.dataset.num==='px'?(v=>priceNum(kind?kind.value:'',v)):num;
 let h=t.nextElementSibling;if(!h||!h.classList.contains('numhint')){h=document.createElement('small');h.className='numhint';t.after(h)}
 const v=t.value.trim();h.textContent=v.includes('.')?'= '+fn(v).toLocaleString('tr-TR',{maximumFractionDigits:8}):''}

/* bir tarihteki eldeki adet (o güne kadarki alışlar − satışlar) */
function heldAt(trades,date){let q=0;for(const t of(trades||[]).slice().sort((x,y)=>x.date<y.date?-1:x.date>y.date?1:0)){if(t.date>date)break;if(t.side==='buy')q+=+t.qty||0;else if(t.side==='sell')q-=+t.qty||0}return Math.max(0,q)}
