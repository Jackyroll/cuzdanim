import {settingsSheet} from './views/settings.js';
/* Kilit ekranı, kasa kurulumu, tek pencere kilidi, otomatik kilit, şifre değiştirme, şifreli yedek ve silme akışları.
   Kripto ve depolama işleri vault.js'te; burası yalnızca kullanıcı arayüzü ve akış. */
import * as V from './vault.js';
import {freshState,set_state,state} from './store.js';
import {commit,startApp} from './app.js';
import {sampleState} from './sample.js';
import {closeSheet,openSheet,toast} from './ui/components.js';
import {esc,todayS} from './util.js';

const LOGO=`<svg class="lock-logo" viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="28" fill="#E8B44A"/><circle cx="32" cy="32" r="21" fill="none" stroke="#B8862A" stroke-width="3"/><text x="32" y="42" text-anchor="middle" font-size="28" font-weight="700" fill="#7A5514" font-family="system-ui,sans-serif">₺</text></svg>`;
const MSG_KEY='cuzdanim.lockmsg';
const root=()=>document.getElementById('lock');
let pendingData=null;   /* yedekten gelen veri: kasaya yazılacak */
let pendingRestore=null;/* uygulama açıkken geri yüklenecek yedek */
let pendingEnv=null;    /* şifresi sorulan yedek zarfı */

function screen(html){document.body.classList.add('locked');const r=root();r.hidden=false;
 r.innerHTML=`<main class="lock-in">${LOGO}<h1>Cüzdanım</h1>${html}</main>`;/* parmak izi isteği gelecekse şifre kutusu seçilmez (klavye isteğin arkasında açılmasın) */
 const i=r.querySelector('input:not([type=checkbox]):not([type=file]):not([hidden])');if(i&&!r.querySelector('[data-lk="bio"]'))setTimeout(()=>i.focus(),50)}
function leave(){document.body.classList.remove('locked');const r=root();r.hidden=true;r.innerHTML=''}
const meter=`<div class="pwmeter" aria-hidden="true"><i></i><i></i><i></i><i></i></div>`;
const RULE=`En az ${V.MIN_PASSWORD} karakter. Aklında kalacak birkaç ilgisiz kelimeyi birleştirmek (aralarına rakam ya da işaret koyarak) uzun ve güçlü bir şifre olur.`;
/* parola yöneticileri şifreyi kaydedip yüz/parmak iziyle doldurabilsin diye gizli bir kullanıcı adı alanı */
const userField=`<input type="text" name="username" autocomplete="username" value="Cüzdanım" hidden>`;
const pwField=(name,label,ac,rule=false)=>`<label class="field"><span>${label}</span><span class="pwbox"><input type="password" name="${name}" autocomplete="${ac}" required minlength="${ac==='new-password'?V.MIN_PASSWORD:1}" spellcheck="false" autocapitalize="off"><button type="button" class="pwtoggle" data-lk="pwshow" aria-label="Şifreyi göster" aria-pressed="false">göster</button></span>${rule?`<small class="hint">${RULE}</small>`:''}</label>`;
function busy(form,on,label){const b=form.querySelector('button[type=submit]');if(!b)return;if(on){b.dataset.t=b.textContent;b.textContent=label;b.disabled=true}else{b.textContent=b.dataset.t||b.textContent;b.disabled=false}}
function err(form,msg){const e=form.querySelector('.lock-err');if(e){e.textContent=msg;e.hidden=!msg}if(msg){form.classList.remove('shake');void form.offsetWidth;form.classList.add('shake')}}
const errBox='<p class="lock-err" role="alert" hidden></p>';

/* ---------- ekranlar ---------- */
function createForm(intro){return`<p class="lead">${intro}</p>
 <form id="lk-create" class="stack" novalidate>${userField}${pwField('pw','Ana şifre','new-password',true)}${meter}${pwField('pw2','Ana şifre (tekrar)','new-password')}
  <label class="chk"><input type="checkbox" name="ack"> Şifremi unutursam verilerimin kurtarılamayacağını anlıyorum.</label>${errBox}
  <button class="btn" type="submit">Kasamı oluştur</button></form>`}
function welcome(){pendingData=null;screen(createForm('Kartların, taksitlerin, harcamaların ve birikimlerin tek yerde. Hesap yok, sunucu yok: verilerin yalnızca bu cihazda, ana şifrenle şifrelenmiş olarak durur.')+`
 <div class="lock-alt"><label class="btn sec filebtn">Yedekten geri yükle<input type="file" id="lk-file" accept=".cuzdan,.json,.txt,application/json,text/plain"></label>
  <button class="link" type="button" data-lk="demo">Önce örnek verilerle dene ›</button></div>`)}
