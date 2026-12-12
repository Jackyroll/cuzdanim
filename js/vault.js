/* Şifreli kasa
   Veriler, ana şifreden PBKDF2-SHA256 ile türetilen 256 bitlik AES-GCM anahtarıyla şifrelenip IndexedDB'de saklanır.
   - Şifre hiçbir yere yazılmaz. Anahtar yalnızca uygulama açıkken bellekte durur ve dışa aktarılamaz (extractable: false).
   - Her şifrelemede yeni, rastgele 12 baytlık IV kullanılır; biçim etiketi additionalData ile şifreli metne bağlanır.
   - Yedek dosyası kasayla aynı zarftır: tuz ve tekrar sayısı içinde yazar, açmak için aynı şifre gerekir.
   - Kayıtta her yazmada artan bir sürüm (rev) tutulur. Yazma aynı işlemde oku-karşılaştır-yaz yapar: kasa arada başka
     bir pencereden değiştiyse eski durum yenisinin üstüne yazılmaz, çakışma bildirilir.
   Bu modül DOM'a ve uygulama durumuna dokunmaz; testlerde Node'un Web Crypto'suyla da çalışır. */

export const FORMAT='cuzdanim-vault';
export const KDF_ITER=600000; /* OWASP'ın PBKDF2-HMAC-SHA256 için önerdiği alt sınır */
export const MIN_PASSWORD=10;
const AAD=new TextEncoder().encode(FORMAT+'/v1');
const enc=new TextEncoder(),dec=new TextDecoder();
const subtle=globalThis.crypto.subtle;

export function toB64(u8){let s='';for(let i=0;i<u8.length;i+=0x8000)s+=String.fromCharCode.apply(null,u8.subarray(i,i+0x8000));return btoa(s)}
export function fromB64(b){const s=atob(b);const u=new Uint8Array(s.length);for(let i=0;i<s.length;i++)u[i]=s.charCodeAt(i);return u}

export async function deriveKey(password,salt,iter=KDF_ITER){
 const base=await subtle.importKey('raw',enc.encode(String(password).normalize('NFC')),'PBKDF2',false,['deriveKey']);
 return subtle.deriveKey({name:'PBKDF2',hash:'SHA-256',salt,iterations:iter},base,{name:'AES-GCM',length:256},false,['encrypt','decrypt'])}

/* nesneyi şifreleyip zarfa koyar */
export async function seal(key,kdf,obj){
 const iv=crypto.getRandomValues(new Uint8Array(12));
 const ct=new Uint8Array(await subtle.encrypt({name:'AES-GCM',iv,additionalData:AAD},key,enc.encode(JSON.stringify(obj))));
 return{format:FORMAT,v:1,kdf:{name:'PBKDF2',hash:'SHA-256',iter:kdf.iter,salt:toB64(kdf.salt)},cipher:'AES-GCM',iv:toB64(iv),ct:toB64(ct),at:Date.now()}}

export const isEnvelope=e=>!!(e&&e.format===FORMAT&&e.kdf&&e.iv&&e.ct);
export const kdfOf=env=>({iter:+env.kdf.iter,salt:fromB64(env.kdf.salt)});

/* yanlış şifre ya da bozuk dosyada WrongPassword fırlatır */
export class WrongPassword extends Error{constructor(){super('Şifre yanlış ya da dosya bozuk');this.name='WrongPassword'}}
export class VaultConflict extends Error{constructor(){super('Kasa başka bir pencerede değişti');this.name='VaultConflict'}}
export class VaultExists extends Error{constructor(){super('Bu cihazda zaten bir kasa var');this.name='VaultExists'}}
export async function openWithKey(key,env){
 try{return JSON.parse(dec.decode(await subtle.decrypt({name:'AES-GCM',iv:fromB64(env.iv),additionalData:AAD},key,fromB64(env.ct))))}
 catch(e){if(e&&e.name==='OperationError')throw new WrongPassword();throw e}}
