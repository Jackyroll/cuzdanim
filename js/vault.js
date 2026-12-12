/* Şifreli kasa
   Sürüm 2 (bugünkü):
   - Veriyi rastgele 256 bitlik bir veri anahtarı (DEK) AES-GCM ile şifreler.
   - DEK iki ayrı kilitle saklanır: ana şifreden PBKDF2-SHA256 ile türetilen anahtarla (her zaman) ve isteğe bağlı olarak
     parmak izi / yüz tanıma passkey'inin PRF çıktısından HKDF ile türetilen anahtarla. İkisi de aynı kasayı açar.
   - Şifre değiştirmek yalnız DEK'in şifre kilidini yeniler; veri yeniden şifrelenmez, parmak izi kilidi geçerli kalır.
   - Yedek dosyası yalnız şifre kilidini taşır: başka cihazda ana şifreyle açılır.
   Sürüm 1 (eski): veri doğrudan şifreden türetilen anahtarla şifreliydi. Bu kasalar ve yedekler açılmaya devam eder;
   kasa ilk açılışta sürüm 2'ye geçer.
   Ortak: şifre ve anahtarlar diske yazılmaz, her şifrelemede yeni 12 baytlık IV kullanılır, biçim etiketi additionalData
   ile bağlanır; kayıtta artan sürüm (rev) ve oku-karşılaştır-yaz ile iki pencerede veri kaybı önlenir.
   Bu modül DOM'a ve uygulama durumuna dokunmaz; kripto kısmı Node'un Web Crypto'suyla test edilir. */

export const FORMAT='cuzdanim-vault';
export const KDF_ITER=600000; /* OWASP'ın PBKDF2-HMAC-SHA256 için önerdiği alt sınır */
export const MIN_PASSWORD=10;
const enc=new TextEncoder(),dec=new TextDecoder();
const AAD=enc.encode(FORMAT+'/v1'),AAD2=enc.encode(FORMAT+'/v2'),AAD_KEY=enc.encode(FORMAT+'/key'),BIO_INFO=enc.encode(FORMAT+'/bio');
const subtle=globalThis.crypto.subtle;
const rnd=n=>crypto.getRandomValues(new Uint8Array(n));

export function toB64(u8){let s='';for(let i=0;i<u8.length;i+=0x8000)s+=String.fromCharCode.apply(null,u8.subarray(i,i+0x8000));return btoa(s)}
export function fromB64(b){const s=atob(b);const u=new Uint8Array(s.length);for(let i=0;i<s.length;i++)u[i]=s.charCodeAt(i);return u}

export async function deriveKey(password,salt,iter=KDF_ITER){
 const base=await subtle.importKey('raw',enc.encode(String(password).normalize('NFC')),'PBKDF2',false,['deriveKey']);
 return subtle.deriveKey({name:'PBKDF2',hash:'SHA-256',salt,iterations:iter},base,{name:'AES-GCM',length:256},false,['encrypt','decrypt'])}

export const isEnvelope=e=>!!(e&&e.format===FORMAT&&e.kdf&&e.iv&&e.ct&&(e.v!==2||e.wrap));
export const kdfOf=env=>({iter:+env.kdf.iter,salt:fromB64(env.kdf.salt)});
const kdfJSON=kdf=>({name:'PBKDF2',hash:'SHA-256',iter:kdf.iter,salt:toB64(kdf.salt)});

/* yanlış şifre ya da bozuk dosyada WrongPassword fırlatır */
export class WrongPassword extends Error{constructor(){super('Şifre yanlış ya da dosya bozuk');this.name='WrongPassword'}}
export class VaultConflict extends Error{constructor(){super('Kasa başka bir pencerede değişti');this.name='VaultConflict'}}
export class VaultExists extends Error{constructor(){super('Bu cihazda zaten bir kasa var');this.name='VaultExists'}}
export class BioUnavailable extends Error{constructor(m){super(m||'Bu cihaz parmak izi / yüz tanıma ile kasa açmayı desteklemiyor');this.name='BioUnavailable'}}
const wrongOnOp=e=>{if(e&&e.name==='OperationError')throw new WrongPassword();throw e};