function createFor(data,intro){pendingData=data;screen(createForm(esc(intro))+`<button class="link" type="button" data-lk="welcome">‹ Geri</button>`)}
/* kilit ekranı: parmak izi kilidi kuruluysa ve cihaz destekliyorsa önce o düğme */
async function unlockScreen(){let bio=false;try{const info=await V.vaultInfo();bio=info.bio&&await V.bioSupported()}catch(e){/* şifreyle devam */}
 let msg='';try{msg=sessionStorage.getItem(MSG_KEY)||'';sessionStorage.removeItem(MSG_KEY)}catch(e){/* yok */}
 screen(`${msg?`<p class="disclaimer" style="text-align:left">${esc(msg)}</p>`:''}<p class="lead">${bio?'Kasan kilitli. Parmak izin ya da yüzünle aç.':'Kasan kilitli. Açmak için ana şifreni gir.'}</p>
 ${bio?'<button class="btn" type="button" data-lk="bio">Parmak izi / Face ID ile aç</button><p class="small muted" style="margin:0">ya da ana şifrenle aç</p>':''}
 <form id="lk-unlock" class="stack" novalidate>${userField}${pwField('pw','Ana şifre','current-password')}${errBox}<button class="${bio?'btn sec':'btn'}" type="submit">Kilidi aç</button></form>
 <button class="link" type="button" data-lk="forgot">Şifremi unuttum</button>`);
 if(bio)autoBio()}
function backupPassword(){screen(`<p class="lead">Bu yedek şifreli. Yedeği aldığın zamanki ana şifreni gir.</p>
 <form id="lk-bkpw" class="stack" novalidate>${userField}${pwField('pw','Yedeğin şifresi','current-password')}${errBox}<button class="btn" type="submit">Yedeği aç</button></form>
 <button class="link" type="button" data-lk="welcome">‹ Geri</button>`)}
function forgot(){screen(`<div class="disclaimer" style="text-align:left"><b>Şifreni kurtarmanın bir yolu yok.</b> Verilerin yalnızca senin şifrenle açılan bir anahtarla şifreli; biz de dahil kimse açamaz. Şifreli bir yedeğin varsa ve o zamanki şifreyi hatırlıyorsan, kasayı silip yedekten geri yükleyebilirsin.</div>
 <form id="lk-wipe" class="stack" novalidate><label class="field"><span>Bu cihazdaki kasayı silmek için SİL yaz</span><input name="c" autocomplete="off" autocapitalize="characters"></label>
  ${errBox}<button class="btn danger" type="submit">Kasayı sil ve baştan başla</button></form>
 <button class="link" type="button" data-lk="unlock">‹ Şifremi hatırladım</button>`)}
function otherTab(){screen(`<p class="lead">Cüzdanım bu cihazda başka bir pencerede ya da sekmede açık. Verilerin karışmaması için aynı anda yalnız bir pencerede açılabilir.</p>
 <button class="btn" type="button" data-lk="takeover">Burada aç</button><p class="small muted" style="margin:0">Diğer pencere kaydedilip kilitlenir.</p>`)}

/* ---------- açılış ---------- */
export async function boot(){
 if(!(globalThis.crypto&&crypto.subtle&&window.indexedDB)){screen(`<p class="lead">Bu tarayıcı şifreleme için gereken özellikleri sunmuyor. Uygulamayı güncel bir tarayıcıda ve https adresinden aç.</p>`);return}
 let has;try{has=await V.hasVault()}
 catch(e){screen(`<p class="lead">Kasa okunamadı: tarayıcı depolamasına şu an erişilemiyor. Verilerin silinmedi.</p><p class="small muted" style="margin:0">${esc(e&&e.message||String(e))}</p><button class="btn" type="button" data-lk="retry">Yeniden dene</button>`);return}
 V.bioSupported();has?unlockScreen():welcome()}

function enter(data){leave();startApp(data)}

/* ---------- tek pencere kilidi (Web Locks + BroadcastChannel) ----------
   İki pencere aynı anda açıkken biri diğerinin değişikliklerini ezebilir; kasa yalnız kilidi tutan pencerede açılır. */