export async function openWithPassword(password,env){const k=kdfOf(env);const key=await deriveKey(password,k.salt,k.iter);return{data:await openWithKey(key,env),key,kdf:k}}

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
let session=null; /* {key, kdf, rev} — kilitlenince null */
let weak=false; /* açılan kasanın şifresi yeni kurala uymuyorsa uyarı bandı çıkar */
export const weakPassword=()=>weak;
export const markWeakPassword=v=>{weak=!!v};
export const isOpen=()=>!!session;
/* kasa var mı? okuma hatası "yok" sayılmaz, fırlatılır (yoksa kilit ekranı yerine kurulum çıkar ve kasa ezilebilir) */
export async function hasVault(){return isEnvelope(await getRec())}

export async function createVault(password,data,{overwrite=false}={}){
 const kdf={iter:KDF_ITER,salt:crypto.getRandomValues(new Uint8Array(16))};
 const key=await deriveKey(password,kdf.salt,kdf.iter);
 const r=await writeRec(await seal(key,kdf,data),{create:!overwrite});if(r.exists)throw new VaultExists();
 session={key,kdf,rev:r.rev};requestPersistence()}

export async function unlock(password){const rec=await getRec();if(!isEnvelope(rec))throw new Error('Kasa bulunamadı');
 const r=await openWithPassword(password,rec);session={key:r.key,kdf:r.kdf,rev:+rec.rev||0};requestPersistence();return r.data}

/* yazmalar birleştirilir: art arda değişiklikte yalnızca sonuncusu şifrelenip yazılır; tüm yazmalar tek kuyruktan geçer */
let pending=null,timer=null,writing=Promise.resolve(),statusFn=()=>{},conflictFn=()=>{};
/* yazma sonucu (true / hata) bu fonksiyona bildirilir */
export const onWriteStatus=fn=>{statusFn=fn};
/* başka pencere kasayı değiştirdiyse çağrılır (uygulama kilitlenir) */
export const onConflict=fn=>{conflictFn=fn};
export function persist(data,delay=250){if(!session)return;pending=data;clearTimeout(timer);timer=setTimeout(()=>{flush()},delay)}
export function flush(){clearTimeout(timer);timer=null;if(!session||pending==null)return writing;
 const data=pending,s=session;pending=null;
 writing=writing.then(async()=>{const r=await writeRec(await seal(s.key,s.kdf,data),{expectRev:s.rev});
  if(r.conflict){pending=null;statusFn(new VaultConflict());conflictFn();return}s.rev=r.rev;statusFn(true)}).catch(e=>{statusFn(e)});return writing}

/* şifre değişimi de aynı kuyruktan geçer: arada gelen bir kayıt eski anahtarla yazılıp yeni şifreyi geçersiz kılamaz */
export async function changePassword(oldPw,newPw,data){
 const rec=await getRec();await openWithPassword(oldPw,rec); /* eski şifre doğru mu */
 clearTimeout(timer);timer=null;pending=null;
 const job=writing.then(async()=>{const kdf={iter:KDF_ITER,salt:crypto.getRandomValues(new Uint8Array(16))};const key=await deriveKey(newPw,kdf.salt,kdf.iter);
  const r=await writeRec(await seal(key,kdf,data),{expectRev:session.rev});if(r.conflict)throw new VaultConflict();session={key,kdf,rev:r.rev}});
 writing=job.catch(()=>{});return job}

export async function exportEnvelope(data){if(!session)throw new Error('Kasa kilitli');return seal(session.key,session.kdf,data)}
/* aynı kasadan alınmış yedek mevcut anahtarla açılır; değilse şifre gerekir */
export async function openBackupWithSession(env){if(!session||!isEnvelope(env))return null;
 const k=kdfOf(env);if(k.iter!==session.kdf.iter||toB64(k.salt)!==toB64(session.kdf.salt))return null;
 return openWithKey(session.key,env)}

export async function lock(){try{await flush()}finally{session=null;pending=null}}
/* şifre unutulduysa tek çıkış: kasayı silmek */
export async function wipe(){session=null;pending=null;clearTimeout(timer);await delRec()}

/* tarayıcı yer darlığında veriyi kendiliğinden silmesin (Safari ana ekrana eklenmiş uygulamada zaten silmez) */
export async function requestPersistence(){try{if(navigator.storage&&navigator.storage.persist&&!(await navigator.storage.persisted()))await navigator.storage.persist()}catch(e){/* desteklenmiyor */}}
