import {MARKETS,UNIT_DEF} from '../config.js';
import {Notifier} from '../notify.js';
import {save,state} from '../store.js';
import {fmU,pct} from '../util.js';

/* ---------- pozisyonlar ---------- */
export function posCalc(p){const q=state.quotes[p.kind+':'+p.sym];const unit=(q&&q.cur)||UNIT_DEF[p.kind]||'TRY';
 const fut=p.market==='futures';const lev=fut?Math.max(1,+p.lev||1):1;const dir=fut&&p.side==='short'?-1:1;
 const qty=fut?(p.entry>0?p.margin*lev/p.entry:0):(+p.qty||0);const margin=fut?(+p.margin||0):qty*p.entry;
 const live=q&&q.native!=null?q.native:null;const px=p.status==='closed'?p.exit:live;
 /* işlem ücreti: açılış + kapanış (açık pozisyonda tahmini kapanış ücreti dahil) */
 const feePct=feeOf(p.market);const feeAt=x=>(qty*p.entry+qty*x)*feePct/100;
 const gross=px!=null?(px-p.entry)*qty*dir:null;const fee=feeAt(px??p.entry);const pnl=gross!=null?gross-fee:null;const roe=pnl!=null&&margin>0?pnl/margin*100:null;
 const slLoss=p.sl?(p.sl-p.entry)*qty*dir-feeAt(p.sl):null;
 /* tahmini likidasyon (izole teminat): bakım teminatı oranı (mmr) kadar erken gelir */
 const mmr=(state.settings.mmr==null?0.5:+state.settings.mmr||0)/100;const liq=fut&&lev>1?(dir>0?p.entry*(1-1/lev+mmr):p.entry*(1+1/lev-mmr)):null;
 const rate=q&&q.price!=null&&q.native?q.price/q.native:(unit==='TRY'?1:null);
 const pnlTL=pnl!=null&&rate!=null?pnl*rate:null;
 const dist=v=>v&&px?(v/px-1)*100:null;
 const toTL=v=>v!=null&&rate!=null?v*rate:null;const size=qty*(px??p.entry);
 return{q,unit,fut,lev,dir,qty,margin,px,live,pnl,gross,fee,roe,liq,pnlTL,size,sizeTL:toTL(size),marginTL:toTL(margin),slLossTL:toTL(slLoss),dSl:dist(p.sl),dTp:dist(p.tp),dLiq:dist(liq)}}
export const feeOf=m=>{const f=state.settings.fees||{};const v=f[m];return v==null?(m==='futures'?0.05:0.1):+v||0};
export function checkAlerts(){let changed=false;
 for(const p of state.positions){if(p.status!=='open')continue;const c=posCalc(p);if(c.live==null)continue;p.hit=p.hit||{};const long=c.dir>0;
  const tag=`${MARKETS[p.market]}${c.fut?` ${long?'Long':'Short'} ${c.lev}x`:''}`;const tail=`Fiyat ${fmU(c.live,c.unit)}${c.roe!=null?' · '+pct(Math.round(c.roe*100)/100):''}`;
  if(p.sl&&!p.hit.sl&&(long?c.live<=p.sl:c.live>=p.sl)){p.hit.sl=true;changed=true;Notifier.send({type:'sl',posId:p.id,title:`${p.sym} stop loss seviyesine geldi`,body:`${tag} · SL ${fmU(p.sl,c.unit)} · ${tail}`})}
  if(p.tp&&!p.hit.tp&&(long?c.live>=p.tp:c.live<=p.tp)){p.hit.tp=true;changed=true;Notifier.send({type:'tp',posId:p.id,title:`${p.sym} kâr al seviyesine geldi`,body:`${tag} · TP ${fmU(p.tp,c.unit)} · ${tail}`})}
  /* likidasyon uyarısı: giriş ile likidasyon arasındaki mesafenin %20'si kalınca; fiyat %40'ın üstüne uzaklaşınca uyarı yeniden kurulur */
  const full=c.liq?Math.abs(p.entry-c.liq):0,rem=c.liq?(long?c.live-c.liq:c.liq-c.live):Infinity;
  if(p.hit.liq&&full&&rem>full*0.4){p.hit.liq=false;changed=true}
  if(c.liq&&full&&!p.hit.liq&&rem<=full*0.2){p.hit.liq=true;changed=true;Notifier.send({type:'liq',posId:p.id,title:`${p.sym} likidasyon fiyatına çok yakın`,body:`${tag} · Tahmini likidasyon ${fmU(c.liq,c.unit)} · ${tail}`})}}
 if(changed)save()}
