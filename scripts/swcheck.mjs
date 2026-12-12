// sw.js'teki önbellek listesinin tüm js dosyalarını içerdiğini ve olmayan dosya içermediğini denetler
import fs from 'fs';import path from 'path';
const files=[];(function rd(d){for(const f of fs.readdirSync(d)){const p=path.posix.join(d,f);fs.statSync(p).isDirectory()?rd(p):p.endsWith('.js')&&files.push('./'+p)}})('js');
const sw=fs.readFileSync('sw.js','utf8');const listed=[...sw.matchAll(/'(\.\/[^']*)'/g)].map(m=>m[1]);
const missing=files.filter(f=>!listed.includes(f));const extra=listed.filter(f=>f!=='./'&&!fs.existsSync(f));
if(missing.length||extra.length){console.log('sw.js listesi güncel değil.',missing.length?'Eksik: '+missing.join(', '):'',extra.length?'Olmayan: '+extra.join(', '):'');process.exitCode=1}else console.log('sw.js önbellek listesi güncel');