/* ---------- sürüm 1 (eski kasalar ve yedekler) ---------- */
export async function seal(key,kdf,obj){
 const iv=rnd(12);const ct=new Uint8Array(await subtle.encrypt({name:'AES-GCM',iv,additionalData:AAD},key,enc.encode(JSON.stringify(obj))));
 return{format:FORMAT,v:1,kdf:kdfJSON(kdf),cipher:'AES-GCM',iv:toB64(iv),ct:toB64(ct),at:Date.now()}}
export async function openWithKey(key,env){
 try{return JSON.parse(dec.decode(await subtle.decrypt({name:'AES-GCM',iv:fromB64(env.iv),additionalData:AAD},key,fromB64(env.ct))))}catch(e){wrongOnOp(e)}}

/* ---------- sürüm 2: veri anahtarı ve kilitleri ---------- */
export const newDataKey=()=>rnd(32);
export const importDataKey=raw=>subtle.importKey('raw',raw,{name:'AES-GCM'},false,['encrypt','decrypt']);
/* DEK'i bir anahtarla kilitler / açar */
export async function wrapKey(kek,raw){const iv=rnd(12);return{iv:toB64(iv),ct:toB64(new Uint8Array(await subtle.encrypt({name:'AES-GCM',iv,additionalData:AAD_KEY},kek,raw)))}}
export async function unwrapKey(kek,w){try{return new Uint8Array(await subtle.decrypt({name:'AES-GCM',iv:fromB64(w.iv),additionalData:AAD_KEY},kek,fromB64(w.ct)))}catch(e){wrongOnOp(e)}}
/* passkey PRF çıktısından (32 bayt) kilit anahtarı */
export async function bioKeyFromSecret(secret){const base=await subtle.importKey('raw',secret,'HKDF',false,['deriveKey']);
 return subtle.deriveKey({name:'HKDF',hash:'SHA-256',salt:new Uint8Array(32),info:BIO_INFO},base,{name:'AES-GCM',length:256},false,['encrypt','decrypt'])}
async function sealData(dek,obj){const iv=rnd(12);return{iv:toB64(iv),ct:toB64(new Uint8Array(await subtle.encrypt({name:'AES-GCM',iv,additionalData:AAD2},dek,enc.encode(JSON.stringify(obj)))))}}
export async function openData(dek,env){try{return JSON.parse(dec.decode(await subtle.decrypt({name:'AES-GCM',iv:fromB64(env.iv),additionalData:AAD2},dek,fromB64(env.ct))))}catch(e){wrongOnOp(e)}}
/* zarf: k = {dek, kdf, wrap, bio?}; withBio=false yedek dosyası içindir */
export async function sealV2(k,obj,withBio=true){const d=await sealData(k.dek,obj);
 const env={format:FORMAT,v:2,kdf:kdfJSON(k.kdf),wrap:k.wrap,cipher:'AES-GCM',iv:d.iv,ct:d.ct,at:Date.now()};if(withBio&&k.bio)env.bio=k.bio;return env}
/* ana şifreyle açar (sürüm 1 ya da 2); sürüm 2'de kilit bilgileri de döner */
export async function openWithPassword(password,env){const kdf=kdfOf(env);const kek=await deriveKey(password,kdf.salt,kdf.iter);
 if(env.v===2){const raw=await unwrapKey(kek,env.wrap);const dek=await importDataKey(raw);return{data:await openData(dek,env),kdf,raw,dek,wrap:env.wrap,bio:env.bio||null,v:2}}
 return{data:await openWithKey(kek,env),kdf,v:1}}
/* yeni bir şifre kilidi: yeni tuz, yeni türetilmiş anahtar */
async function passwordLock(password,raw){const kdf={iter:KDF_ITER,salt:rnd(16)};const kek=await deriveKey(password,kdf.salt,kdf.iter);return{kdf,wrap:await wrapKey(kek,raw)}}

/* ---------- ana şifre kuralı ----------
   Sızan bir yedek dosyası çevrimdışı denenebilir; bu yüzden yaygın kalıplar (takım, şehir, klavye dizisi, yıl, "şifre") reddedilir.
   Kural yalnız kasa kurulurken ve şifre değiştirilirken uygulanır; eski şifreler kilitlenmez, uyarı gösterilir. */
