import {DEFAULT_CATS,DEFAULT_INC,DEFAULT_INSTS,RATES_AT,RATE_DEFAULTS,RULES_AT,RULE_DEFAULTS,defaultRates,defaultRules} from './config.js';
import {recalcBalances} from './finance/ledger.js';
import {invalidate} from './finance/memo.js';
import {TODAY,mIdx,safeColor,setHideSource,todayS,uid,ymd} from './util.js';
import {onWriteStatus,persist} from './vault.js';

export let state;
/* son şifreli yazma başarılı mı (başarısızsa üstte uyarı çıkar) */
export let storageOK=true;
onWriteStatus(r=>{storageOK=r===true;if(!storageOK)console.error('Kayıt başarısız',r)});
setHideSource(()=>!!(state&&state.settings.hide));
export function freshState(){return{v:5,subs:[],recurring:[],loans:[],goals:[],budgets:{},budgetAlerts:{},settings:{rates:defaultRates(),ratesAt:RATES_AT,rules:defaultRules(),rulesAt:RULES_AT,lockMin:5,lastExport:0,createdAt:Date.now(),theme:'system',accent:'#0F6E6A',bg:'#14202E',small:200,window:10,minPct:20,ignored:[],subIgnored:[],hide:false,webNotify:false},categories:DEFAULT_CATS.map(c=>({...c})),incomeCats:DEFAULT_INC.map(c=>({...c})),insts:DEFAULT_INSTS.map(c=>({...c})),cards:[],assets:[],tx:[],watch:[],positions:[],alerts:[],quotes:{},px:{on:false,at:0},sample:false}}
/* ---------- içe aktarılan verinin doğrulanması ----------
   Yedek dosyası kullanıcının elinden gelir; içindeki sayı, tarih ve renk alanları tiplerine zorlanır.
   Metin alanları ekrana her zaman esc() ile basılır; burada yalnızca metne çevrilir. */
const NUM_KEYS=new Set(['amount','total','inst','rate','limit','cutDay','dueOffset','minPct','value','cost','qty','price','drate','base','principal','term','payment','balance','krate',
 'day','dow','entry','margin','lev','sl','tp','exit','target','saved','openBal','addedPrice','realized','rcost','fee','baseTs','ts','upd','lastExport','createdAt','lockMin','small','window']);
const DATE_KEYS=new Set(['date','mat','baseDate','start','due','since','lastDate','last','exitDate']);
const STR_KEYS=new Set(['id','name','desc','loc','note','bank','last4','code','aname','catId','source','acct','shareWith','recId','loanId','assetId','inst','key','sym','kind','type','status','market','side','cycle','freq','from','to']);
const okDate=v=>typeof v==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(v)&&!isNaN(new Date(v+'T00:00:00'));
function clean(o,depth=0){if(!o||typeof o!=='object'||depth>4)return;
 for(const k of Object.keys(o)){const v=o[k];
  if(k==='__proto__'||k==='constructor'||k==='prototype'){delete o[k];continue}
  if(NUM_KEYS.has(k)&&!(k==='inst'&&typeof v==='string'&&isNaN(+v))){if(v===''||v==null)continue;const n=+v;o[k]=isFinite(n)?n:0;continue}
  if(DATE_KEYS.has(k)){if(v&&!okDate(v))o[k]=k==='date'?todayS:'';continue}
  if(k==='color'){o[k]=safeColor(v);continue}
  if(STR_KEYS.has(k)&&v!=null&&typeof v!=='string'&&typeof v!=='number'){o[k]=String(v);continue}
  if(v&&typeof v==='object')clean(v,depth+1)}}