let tabLocked=false;
function acquireTab(wait=false){if(tabLocked||!navigator.locks)return Promise.resolve(true);
 return new Promise(res=>{const opts=wait?{signal:AbortSignal.timeout?AbortSignal.timeout(6000):undefined}:{ifAvailable:true};
  navigator.locks.request('cuzdanim-kasa',opts,lock=>{if(!lock){res(false);return}tabLocked=true;res(true);return new Promise(()=>{})}).catch(()=>res(false))})}
const bc='BroadcastChannel'in window?new BroadcastChannel('cuzdanim'):null;
if(bc)bc.onmessage=e=>{if(e.data&&e.data.type==='takeover'&&V.isOpen())lockApp('Cüzdanım başka bir pencerede açıldı; burada kilitlendi.')};
V.onConflict(()=>lockApp('Kasa başka bir pencerede değişti; güvenlik için burada kilitlendi. Yeniden açınca en güncel veriler gelir.'));

/* ---------- kilit ekranı olayları ---------- */
document.addEventListener('submit',async e=>{const f=e.target;if(!f.id||!f.id.startsWith('lk-'))return;e.preventDefault();const d=Object.fromEntries(new FormData(f));
 if(f.id==='lk-create'){const p=V.passwordProblem(d.pw);if(p)return err(f,p);if(d.pw!==d.pw2)return err(f,'İki şifre aynı değil.');if(!d.ack)return err(f,'Devam etmek için şifreni unutursan verilerin kurtarılamayacağını onayla.');
  if(!(await acquireTab()))return otherTab();
  busy(f,true,'Kasa oluşturuluyor…');const data=pendingData||freshState();
  try{await V.createVault(d.pw,data);pendingData=null;V.markWeakPassword(false);enter(data);toast('Kasan hazır. Ara sıra Ayarlar’dan şifreli yedek indir.')}
  catch(x){busy(f,false);if(x instanceof V.VaultExists){toast('Bu cihazda zaten bir kasa var');unlockScreen();return}err(f,'Kasa oluşturulamadı: '+(x.message||x))}}
 if(f.id==='lk-unlock'){if(!d.pw)return err(f,'Şifreni gir.');if(!(await acquireTab()))return otherTab();busy(f,true,'Açılıyor…');
  try{const data=await V.unlock(d.pw);V.markWeakPassword(!!V.passwordProblem(d.pw));enter(data)}
  catch(x){busy(f,false);err(f,x instanceof V.WrongPassword?'Şifre yanlış.':'Kasa açılamadı: '+(x.message||x));f.pw.select()}}
 if(f.id==='lk-bkpw'){if(!(await acquireTab()))return otherTab();busy(f,true,'Açılıyor…');
  try{const r=await V.openWithPassword(d.pw,pendingEnv);pendingEnv=null;await V.createVault(d.pw,r.data);V.markWeakPassword(!!V.passwordProblem(d.pw));enter(r.data);toast('Yedek geri yüklendi. Ana şifren yedeğin şifresiyle aynı.')}
  catch(x){busy(f,false);if(x instanceof V.VaultExists){toast('Bu cihazda zaten bir kasa var');unlockScreen();return}err(f,x instanceof V.WrongPassword?'Şifre yanlış ya da dosya bozuk.':'Yedek açılamadı.')}}
 if(f.id==='lk-wipe'){if(String(d.c||'').trim().toLocaleUpperCase('tr')!=='SİL')return err(f,'Onay için SİL yaz.');await V.wipe();welcome();toast('Kasa silindi')}
});
document.addEventListener('click',async e=>{const b=e.target.closest('[data-lk]');if(!b)return;const k=b.dataset.lk;
 if(k==='pwshow'){const i=b.parentElement.querySelector('input');const show=i.type==='password';i.type=show?'text':'password';b.textContent=show?'gizle':'göster';b.setAttribute('aria-pressed',String(show));b.setAttribute('aria-label',show?'Şifreyi gizle':'Şifreyi göster');return}
 if(k==='bio'){bioUnlock(b,false);return}
 if(k==='demo'){leave();startApp(sampleState());toast('Deneme modu: hiçbir şey kaydedilmez')}
 if(k==='welcome')welcome();if(k==='unlock')unlockScreen();if(k==='forgot')forgot();if(k==='retry')boot();
 if(k==='leaveDemo')location.reload();
 if(k==='takeover'){if(bc)bc.postMessage({type:'takeover'});b.disabled=true;b.textContent='Diğer pencere kilitleniyor…';
  if(await acquireTab(true))unlockScreen();else{b.disabled=false;b.textContent='Burada aç';toast('Diğer pencere yanıt vermedi; onu kapatıp yeniden dene.')}}});