const WEAK_WORDS=['galatasaray','fenerbahce','besiktas','trabzonspor','bursaspor','goztepe','istanbul','ankara','izmir','antalya','bursa','adana','konya','turkiye',
 'qwerty','qwertyuiop','asdfgh','asdfghjkl','zxcvbn','sifre','parola','password','cuzdan','cuzdanim','abc','admin','welcome','iloveyou'];
const fold=s=>s.toLocaleLowerCase('tr').replace(/ı/g,'i').replace(/ş/g,'s').replace(/ğ/g,'g').replace(/ü/g,'u').replace(/ö/g,'o').replace(/ç/g,'c');
export function passwordProblem(pw){
 if(!pw||pw.length<MIN_PASSWORD)return`Şifre en az ${MIN_PASSWORD} karakter olmalı.`;
 const f=fold(pw),letters=f.replace(/[^a-z]/g,''),digits=f.replace(/\D/g,'');
 if(/^(.)\1+$/.test(f)||new Set(f).size<4)return'Bu şifre çok tekrarlı; tahmin edilmesi kolay.';
 if(/^\d+$/.test(f)||/^(0123|1234|9876)/.test(f))return'Yalnız rakamdan ya da sıralı rakamlardan oluşan şifre kolay tahmin edilir.';
 const common=WEAK_WORDS.some(w=>letters===w||(f.startsWith(w)&&f.slice(w.length).replace(/[\d\W_]/g,'')===''));
 if(common||(/^(19|20)\d\d$/.test(digits.slice(-4))&&letters.length<6))return'Bu şifre yaygın kalıplara benziyor (takım, şehir, klavye dizisi, yıl). Daha az tahmin edilebilir bir şifre seç.';
 if(passwordScore(pw)<2)return'Şifre biraz daha güçlü olmalı: daha uzun yaz ya da harf, rakam ve sembol karıştır.';
 return''}
/* kaba güç göstergesi: 0-4 */
export function passwordScore(pw){if(!pw)return 0;let s=0;if(pw.length>=8)s++;if(pw.length>=12)s++;if(/[a-zçğıöşü]/.test(pw)&&/[A-ZÇĞİÖŞÜ]/.test(pw))s++;if(/\d/.test(pw))s++;if(/[^\p{L}\d]/u.test(pw))s++;return Math.min(4,s)}

/* ---------- IndexedDB ---------- */
const DB='cuzdanim',STORE='vault',REC='main';
let dbp=null;
function db(){return dbp||(dbp=new Promise((res,rej)=>{const r=indexedDB.open(DB,1);r.onupgradeneeded=()=>r.result.createObjectStore(STORE);
 r.onsuccess=()=>{const d=r.result;d.onversionchange=()=>{d.close();dbp=null};d.onclose=()=>{dbp=null};res(d)};r.onerror=()=>{dbp=null;rej(r.error)}}))}
/* fn(objectStore, setResult) istekleri başlatır; işlem tamamlanınca sonuç döner. Kopan bağlantıda (iOS) bir kez yeniden bağlanır. */
async function tx(mode,fn,retry=true){
 try{const d=await db();return await new Promise((res,rej)=>{const t=d.transaction(STORE,mode);const st=t.objectStore(STORE);let out,set=false;
  const r=fn(st,v=>{out=v;set=true});if(r)r.onsuccess=()=>{if(!set)out=r.result};t.oncomplete=()=>res(out);t.onabort=t.onerror=()=>rej(t.error||new Error('IndexedDB işlemi tamamlanamadı'))})}
 catch(e){if(retry&&e&&(e.name==='InvalidStateError'||e.name==='TransactionInactiveError'||/clos|connection/i.test(e.message||''))){dbp=null;return tx(mode,fn,false)}throw e}}
const getRec=()=>tx('readonly',st=>st.get(REC));
/* oku → karşılaştır → yaz (tek işlem). expectRev null ise karşılaştırma yok; create true ise kayıt varken yazmaz. */
function writeRec(env,{expectRev=null,create=false}={}){
 return tx('readwrite',(st,set)=>{const g=st.get(REC);g.onsuccess=()=>{const cur=g.result;const rev=cur?(+cur.rev||0):0;
  if(create&&isEnvelope(cur)){set({exists:true});return}
  if(expectRev!==null&&rev!==expectRev){set({conflict:true});return}
  st.put({...env,rev:rev+1},REC);set({rev:rev+1})}})}
const delRec=()=>tx('readwrite',st=>st.delete(REC));

