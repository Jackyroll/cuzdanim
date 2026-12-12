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
