import {NAV} from './config.js';
import {recalcBalances} from './finance/ledger.js';
import {checkBudgets,postLoans} from './finance/loans.js';
import {checkMaturities} from './finance/real.js';
import {postRecurring,syncSubs} from './finance/recurring.js';
import {onPricesChange,schedulePrices} from './prices.js';
import {migrate,save,set_state,state,ui} from './store.js';
import {closeSheet,onBack,toast} from './ui/components.js';
import {armLock} from './security.js';
import {applyTheme} from './ui/theme.js';
import {$,ic} from './util.js';
import {vCards,vInstallments} from './views/cards.js';
import {vHome} from './views/home.js';
import {vPlan} from './views/plan.js';
import {vFlow,vRegular} from './views/regular.js';
import {vTips} from './views/tips.js';
import {renderTxList,vTx} from './views/tx.js';
import {vWatch} from './views/watch.js';

/* odaktaki alan yeniden çizimde kaybolmasın (ör. bütçe girerken): seçici, değer ve imleç konumu korunur */
function focusKey(el){if(!el||!['INPUT','TEXTAREA','SELECT'].includes(el.tagName))return null;
 if(el.id)return'#'+CSS.escape(el.id);if(el.dataset.budget)return`[data-budget="${CSS.escape(el.dataset.budget)}"]`;if(el.name)return`[name="${CSS.escape(el.name)}"]`;return null}
export function render(){recalcBalances();applyTheme();const v=ui.view;
 const app=$('#app'),ae=document.activeElement;const key=app&&app.contains(ae)?focusKey(ae):null;const keep=key&&{key,value:ae.value,s:ae.selectionStart,e:ae.selectionEnd};
 const map={home:vHome,installments:vInstallments,cards:vCards,tx:vTx,watch:vWatch,regular:vRegular,tips:vTips,flow:vFlow,plan:vPlan};
 $('#app').innerHTML=(map[v]||vHome)();if(v==='tx')renderTxList();
 if(keep){const n=app.querySelector(keep.key);if(n){if('value'in n&&n.value!==keep.value)n.value=keep.value;n.focus({preventScroll:true});try{if(keep.s!=null)n.setSelectionRange(keep.s,keep.e)}catch(err){/* seçim desteklenmiyor */}}}
 const nv=['installments','regular','tips','flow','plan'].includes(v)?'home':v;
 $('#nav').innerHTML=NAV.map(([k,l,i])=>k==='add'?`<button data-a="add" aria-label="Yeni kayıt ekle"><span class="add">${ic('plus',2.4)}</span></button>`:`<button data-a="go" data-v="${k}" class="${nv===k?'on':''}" aria-current="${nv===k?'page':'false'}">${ic(i,1.8)}<span>${l}</span></button>`).join('')}
export function commit(msg){document.querySelectorAll('.toast.undo').forEach(x=>x.remove());save();checkBudgets();render();if(msg)toast(msg)}
/* kasa açılınca (ya da deneme modunda) çağrılır */
export function startApp(s){closeSheet();ui.view='home';ui.card=null;set_state(migrate(s));syncSubs();postRecurring();postLoans();recalcBalances();checkMaturities();checkBudgets();save();render();schedulePrices();armLock()}
document.addEventListener('visibilitychange',()=>{if(state)schedulePrices()});
onPricesChange(()=>render());
/* Android geri tuşu: alt ekrandan (taksitler, öneriler, kart ayrıntısı…) bir üst ekrana döner */
const SUB=['installments','regular','tips','flow','plan'];
onBack(()=>{if(!state)return;if(ui.view==='cards'&&ui.card){ui.card=null;ui.stmt=null;render();return}if(SUB.includes(ui.view)){ui.view='home';render()}});
export function goTo(v){const sub=SUB.includes(v);if(sub&&!SUB.includes(ui.view))history.pushState({view:v},'');ui.view=v;if(v==='cards')ui.card=null;if(v==='plan')ui.planOrder=null;render();scrollTo(0,0)}
export function openCardView(id,i){if(!(ui.view==='cards'&&ui.card))history.pushState({view:'card'},'');ui.view='cards';ui.card=id;ui.stmt=i!=null?i:null;render();scrollTo(0,0)}
