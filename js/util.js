export const $=s=>document.querySelector(s);
export const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export const uid=()=>Math.random().toString(36).slice(2,10);
export const pad=n=>String(n).padStart(2,'0');
export const ymd=d=>d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());
export const pd=s=>{const[y,m,d]=s.split('-').map(Number);return new Date(y,m-1,d)};
export const TODAY=new Date();
TODAY.setHours(0,0,0,0);
export const todayS=ymd(TODAY);
export const dim=(y,m)=>new Date(y,m+1,0).getDate();
export const mIdx=s=>{const d=typeof s==='string'?pd(s):s;return d.getFullYear()*12+d.getMonth()};
export const idxDate=i=>new Date(Math.floor(i/12),i%12,1);
/* gg/aa/yyyy */
export const toDMY=s=>{if(!s)return'';const[y,m,d]=s.split('-');return d+'/'+m+'/'+y};
export function parseDMY(s){const m=/^\s*(\d{1,2})[\/.\-](\d{1,2})[\/.\-](\d{4})\s*$/.exec(s||'');if(!m)return null;const d=+m[1],mo=+m[2],y=+m[3];if(mo<1||mo>12||d<1||d>dim(y,mo-1)||y<1990||y>2100)return null;return y+'-'+pad(mo)+'-'+pad(d)}
export const MASK='****';
/* gizleme modu: store kendini kaydeder, böylece util başka modüle bağımlı olmaz */
let hideSource=()=>false;
export const setHideSource=f=>{hideSource=f};
export const hid=()=>hideSource();
export const NF=new Intl.NumberFormat('tr-TR',{style:'currency',currency:'TRY',minimumFractionDigits:2,maximumFractionDigits:2});
export const NF0=new Intl.NumberFormat('tr-TR',{style:'currency',currency:'TRY',maximumFractionDigits:0});
/* negatiflerde tipografik eksi (−) kullan: kısa çizgi ile karışmasın */
const minus=t=>t.replace(/^-/,'−');
export const fm=n=>hid()?MASK:minus(NF.format(n||0)), fm0=n=>hid()?MASK:minus(NF0.format(Math.round(n||0))), fc=n=>hid()?MASK:compact(n);
/* kısa tutar: "8,2 bin ₺", "1,3 mn ₺" (Intl'in Türkçe "B" kısaltması "billion" ile karışıyor) */
function compact(n){const a=Math.abs(n||0),sg=n<0?'−':'';const f=(x,u)=>sg+x.toLocaleString('tr-TR',{maximumFractionDigits:1})+' '+u+' ₺';
 return a>=1e9?f(a/1e9,'mr'):a>=1e6?f(a/1e6,'mn'):a>=1e3?f(a/1e3,'bin'):sg+Math.round(a).toLocaleString('tr-TR')+' ₺'}
export const fmIn=n=>String(n).replace('.',',');
export const fmMonth=i=>new Intl.DateTimeFormat('tr-TR',{month:'long',year:'numeric'}).format(idxDate(i));
export const fmMonthName=i=>new Intl.DateTimeFormat('tr-TR',{month:'long'}).format(idxDate(i));
export const fmMonS=i=>new Intl.DateTimeFormat('tr-TR',{month:'short'}).format(idxDate(i));
export const fmDate=d=>new Intl.DateTimeFormat('tr-TR',{day:'numeric',month:'long'}).format(typeof d==='string'?pd(d):d);
/* yıl farklıysa yılı da yazar: "1 Temmuz 2027" */
export const fmDateY=d=>{const x=typeof d==='string'?pd(d):d;return new Intl.DateTimeFormat('tr-TR',x.getFullYear()===TODAY.getFullYear()?{day:'numeric',month:'long'}:{day:'numeric',month:'long',year:'numeric'}).format(x)};
export const fmDateL=d=>new Intl.DateTimeFormat('tr-TR',{day:'numeric',month:'long',weekday:'long'}).format(typeof d==='string'?pd(d):d);
export const pct=n=>(n>=0?'+':'−')+'%'+Math.abs(n).toLocaleString('tr-TR',{maximumFractionDigits:2});
/* Sayı okuyucu. Hem nokta hem virgül varsa sondaki ondalıktır ("1.234,56", "95,123.45").
   Tek tür ayraç birden çok kez geçiyorsa binliktir ("1.234.567"). Tek virgül ondalıktır ("847,50").
   Tek nokta: tutarlarda (num) "60.000" gibi 1-3 hane + nokta + 3 hane binlik sayılır; "0.005" ve "12.5" ondalıktır.
   Adet, fiyat ve oranlarda (numDec) tek nokta her zaman ondalıktır ("2.345" BTC = 2,345). */
const THOUSANDS={'.':/^\d{1,3}(\.\d{3})+$/,',':/^\d{1,3}(,\d{3})+$/};
function parseNum(v,dotIsDecimal){
 if(typeof v==='number')return isFinite(v)?v:0;
 let s=String(v??'').trim().replace(/\s/g,'').replace(/[₺%$]|TL/gi,'');if(!s)return 0;
 const neg=/^[-−]/.test(s);s=s.replace(/^[-−+]/,'');
 const dots=(s.match(/\./g)||[]).length,commas=(s.match(/,/g)||[]).length;
 if(dots&&commas){const dec=s.lastIndexOf('.')>s.lastIndexOf(',')?'.':',';s=s.split(dec==='.'?',':'.').join('').replace(dec,'.')}
 else if(commas>1||dots>1){const sep=commas>1?',':'.';if(!THOUSANDS[sep].test(s))return 0;s=s.split(sep).join('')}
 else if(commas)s=s.replace(',','.');
 else if(dots&&!dotIsDecimal&&/^[1-9]\d{0,2}\.\d{3}$/.test(s))s=s.replace('.','');
 const n=parseFloat(s);return isFinite(n)?(neg?-n:n):0}