export function sanitize(s){
 for(const k of['categories','incomeCats','insts','cards','assets','tx','watch','positions','alerts','subs','recurring','loans','goals'])if(Array.isArray(s[k]))s[k]=s[k].filter(x=>x&&typeof x==='object');
 for(const k of['categories','incomeCats','insts','cards','assets','tx','watch','positions','subs','recurring','loans','goals'])if(Array.isArray(s[k]))s[k].forEach(x=>clean(x));
 for(const c of s.cards||[]){c.cutDay=Math.min(31,Math.max(1,Math.round(+c.cutDay||1)));c.dueOffset=Math.min(31,Math.max(1,Math.round(+c.dueOffset||10)));if(c.last4!=null)c.last4=String(c.last4).replace(/\D/g,'').slice(0,4)}
 for(const t of s.tx||[]){t.inst=Math.min(60,Math.max(1,Math.round(+t.inst||1)));if(t.refund&&typeof t.refund==='object'){if(!okDate(t.refund.date))t.refund.date=t.date;if('amount' in t.refund&&!(+t.refund.amount>0))delete t.refund.amount;else if('amount' in t.refund)t.refund.amount=+t.refund.amount}else delete t.refund}
 if(s.budgets&&typeof s.budgets==='object')for(const k of Object.keys(s.budgets)){const n=+s.budgets[k];if(isFinite(n)&&n>0)s.budgets[k]=n;else delete s.budgets[k]}
 if(s.settings&&typeof s.settings==='object')clean(s.settings);
 return s}
/* "card.1.akdi" gibi yollarla iç içe değer okuma/yazma; iki ağacın farklı yapraklarını bulma */
const getPath=(o,p)=>p.split('.').reduce((x,k)=>x==null?undefined:x[k],o);
function setPath(o,p,v){const ks=p.split('.');let x=o;for(const k of ks.slice(0,-1)){if(x[k]==null)return;x=x[k]}x[ks[ks.length-1]]=v}
function diffPaths(a,b,pre='',out={}){if(!a||typeof a!=='object')return out;for(const k of Object.keys(a)){const p=pre?pre+'.'+k:k;
 if(a[k]&&typeof a[k]==='object')diffPaths(a[k],b&&b[k],p,out);else if(!b||b[k]!==a[k])out[p]=true}return out}
