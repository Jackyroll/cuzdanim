// Döngüsel import güvenliği: bir modül yüklenirken (fonksiyon gövdesi dışında) başka modülden aldığı bir adı kullanıyorsa
// ve o modül geri dönüp bu modüle ulaşabiliyorsa, yükleme sırasına göre "tanımlanmadan kullanım" (TDZ) hatası çıkabilir.
// Kullanım: node scripts/initcheck.mjs js
import fs from 'fs';import path from 'path';import * as acorn from 'acorn';import * as walk from 'acorn-walk';
const root=path.resolve(process.argv[2]||'js');const files=[];
(function rd(d){for(const f of fs.readdirSync(d)){const p=path.join(d,f);fs.statSync(p).isDirectory()?rd(p):p.endsWith('.js')&&files.push(p)}})(root);
const deps={},uses={};
for(const f of files){const ast=acorn.parse(fs.readFileSync(f,'utf8'),{ecmaVersion:'latest',sourceType:'module'});
 const from={};deps[f]=new Set();
 for(const n of ast.body)if(n.type==='ImportDeclaration'||(n.type==='ExportNamedDeclaration'&&n.source)){const t=path.resolve(path.dirname(f),n.source.value);deps[f].add(t);if(n.type==='ImportDeclaration')n.specifiers.forEach(s=>from[s.local.name]=t)}
 const hits=new Map();
 for(const n of ast.body){if(n.type==='ImportDeclaration'||n.type==='FunctionDeclaration')continue;const tgt=n.type==='ExportNamedDeclaration'?n.declaration:n;if(!tgt||tgt.type==='FunctionDeclaration')continue;
  walk.recursive(tgt,null,{Function(){},ArrowFunctionExpression(){},FunctionExpression(){},Identifier(x){if(from[x.name])hits.set(x.name,from[x.name])}})}
 uses[f]=hits}
const reaches=(a,b,seen=new Set())=>{if(a===b)return true;if(seen.has(a))return false;seen.add(a);for(const d of deps[a]||[])if(reaches(d,b,seen))return true;return false};
let bad=0;
for(const[f,hits]of Object.entries(uses))for(const[name,mod]of hits)if(reaches(mod,f)){console.log(`${path.relative(root,f)}: '${name}' yüklenirken kullanılıyor ve ${path.relative(root,mod)} döngüyle geri dönüyor`);bad++}
console.log(bad?`${bad} döngüsel yükleme riski`:'döngüsel yükleme riski yok');process.exitCode=bad?1:0;
