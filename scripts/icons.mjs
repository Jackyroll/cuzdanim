// uygulama ikonlarını bağımlılıksız üretir: petrol yeşili zemin üzerinde altın para (maskable güvenli alan içinde)
import fs from 'fs';import zlib from 'zlib';
function png(size){const px=Buffer.alloc(size*size*4);const c=size/2;
 const set=(x,y,[r,g,b])=>{const i=(y*size+x)*4;px[i]=r;px[i+1]=g;px[i+2]=b;px[i+3]=255};
 const bg=[15,110,106],gold=[232,180,74],ring=[184,134,42],dark=[122,85,20];
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){const d=Math.hypot(x+.5-c,y+.5-c)/size;let col=bg;
  if(d<0.30)col=gold;if(d>0.225&&d<0.25)col=ring;
  // ₺ benzeri dikey çubuk ve iki eğik çizgi
  const u=(x+.5-c)/size,v=(y+.5-c)/size;
  if(d<0.2){if(Math.abs(u+0.02)<0.022&&v>-0.13&&v<0.12)col=dark;
   for(const k of[-0.03,0.03])if(Math.abs((v-k)+0.45*(u+0.02))<0.016&&u>-0.09&&u<0.07)col=dark;
   if(v>0.09&&v<0.12&&u>-0.04&&u<0.09)col=dark}
  set(x,y,col)}
 const raw=Buffer.alloc((size*4+1)*size);for(let y=0;y<size;y++){raw[y*(size*4+1)]=0;px.copy(raw,y*(size*4+1)+1,y*size*4,(y+1)*size*4)}
 const crc=b=>{let c,t=[];for(let n=0;n<256;n++){c=n;for(let k=0;k<8;k++)c=c&1?0xedb88320^(c>>>1):c>>>1;t[n]=c>>>0}let r=0xffffffff;for(const x of b)r=t[(r^x)&255]^(r>>>8);return(r^0xffffffff)>>>0};
 const chunk=(type,data)=>{const l=Buffer.alloc(4);l.writeUInt32BE(data.length);const td=Buffer.concat([Buffer.from(type),data]);const cr=Buffer.alloc(4);cr.writeUInt32BE(crc(td));return Buffer.concat([l,td,cr])};
 const ih=Buffer.alloc(13);ih.writeUInt32BE(size,0);ih.writeUInt32BE(size,4);ih[8]=8;ih[9]=6;
 return Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),chunk('IHDR',ih),chunk('IDAT',zlib.deflateSync(raw,{level:9})),chunk('IEND',Buffer.alloc(0))])}
for(const s of[192,512])fs.writeFileSync(`icons/icon-${s}.png`,png(s));
fs.writeFileSync('icons/icon.svg',`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="14" fill="#0F6E6A"/><circle cx="32" cy="32" r="19" fill="#E8B44A"/><circle cx="32" cy="32" r="15" fill="none" stroke="#B8862A" stroke-width="1.6"/><text x="32" y="40" text-anchor="middle" font-size="22" font-weight="700" fill="#7A5514" font-family="system-ui,sans-serif">₺</text></svg>\n`);
console.log('icons ok');
