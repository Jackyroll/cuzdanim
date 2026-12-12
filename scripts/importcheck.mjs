// her adlandırılmış import'un hedef modülde export edildiğini doğrular
import fs from 'fs';import path from 'path';import * as acorn from 'acorn';
const files=[];(function rd(d){for(const f of fs.readdirSync(d)){const p=path.join(d,f);fs.statSync(p).isDirectory()?rd(p):p.endsWith('.js')&&files.push(p)}})(process.argv[2]);
const exp={},imp=[];
for(const f of files){const ast=acorn.parse(fs.readFileSync(f,'utf8'),{ecmaVersion:'latest',sourceType:'module'});const e=new Set();
 for(const n of ast.body){if(n.type==='ExportNamedDeclaration'){if(n.declaration){const d=n.declaration;if(d.id)e.add(d.id.name);else d.declarations.forEach(x=>e.add(x.id.name))}n.specifiers.forEach(s=>e.add(s.exported.name))}
  if(n.type==='ImportDeclaration')imp.push([f,path.resolve(path.dirname(f),n.source.value),n.specifiers.filter(s=>s.type==='ImportSpecifier').map(s=>s.imported.name)])}
 exp[path.resolve(f)]=e}
let bad=0;for(const[f,t,names]of imp){if(!exp[t]){console.log(f,'-> missing module',t);bad++;continue}for(const n of names)if(!exp[t].has(n)){console.log(f,'imports missing',n,'from',path.basename(t));bad++}}
console.log(bad?bad+' problems':'all imports resolve');