export function migrate(s){sanitize(s);
 const f=freshState();const hadCreated=!!(s.settings&&s.settings.createdAt!=null);s.settings={...f.settings,...(s.settings||{})};
 /* eski verilerde kurulum günü bilinmiyor: yedek hatırlatması hemen çıksın */
 if(!hadCreated)s.settings.createdAt=0;
 for(const k of['categories','incomeCats','insts','cards','assets','tx','watch','positions','alerts','subs','recurring','loans','goals'])if(!Array.isArray(s[k]))s[k]=f[k];
 for(const k of['budgets','budgetAlerts'])if(!s[k]||typeof s[k]!=='object'||Array.isArray(s[k]))s[k]={};
 if(!Array.isArray(s.settings.subIgnored))s.settings.subIgnored=[];
 if(!s.settings.rules||!Array.isArray(s.settings.rules.card)||!Array.isArray(s.settings.rules.minPay)){s.settings.rules=defaultRules();s.settings.rulesAt=RULES_AT}
 /* kurallar elle değiştirilmediyse yeni sürümdeki güncel kuralları al */
 /* yeni sürümdeki kurallar alınır; kullanıcının düzenlediği alanlar (ruleEdits) korunur */
 if(s.settings.rulesAt!==RULES_AT){const old=s.settings.rules,edits=s.settings.ruleEdits||(s.settings.rulesEdited?diffPaths(old,RULE_DEFAULTS):{});const nr=defaultRules();
  for(const p of Object.keys(edits)){const v=getPath(old,p);if(v!==undefined&&getPath(nr,p)!==undefined)setPath(nr,p,v)}s.settings.rules=nr;s.settings.ruleEdits=edits;s.settings.rulesAt=RULES_AT}
 if(!s.settings.rates||typeof s.settings.rates!=='object'){s.settings.rates=defaultRates();s.settings.ratesAt=RATES_AT}
 /* kullanıcı oranları elle değiştirmediyse yeni sürümdeki güncel oranları al */
 /* yeni sürümdeki oranlar alınır; düzenlenen alanlar (rateEdits, ör. "TRY.dep") ve kullanıcının eklediği para birimleri korunur */
 if(s.settings.ratesAt!==RATES_AT){const d=defaultRates(),edits=s.settings.rateEdits||(s.settings.ratesEdited?diffPaths(s.settings.rates,d):{});
  for(const[c,r]of Object.entries(d)){const cur=s.settings.rates[c]||(s.settings.rates[c]={});for(const f of Object.keys(r))if(!edits[c+'.'+f])cur[f]=r[f]}
  s.settings.rateEdits=edits;s.settings.ratesAt=RATES_AT}
 for(const[c,r]of Object.entries(s.settings.rates)){const d=RATE_DEFAULTS[c];if(r.exp==null)r.exp=d?d.exp:r.inf;if(r.dep==null)r.dep=d?d.dep:0;if(r.tax==null)r.tax=d?d.tax:(c==='TRY'?17.5:25)}
 /* hesap bakiyeleri artık hareketlerden hesaplanıyor: mevcut bakiyeyi başlangıç noktası yap */
 for(const a of s.assets)if((a.type==='nakit'||a.type==='vadesiz')&&a.base==null){a.base=+a.value||0;a.baseDate=todayS;a.baseTs=Date.now()}
 if(s.v<4&&!s.incomeCats.some(c=>c.id==='cekim'))s.incomeCats.splice(Math.max(0,s.incomeCats.length-1),0,{id:'cekim',name:'Mevduattan çekim',color:'#2F6FD0'});
 if(!s.quotes||typeof s.quotes!=='object')s.quotes={};
 /* Claude sürümünden kalan alanlar: haberler ve Google E-Tablolar bağlantısı artık yok */
 delete s.news;s.px={on:!!(s.px&&s.px.on),at:(s.px&&s.px.at)||0};delete s.settings.autoBackup;
 if(!s.incomeCats.length)s.incomeCats=f.incomeCats;
 if(Array.isArray(s.accounts)){for(const a of s.accounts)s.assets.push({id:a.id||uid(),type:/nakit/i.test(a.name)?'nakit':'vadesiz',name:a.name,value:+a.balance||0,cost:0});delete s.accounts}
 if(Array.isArray(s.funds)){for(const x of s.funds)s.assets.push({id:x.id||uid(),type:/para piyasas/i.test(x.name)?'ppf':'fon',name:x.name,code:x.code||'',cost:+x.invested||0,value:+x.current||0,date:x.date||''});delete s.funds}
 const fb=(s.incomeCats.find(c=>c.id==='gdiger')||s.incomeCats[0]).id;
 for(const t of s.tx)if(t.type==='income'&&!s.incomeCats.some(c=>c.id===t.catId))t.catId=/maa[şs]/i.test(t.desc)?'maas':/serbest|ek iş/i.test(t.desc)?'ekis':fb;
 for(const t of s.tx)if(t.type==='income'&&!s.incomeCats.some(c=>c.id===t.catId))t.catId=fb;
 /* kart takip başlangıcı (since): eski verilerde, kartın hareketlerinin en erken oluşturulma günü.
    Böylece kullanıcının ödemesini girmediği geçmiş ekstreler sahte gecikme faizi üretmez. Hiç ts yoksa eski davranış (tüm geçmiş) korunur. */
 for(const c of s.cards){if(c.since!==undefined)continue;let first=Infinity;for(const t of s.tx)if(t.source===c.id&&+t.ts>0)first=Math.min(first,+t.ts);
  c.since=isFinite(first)?ymd(new Date(first)):''}
 s.v=5;return s}
/* değişiklikten sonra çağrılır: bakiyeleri günceller, şifreleyip kasaya yazar (deneme modunda kasa yok, yazılmaz) */
export function save(){if(!state)return;invalidate();recalcBalances();persist(state)}
/* yedek hatırlatması: veri varsa kurulumdan 1 gün sonra, sonra son yedekten 14 gün sonra */
export function backupDue(s,now=Date.now()){if(!s||!(s.tx.length||s.cards.length||s.assets.length||s.loans.length||s.recurring.length))return false;
 const last=+s.settings.lastExport||0;return last?now-last>=14*864e5:now-(+s.settings.createdAt||0)>=864e5}
export const ui={view:'home',month:mIdx(TODAY),card:null,stmt:null,filter:'all',q:''};
export const set_state=v=>{state=v;invalidate();return v};
