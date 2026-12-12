/* Şifreleme katmanı testleri (Node'un yerleşik Web Crypto'su ile) */
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {deriveKey,seal,openWithKey,openWithPassword,WrongPassword,isEnvelope,kdfOf,passwordProblem,passwordScore,toB64,fromB64} from '../js/vault.js';

const kdf={iter:1000,salt:new Uint8Array(16).fill(7)}; /* testte hız için düşük tekrar; uygulamada 600.000 */

test('şifrele-çöz: aynı veri geri gelir, zarfta açık metin yok',async()=>{
 const key=await deriveKey('Doğru-şifre-1',kdf.salt,kdf.iter);const data={tx:[{desc:'Gizli kahve',amount:42}]};
 const env=await seal(key,kdf,data);assert.ok(isEnvelope(env));assert.ok(!JSON.stringify(env).includes('Gizli'));
 assert.deepEqual(await openWithKey(key,env),data);
 assert.equal(env.kdf.iter,1000);assert.equal(fromB64(env.iv).length,12)});

test('her şifrelemede yeni IV',async()=>{const key=await deriveKey('x'.repeat(10),kdf.salt,kdf.iter);
 const a=await seal(key,kdf,{a:1}),b=await seal(key,kdf,{a:1});assert.notEqual(a.iv,b.iv);assert.notEqual(a.ct,b.ct)});

test('yanlış şifre WrongPassword fırlatır',async()=>{const key=await deriveKey('Doğru-şifre-1',kdf.salt,kdf.iter);const env=await seal(key,kdf,{a:1});
 await assert.rejects(openWithPassword('Yanlış-şifre-1',env),WrongPassword);
 const ok=await openWithPassword('Doğru-şifre-1',env);assert.deepEqual(ok.data,{a:1})});

test('değiştirilmiş şifreli metin ya da biçim etiketi reddedilir',async()=>{const key=await deriveKey('Doğru-şifre-1',kdf.salt,kdf.iter);const env=await seal(key,kdf,{a:1});
 const ct=fromB64(env.ct);ct[0]^=1;await assert.rejects(openWithKey(key,{...env,ct:toB64(ct)}),WrongPassword);
 const iv=fromB64(env.iv);iv[0]^=1;await assert.rejects(openWithKey(key,{...env,iv:toB64(iv)}),WrongPassword)});

test('Unicode şifreler NFC ile normalize edilir',async()=>{
 const composed='şifre-ÇÖĞ-2026',decomposed=composed.normalize('NFD');assert.notEqual(composed,decomposed);
 const k1=await deriveKey(composed,kdf.salt,kdf.iter);const env=await seal(k1,kdf,{ok:true});
 assert.deepEqual((await openWithPassword(decomposed,env)).data,{ok:true})});

test('zarftaki tuz ve tekrar sayısı geri okunur',async()=>{const key=await deriveKey('Doğru-şifre-1',kdf.salt,kdf.iter);const env=await seal(key,kdf,{});
 const k=kdfOf(env);assert.equal(k.iter,1000);assert.deepEqual([...k.salt],[...kdf.salt])});

test('base64 büyük veride bozulmaz',()=>{const u=new Uint8Array(200000);for(let i=0;i<u.length;i++)u[i]=i%251;assert.deepEqual(fromB64(toB64(u)),u)});

test('şifre kuralları',()=>{
 assert.ok(passwordProblem('kisa'));assert.ok(passwordProblem('aaaaaaaaaa'));assert.ok(passwordProblem('12345678'));
 assert.equal(passwordProblem('Uzun-ve-iyi-2026'),'');
 assert.ok(passwordScore('Uzun-ve-iyi-2026')>passwordScore('uzunsifre'))});

/* ---------- sürüm 2: veri anahtarı, şifre kilidi ve parmak izi kilidi ---------- */
import {newDataKey,importDataKey,wrapKey,unwrapKey,bioKeyFromSecret,sealV2,openData} from '../js/vault.js';
const lockWith=async(pw,raw,salt=new Uint8Array(16).fill(3))=>{const kdf={iter:1000,salt};return{kdf,wrap:await wrapKey(await deriveKey(pw,salt,1000),raw)}};

test('sürüm 2: şifreyle açılır, yanlış şifre reddedilir, zarfta açık metin yok',async()=>{
 const raw=newDataKey(),dek=await importDataKey(raw),l=await lockWith('Doğru-şifre-1',raw);
 const env=await sealV2({dek,...l},{tx:[{desc:'Gizli kahve'}]});
 assert.equal(env.v,2);assert.ok(isEnvelope(env));assert.ok(!JSON.stringify(env).includes('Gizli'));
 const r=await openWithPassword('Doğru-şifre-1',env);assert.equal(r.v,2);assert.deepEqual(r.data,{tx:[{desc:'Gizli kahve'}]});assert.deepEqual([...r.raw],[...raw]);
 await assert.rejects(openWithPassword('Yanlış-şifre-1',env),WrongPassword)});

test('şifre değişince veri anahtarı aynı kalır; parmak izi kilidi geçerliliğini korur',async()=>{
 const raw=newDataKey(),dek=await importDataKey(raw);const secret=new Uint8Array(32).fill(9);
 const bioW=await wrapKey(await bioKeyFromSecret(secret),raw);const bio={id:'x',salt:'y',...bioW};
 const old=await lockWith('Eski-şifre-123',raw),neu=await lockWith('Yeni-şifre-456',raw,new Uint8Array(16).fill(4));
 const env=await sealV2({dek,...neu,bio},{a:1});
 await assert.rejects(openWithPassword('Eski-şifre-123',env),WrongPassword);assert.deepEqual((await openWithPassword('Yeni-şifre-456',env)).data,{a:1});
 /* parmak izi: aynı PRF çıktısı aynı anahtarı verir ve kasayı açar */
 const raw2=await unwrapKey(await bioKeyFromSecret(secret),env.bio);assert.deepEqual(await openData(await importDataKey(raw2),env),{a:1});
 await assert.rejects(unwrapKey(await bioKeyFromSecret(new Uint8Array(32).fill(8)),env.bio),WrongPassword);void old});

test('yedek zarfı parmak izi kilidini taşımaz; aynı kasanın anahtarıyla doğrudan açılır',async()=>{
 const raw=newDataKey(),dek=await importDataKey(raw),l=await lockWith('Doğru-şifre-1',raw);
 const bk=await sealV2({dek,...l,bio:{id:'x',salt:'y',iv:'a',ct:'b'}},{a:2},false);
 assert.equal(bk.bio,undefined);assert.deepEqual(await openData(dek,bk),{a:2})});

test('eski (sürüm 1) kasa ve yedekler açılmaya devam eder',async()=>{
 const key=await deriveKey('Doğru-şifre-1',kdf.salt,kdf.iter);const env=await seal(key,kdf,{eski:true});
 const r=await openWithPassword('Doğru-şifre-1',env);assert.equal(r.v,1);assert.deepEqual(r.data,{eski:true})});

test('kurcalanmış kilit reddedilir; kilidi olmayan sürüm 2 zarfı geçersizdir',async()=>{
 const raw=newDataKey(),dek=await importDataKey(raw),l=await lockWith('Doğru-şifre-1',raw);const env=await sealV2({dek,...l},{a:1});
 const ct=fromB64(env.wrap.ct);ct[3]^=1;await assert.rejects(openWithPassword('Doğru-şifre-1',{...env,wrap:{...env.wrap,ct:toB64(ct)}}),WrongPassword);
 assert.equal(isEnvelope({...env,wrap:undefined}),false)});