document.addEventListener('input',e=>{const t=e.target;if(t.name!=='pw'||!t.form||t.form.id!=='lk-create')return;
 const sc=V.passwordScore(t.value);t.form.querySelectorAll('.pwmeter i').forEach((x,i)=>x.className=i<sc?'on s'+sc:'')});
document.addEventListener('change',async e=>{if(e.target.id!=='lk-file'||!e.target.files[0])return;const obj=await readJSON(e.target.files[0]);e.target.value='';if(!obj)return;
 if(V.isEnvelope(obj)){pendingEnv=obj;backupPassword()}
 else createFor(obj,'Eski sürümün şifresiz yedeğini buldum. Bu cihazda şifreli saklamak için bir ana şifre belirle.')});

async function readJSON(file){try{const o=JSON.parse(await file.text());if(V.isEnvelope(o)||(o&&o.v&&Array.isArray(o.tx)))return o}catch(e){/* aşağıda */}toast('Bu dosya bir Cüzdanım yedeği değil');return null}

/* ---------- otomatik kilit ----------
   Zamanlayıcıya ek olarak odak, sayfa gösterimi ve 30 sn'de bir son etkinlikten geçen süre denetlenir (uyku sonrası gecikmesin). */
let lockTimer=null,hiddenAt=0,lastAct=Date.now();
const lockMs=()=>(+(state&&state.settings.lockMin)||5)*60e3;
export function armLock(){clearTimeout(lockTimer);lastAct=Date.now();if(V.isOpen())lockTimer=setTimeout(()=>lockApp(),lockMs())}
function idleCheck(){if(V.isOpen()&&Date.now()-lastAct>lockMs())lockApp()}
for(const ev of['pointerdown','keydown','wheel','touchstart'])document.addEventListener(ev,()=>{if(V.isOpen()&&Date.now()-lastAct>5e3)armLock()},{passive:true,capture:true});
document.addEventListener('visibilitychange',()=>{if(!V.isOpen())return;
 if(document.hidden){hiddenAt=Date.now();V.flush()}else if(hiddenAt&&Date.now()-hiddenAt>lockMs())lockApp();else idleCheck()});
window.addEventListener('focus',idleCheck);window.addEventListener('pageshow',idleCheck);{const iv=setInterval(idleCheck,30e3);if(iv&&iv.unref)iv.unref()}
window.addEventListener('pagehide',()=>{V.flush()});
/* kilit: önce kayıt biter, sonra sayfa yeniden yüklenir; böylece çözülmüş veri bellekte kalmaz */
export async function lockApp(reason){clearTimeout(lockTimer);if(!V.isOpen())return;closeSheet();
 try{await V.lock()}catch(e){/* kayıt hatası zaten bildirildi */}
 if(reason)try{sessionStorage.setItem(MSG_KEY,reason)}catch(e){/* yok */}
 location.reload()}

/* ---------- uygulama içi: şifre değiştir, yedek, geri yükle, sil ---------- */
export function pwSheet(){openSheet('Ana şifreyi değiştir',`<form id="sa-pw" class="stack" novalidate>${userField}${pwField('old','Şu anki şifre','current-password')}${pwField('pw','Yeni şifre','new-password',true)}${pwField('pw2','Yeni şifre (tekrar)','new-password')}
 <p class="hint">Değiştirdikten sonra eski yedeklerin eski şifreyle açılmaya devam eder. Yeni bir yedek indirmeni öneririm.</p>${errBox}<button class="btn" type="submit">Şifreyi değiştir</button></form>`)}

