/* Ekranlar zararlı bir yedekle çizildiğinde HTML enjeksiyonu olmamalı. Node'da çalışsın diye en küçük tarayıcı taklidi kurulur. */
import {test} from 'node:test';
import assert from 'node:assert/strict';

const noop=()=>{};const el={classList:{add:noop,remove:noop,contains:()=>false},style:{setProperty:noop,removeProperty:noop},setAttribute:noop,removeAttribute:noop};
globalThis.window=globalThis;globalThis.addEventListener=noop;delete globalThis.BroadcastChannel;globalThis.matchMedia=()=>({matches:false});
globalThis.document={addEventListener:noop,querySelector:()=>null,querySelectorAll:()=>[],getElementById:()=>null,body:el,documentElement:el,hidden:false};

/* gerçek etiket enjeksiyonu: kaçışlanmış metin (&lt;img …) eşleşmez */
const INJ=/<(meta|img|script)[\s>]|<a\s+href|<b\s+on/i;
test('zararlı yedek: hiçbir ekranda etiket enjeksiyonu yok',async()=>{
 const S=await import('../js/store.js');const {sampleState}=await import('../js/sample.js');
 const s=sampleState();
 s.categories[0].color='#000"><meta http-equiv="refresh" content="0;url=https://kotu.example">';
 s.cards[0].cutDay='<a href="https://kotu.example">Şifreni doğrula</a>';s.cards[0].id='k1"><img src=x onerror=alert(1)>';s.cards[0].name='<img src=x onerror=alert(1)>';
 s.tx[0].desc='<img src=x onerror=alert(1)>';s.tx[1].loc='<script>alert(1)</script>';s.insts[0].name='<b onmouseover=alert(1)>Banka</b>';
 S.set_state(S.migrate(JSON.parse(JSON.stringify(s))));
 const views={home:(await import('../js/views/home.js')).vHome,cards:(await import('../js/views/cards.js')).vCards,tips:(await import('../js/views/tips.js')).vTips,
  plan:(await import('../js/views/plan.js')).vPlan,regular:(await import('../js/views/regular.js')).vRegular,flow:(await import('../js/views/regular.js')).vFlow,
  watch:(await import('../js/views/watch.js')).vWatch,installments:(await import('../js/views/cards.js')).vInstallments};
 for(const[name,v]of Object.entries(views)){const html=v();assert.ok(!INJ.test(html),`${name} ekranında enjeksiyon var`)}
 const {vCardDetail}=await import('../js/views/cards.js');const html=vCardDetail(S.state.cards[0]);
 assert.ok(!INJ.test(html),'kart ayrıntısında enjeksiyon var')});