export const num=v=>parseNum(v,false);
export const numDec=v=>parseNum(v,true);
export const norm=s=>String(s||'').toLocaleLowerCase('tr-TR').replace(/[0-9.,;:!?\-_/()#*'"]+/g,' ').replace(/\s+/g,' ').trim();
export const ICON={
 home:'<path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',
 card:'<rect x="2.5" y="5" width="19" height="14" rx="2.5"/><path d="M2.5 10h19M6 15h4"/>',
 plus:'<path d="M12 5v14M5 12h14"/>',
 list:'<path d="M8 6h13M8 12h13M8 18h13M3.5 6h.01M3.5 12h.01M3.5 18h.01"/>',
 layers:'<path d="m12 3 9 5-9 5-9-5z"/><path d="m3 13 9 5 9-5"/>',
 trend:'<path d="M3 17l6-6 4 4 8-8"/><path d="M15 7h6v6"/>',
 gear:'<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1A1.7 1.7 0 0 0 4.6 9a1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
 pin:'<path d="M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/>',
 back:'<path d="m15 18-6-6 6-6"/>',
 close:'<path d="M6 6l12 12M18 6 6 18"/>',
 cal:'<rect x="3" y="4.5" width="18" height="16" rx="2"/><path d="M3 9.5h18M8 3v3M16 3v3"/>',
 eye:'<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
 eyeoff:'<path d="M3 3l18 18"/><path d="M10.6 5.1A10.6 10.6 0 0 1 12 5c6.4 0 10 7 10 7a17.6 17.6 0 0 1-3.2 4.1M6.6 6.6C3.7 8.4 2 12 2 12s3.6 7 10 7c1.9 0 3.5-.5 4.9-1.3"/><path d="M9.9 9.9a3 3 0 0 0 4.2 4.2"/>',
 wallet:'<path d="M3 7a2 2 0 0 1 2-2h13v4"/><path d="M3 7v11a2 2 0 0 0 2 2h15V9H5a2 2 0 0 1-2-2z"/><path d="M16.5 14.5h.01"/>',
 bell:'<path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/>',
 mic:'<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/>',
 ext:'<path d="M14 4h6v6"/><path d="M20 4 10 14"/><path d="M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/>'
};
export const ic=(n,sw=2)=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICON[n]}</svg>`;
export function hexOk(h){return/^#[0-9a-f]{6}$/i.test(h||'')}
export function toRgb(h){const n=parseInt(h.slice(1),16);return[n>>16&255,n>>8&255,n&255]}
export function toHex(rgb){return'#'+rgb.map(v=>Math.max(0,Math.min(255,Math.round(v))).toString(16).padStart(2,'0')).join('')}
export function mix(a,b,t){const x=toRgb(a),y=toRgb(b);return toHex(x.map((v,i)=>v+(y[i]-v)*t))}
export function toHsl(h){let[r,g,b]=toRgb(h).map(v=>v/255);const mx=Math.max(r,g,b),mn=Math.min(r,g,b);let H=0,S=0;const L=(mx+mn)/2;
 if(mx!==mn){const d=mx-mn;S=L>.5?d/(2-mx-mn):d/(mx+mn);H=mx===r?(g-b)/d+(g<b?6:0):mx===g?(b-r)/d+2:(r-g)/d+4;H*=60}return[Math.round(H),Math.round(S*100),Math.round(L*100)]}
export function fromHsl(H,S,L){S/=100;L/=100;const k=n=>(n+H/30)%12,a=S*Math.min(L,1-L),f=n=>L-a*Math.max(-1,Math.min(k(n)-3,9-k(n),1));return toHex([f(0)*255,f(8)*255,f(4)*255])}
export function lum(h){h=h.replace('#','');if(h.length===3)h=h.split('').map(x=>x+x).join('');const n=parseInt(h,16);const c=[n>>16&255,n>>8&255,n&255].map(v=>{v/=255;return v<=.03928?v/12.92:Math.pow((v+.055)/1.055,2.4)});return .2126*c[0]+.7152*c[1]+.0722*c[2]}
export function shade(h,p){h=h.replace('#','');const n=parseInt(h,16);let r=n>>16&255,g=n>>8&255,b=n&255;const f=v=>Math.max(0,Math.min(255,Math.round(v+(p<0?v*p:(255-v)*p))));return'#'+[f(r),f(g),f(b)].map(v=>v.toString(16).padStart(2,'0')).join('')}
export const fmQ=v=>v==null?'—':NF.format(v);
export const fmNative=(v,cur)=>v==null?'':v.toLocaleString('tr-TR',{maximumFractionDigits:v<1?6:2})+' '+cur;
export const fmTime=t=>new Intl.DateTimeFormat('tr-TR',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'}).format(new Date(t));
export function fmU(v,unit,signed){if(v==null||!isFinite(v))return'—';const a=Math.abs(v);const s=a.toLocaleString('tr-TR',{minimumFractionDigits:2,maximumFractionDigits:a>=100?2:a>=1?4:6});
 const sg=v<0?'−':signed&&v>0?'+':'';return unit==='TRY'?sg+s+' ₺':unit==='USD'?sg+'$'+s:sg+s+' '+unit}
export function rel(t){if(!t)return'';const m=Math.round((Date.now()-t)/6e4);if(m<1)return'şimdi';if(m<60)return m+' dk önce';const h=Math.round(m/60);if(h<24)return h+' sa önce';return Math.round(h/24)+' gün önce'}
export const safeColor=c=>/^#[0-9a-f]{6}$/i.test(c||'')?c:'#7D8A87';
export const pctTR=v=>'%'+(+v).toLocaleString('tr-TR',{maximumFractionDigits:2});