/* yedeği telefonda paylaşım menüsüyle (Dosyalar, iCloud, Drive), bilgisayarda indirme olarak verir; başarılıysa true */
export async function exportBackup({quiet=false}={}){
 if(!V.isOpen()){toast('Deneme modunda yedek alınamaz');return false}
 let env;try{env=await V.exportEnvelope(state)}catch(e){toast('Yedek oluşturulamadı');return false}
 const name=`cuzdanim-yedek-${todayS}.cuzdan`,json=JSON.stringify(env);let how='download';
 const touch=!!(window.matchMedia&&matchMedia('(pointer:coarse)').matches);const file=touch&&typeof File==='function'?new File([json],name,{type:'application/octet-stream'}):null;
 if(file&&navigator.canShare&&navigator.canShare({files:[file]})){try{await navigator.share({files:[file],title:'Cüzdanım yedeği'});how='share'}
  catch(e){if(e&&e.name==='AbortError'){toast('Yedek kaydedilmedi');return false}how='download'}}
 if(how==='download'){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([json],{type:'application/octet-stream'}));a.download=name;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},2000)}
 state.settings.lastExport=Date.now();commit();
 if(!quiet)openSheet('Yedeğin hazır',`<div class="stack"><p style="margin:0">${how==='share'?'Yedeği seçtiğin yere kaydettin.':`<b>${esc(name)}</b> dosyası İndirilenler klasörüne kaydedildi.`}</p>
 <p class="small muted" style="margin:0">Dosyayı bulutuna (iCloud, Google Drive) ya da e-postana koy. Dosya şifreli; açmak için bugünkü ana şifren gerekir. Şifreni değiştirirsen yeni bir yedek al.</p>
 ${V.weakPassword()?'<p class="disclaimer">Ana şifren önerilen kurala uymuyor. Yedek dosyası sızarsa zayıf bir şifre kolayca denenebilir; Ayarlar › Güvenlik’ten şifreni güçlendir.</p>':''}
 <button class="btn" data-sa="close">Tamam</button></div>`);
 return true}

export async function importBackupFile(file){const obj=await readJSON(file);if(!obj)return;
 if(V.isEnvelope(obj)){const same=await V.openBackupWithSession(obj).catch(()=>null);if(same)return confirmRestore(same);pendingEnv=obj;
  openSheet('Yedeğin şifresi',`<form id="sa-bkpw" class="stack" novalidate>${userField}<p class="small muted" style="margin:0">Bu yedek başka bir şifreyle alınmış. Yedeği aldığın zamanki ana şifreni gir.</p>${pwField('pw','Yedeğin şifresi','current-password')}${errBox}<button class="btn" type="submit">Yedeği aç</button></form>`);return}
 confirmRestore(obj,true)}
export function importLegacyText(txt){let o=null;try{o=JSON.parse(txt)}catch(e){/* aşağıda */}if(!(o&&o.v&&Array.isArray(o.tx)))return toast('Bu metin geçerli bir yedek değil');confirmRestore(o,true)}
const hasData=()=>!!(state&&(state.tx.length||state.cards.length||state.assets.length||state.loans.length));
function confirmRestore(data,legacy){pendingRestore=data;const offerBk=V.isOpen()&&hasData();
 openSheet('Yedeği geri yükle',`<div class="stack"><p style="margin:0">Yedekte ${(data.tx||[]).length} hareket, ${(data.cards||[]).length} kart ve ${(data.assets||[]).length} varlık var. Buradaki veriler yedektekilerle değişecek.</p>
 ${+data.v>5?'<p class="disclaimer">Bu yedek uygulamanın daha yeni bir sürümünden alınmış; bazı bilgiler bu sürümde görünmeyebilir.</p>':''}
 ${legacy?'<p class="hint">Bu, eski sürümün şifresiz yedeği. İçe aktarınca bu cihazda şifreli saklanır; şifresiz eski dosyayı sonra silmeni öneririm.</p>':''}
 ${offerBk?'<label class="chk"><input type="checkbox" id="sa-bkfirst" checked> Önce buradaki verilerin şifreli yedeğini indir</label>':''}
 <button class="btn danger" data-sa="restore">Geri yükle</button></div>`)}
export function wipeDataSheet(){openSheet('Tüm verileri sil',`<form id="sa-wipe" class="stack" novalidate><p class="disclaimer" style="text-align:left">Kartların, hareketlerin, varlıkların ve ayarların bu cihazdan silinir. Bu işlem geri alınamaz. Ana şifren aynı kalır.</p>
 ${V.isOpen()?'<label class="chk"><input type="checkbox" name="bk" checked> Önce şifreli yedek indir</label>':''}
 <label class="field"><span>Onaylamak için SİL yaz</span><input name="c" autocomplete="off" autocapitalize="characters"></label>${errBox}
 <button class="btn danger" type="submit">Verileri sil</button></form>`)}