/* ---------- oturum ---------- */
/* {raw, dek, kdf, wrap, bio, rev} — kilitlenince null. raw (veri anahtarı) yalnız bellekte; kilitte sayfa yeniden yüklenir. */
let session=null;
let weak=false; /* açılan kasanın şifresi yeni kurala uymuyorsa uyarı bandı çıkar */
export const weakPassword=()=>weak;
export const markWeakPassword=v=>{weak=!!v};
export const isOpen=()=>!!session;
/* kasa var mı? okuma hatası "yok" sayılmaz, fırlatılır (yoksa kilit ekranı yerine kurulum çıkar ve kasa ezilebilir) */
export async function hasVault(){return isEnvelope(await getRec())}
/* kilit ekranı için: parmak izi kilidi kurulu mu */
export async function vaultInfo(){const r=await getRec();return{exists:isEnvelope(r),bio:!!(r&&r.v===2&&r.bio)}}
export const bioEnabled=()=>!!(session&&session.bio);

export async function createVault(password,data,{overwrite=false}={}){
 const raw=newDataKey(),dek=await importDataKey(raw),lock=await passwordLock(password,raw);const k={raw,dek,kdf:lock.kdf,wrap:lock.wrap,bio:null};
 const r=await writeRec(await sealV2(k,data),{create:!overwrite});if(r.exists)throw new VaultExists();
 session={...k,rev:r.rev};requestPersistence()}

export async function unlock(password){const rec=await getRec();if(!isEnvelope(rec))throw new Error('Kasa bulunamadı');
 const r=await openWithPassword(password,rec);
 if(r.v===2)session={raw:r.raw,dek:r.dek,kdf:r.kdf,wrap:r.wrap,bio:r.bio,rev:+rec.rev||0};
 else{/* eski kasa: yeni veri anahtarı üretilir; ilk kayıtta sürüm 2 olarak yazılır */
  const raw=newDataKey(),dek=await importDataKey(raw),lock=await passwordLock(password,raw);session={raw,dek,kdf:lock.kdf,wrap:lock.wrap,bio:null,rev:+rec.rev||0}}
 requestPersistence();return r.data}

/* yazmalar birleştirilir: art arda değişiklikte yalnızca sonuncusu şifrelenip yazılır; tüm yazmalar tek kuyruktan geçer */
let pending=null,timer=null,writing=Promise.resolve(),statusFn=()=>{},conflictFn=()=>{};
/* yazma sonucu (true / hata) bu fonksiyona bildirilir */
export const onWriteStatus=fn=>{statusFn=fn};
/* başka pencere kasayı değiştirdiyse çağrılır (uygulama kilitlenir) */
export const onConflict=fn=>{conflictFn=fn};
export function persist(data,delay=250){if(!session)return;pending=data;clearTimeout(timer);timer=setTimeout(()=>{flush()},delay)}
export function flush(){clearTimeout(timer);timer=null;if(!session||pending==null)return writing;
 const data=pending,s=session;pending=null;
 writing=writing.then(async()=>{const r=await writeRec(await sealV2(s,data),{expectRev:s.rev});
  if(r.conflict){pending=null;statusFn(new VaultConflict());conflictFn();return}s.rev=r.rev;statusFn(true)}).catch(e=>{statusFn(e)});return writing}
/* kilitleri değiştiren işlemler (şifre, parmak izi) de aynı kuyruktan geçer; next(): yeni oturum alanları */
function rekey(data,next){clearTimeout(timer);timer=null;pending=null;
 const job=writing.then(async()=>{const n={...session,...(await next())};const r=await writeRec(await sealV2(n,data),{expectRev:session.rev});
  if(r.conflict)throw new VaultConflict();session={...n,rev:r.rev}});
 writing=job.catch(()=>{});return job}

/* şifre değişimi yalnız şifre kilidini yeniler: veri anahtarı ve parmak izi kilidi aynı kalır */
export async function changePassword(oldPw,newPw,data){
 const rec=await getRec();await openWithPassword(oldPw,rec); /* eski şifre doğru mu */
 return rekey(data,async()=>passwordLock(newPw,session.raw))}