document.addEventListener('click',async e=>{const b=e.target.closest('[data-sa]');if(!b)return;const k=b.dataset.sa;
 if(k==='close')closeSheet();
 if(k==='bioOn'){b.disabled=true;try{await V.enableBio(state);commit('Parmak izi / Face ID ile açma kuruldu');settingsSheet()}catch(x){b.disabled=false;toast(bioError(x,'Kurulamadı'))}}
 if(k==='bioOff'){try{await V.disableBio(state);commit('Parmak izi ile açma kapatıldı; ana şifrenle açarsın');settingsSheet()}catch(x){toast('Kapatılamadı: '+(x.message||x))}}
 if(k==='wipeSheet')wipeDataSheet();
 if(k==='restore'&&pendingRestore){const d=pendingRestore;const bk=document.getElementById('sa-bkfirst');
  if(bk&&bk.checked&&!(await exportBackup({quiet:true}))){toast('Önce yedek alınamadı; geri yükleme yapılmadı');return}
  pendingRestore=null;closeSheet();if(V.isOpen()){startApp(d);toast('Yedek geri yüklendi')}else createFor(d,'Yedeği şifreli saklamak için bir ana şifre belirle.')}});
document.addEventListener('submit',async e=>{const f=e.target;if(!['sa-pw','sa-bkpw','sa-wipe'].includes(f.id))return;e.preventDefault();e.stopImmediatePropagation();const d=Object.fromEntries(new FormData(f));
 if(f.id==='sa-pw'){const p=V.passwordProblem(d.pw);if(p)return err(f,p);if(d.pw!==d.pw2)return err(f,'Yeni şifreler aynı değil.');busy(f,true,'Değiştiriliyor…');
  try{await V.changePassword(d.old,d.pw,state);V.markWeakPassword(false);closeSheet();commit('Ana şifre değiştirildi. Yeni bir yedek indirmeyi unutma.')}
  catch(x){busy(f,false);err(f,x instanceof V.WrongPassword?'Şu anki şifre yanlış.':x instanceof V.VaultConflict?'Kasa başka bir pencerede değişti; yeniden aç.':'Şifre değiştirilemedi.')}}
 if(f.id==='sa-bkpw'){busy(f,true,'Açılıyor…');try{const r=await V.openWithPassword(d.pw,pendingEnv);pendingEnv=null;confirmRestore(r.data)}catch(x){busy(f,false);err(f,'Şifre yanlış ya da dosya bozuk.')}}
 if(f.id==='sa-wipe'){if(String(d.c||'').trim().toLocaleUpperCase('tr')!=='SİL')return err(f,'Onay için SİL yaz.');
  if(d.bk&&!(await exportBackup({quiet:true})))return err(f,'Yedek alınamadı; veriler silinmedi. Yedeksiz silmek için kutucuğu kaldır.');
  const s=freshState();s.settings.lastExport=state.settings.lastExport;set_state(s);closeSheet();commit('Tüm veriler silindi')}},true);

/* WebAuthn hata mesajları */
/* parmak izi ile açma; auto: kilit ekranı açılınca kendiliğinden (iptal edilirse sessizce düğmeye bırakır) */
let bioBusy=false;
async function bioUnlock(b,auto){if(bioBusy)return;if(!(await acquireTab()))return otherTab();bioBusy=true;const t=b.textContent;b.disabled=true;b.textContent='Doğrulanıyor…';
 try{enter(await V.unlockBio())}
 catch(x){b.disabled=false;b.textContent=t;if(!(auto&&x&&x.name==='NotAllowedError'))toast(bioError(x,'Parmak izi kilidi açılamadı; şifrenle aç ve Ayarlar’dan yeniden kur.'))}
 finally{bioBusy=false}}
/* sayfa görünür ve odaktayken bir kez kendiliğinden sor; arka plandaysa ekrana dönünce sor */
let autoBioDone=false;
function autoBio(){if(autoBioDone)return;const go=()=>{if(autoBioDone||document.visibilityState!=='visible')return;const b=root().querySelector('[data-lk="bio"]');if(!b)return;autoBioDone=true;document.removeEventListener('visibilitychange',go);bioUnlock(b,true)};
 if(document.visibilityState==='visible')setTimeout(go,200);else document.addEventListener('visibilitychange',go)}
function bioError(x,fallback){if(!x)return fallback;if(x.name==='NotAllowedError')return'Doğrulama iptal edildi ya da süresi doldu';
 if(x.name==='BioUnavailable')return x.message;if(x.name==='SecurityError')return'Bu adreste parmak izi kullanılamıyor (https gerekir)';return fallback}