/* yedek: yalnız şifre kilidini taşır (başka cihazda ana şifreyle açılır) */
export async function exportEnvelope(data){if(!session)throw new Error('Kasa kilitli');return sealV2(session,data,false)}
/* aynı kasanın yedeği veri anahtarıyla doğrudan açılır (şifre değişmiş olsa bile); olmazsa şifre sorulur */
export async function openBackupWithSession(env){if(!session||!isEnvelope(env)||env.v!==2)return null;
 try{return await openData(session.dek,env)}catch(e){return null}}

/* ---------- parmak izi / yüz tanıma: WebAuthn passkey + PRF uzantısı ----------
   Passkey'in gizli anahtarı cihazın güvenli donanımında kalır; her doğrulamada aynı tuz için aynı 32 baytlık PRF çıktısı üretilir.
   Bu çıktıdan türetilen anahtar veri anahtarını kilitler. Uygulama passkey'in kendisini hiç görmez. */
let bioCache=false;
/* son destek denetiminin sonucu (ayarlar ekranı için) */
export const bioAvailable=()=>bioCache;
export async function bioSupported(){bioCache=await bioCheck();return bioCache}
async function bioCheck(){try{
 if(!window.PublicKeyCredential||!navigator.credentials)return false;
 if(PublicKeyCredential.getClientCapabilities){const c=await PublicKeyCredential.getClientCapabilities();if(c&&c['extension:prf']===false)return false}
 return PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable?await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable():false}catch(e){return false}}
async function prfSecret(id,salt){
 const cred=await navigator.credentials.get({publicKey:{challenge:rnd(32),allowCredentials:[{type:'public-key',id}],userVerification:'required',timeout:60000,extensions:{prf:{eval:{first:salt}}}}});
 const r=cred&&cred.getClientExtensionResults().prf;if(!r||!r.results||!r.results.first)throw new BioUnavailable();return new Uint8Array(r.results.first)}
export async function enableBio(data){if(!session)throw new Error('Kasa kilitli');const salt=rnd(32);
 const cred=await navigator.credentials.create({publicKey:{rp:{name:'Cüzdanım'},user:{id:rnd(16),name:'Cüzdanım',displayName:'Cüzdanım kasası'},challenge:rnd(32),
  pubKeyCredParams:[{type:'public-key',alg:-7},{type:'public-key',alg:-257}],authenticatorSelection:{authenticatorAttachment:'platform',residentKey:'preferred',userVerification:'required'},
  timeout:60000,extensions:{prf:{eval:{first:salt}}}}});
 const ext=cred.getClientExtensionResults().prf;if(!ext||ext.enabled===false)throw new BioUnavailable();
 const id=new Uint8Array(cred.rawId);
 /* bazı cihazlar PRF çıktısını oluşturma anında vermez: hemen bir doğrulama daha istenir */
 const secret=ext.results&&ext.results.first?new Uint8Array(ext.results.first):await prfSecret(id,salt);
 const w=await wrapKey(await bioKeyFromSecret(secret),session.raw);
 return rekey(data,async()=>({bio:{id:toB64(id),salt:toB64(salt),...w}}))}
export async function disableBio(data){if(!session)throw new Error('Kasa kilitli');return rekey(data,async()=>({bio:null}))}
export async function unlockBio(){const rec=await getRec();if(!(rec&&rec.v===2&&rec.bio))throw new BioUnavailable('Parmak izi ile açma kurulu değil');
 const secret=await prfSecret(fromB64(rec.bio.id),fromB64(rec.bio.salt));
 const raw=await unwrapKey(await bioKeyFromSecret(secret),rec.bio);const dek=await importDataKey(raw);const data=await openData(dek,rec);
 session={raw,dek,kdf:kdfOf(rec),wrap:rec.wrap,bio:rec.bio,rev:+rec.rev||0};requestPersistence();return data}

export async function lock(){try{await flush()}finally{session=null;pending=null}}
/* şifre unutulduysa tek çıkış: kasayı silmek */
export async function wipe(){session=null;pending=null;clearTimeout(timer);await delRec()}

/* tarayıcı yer darlığında veriyi kendiliğinden silmesin (Safari ana ekrana eklenmiş uygulamada zaten silmez) */
export async function requestPersistence(){try{if(navigator.storage&&navigator.storage.persist&&!(await navigator.storage.persisted()))await navigator.storage.persist()}catch(e){/* desteklenmiyor */}}
