import {save,state} from './store.js';
import {uid} from './util.js';

/* ---------- bildirim altyapısı ----------
   Tüm uyarılar (stop loss, kâr al, bütçe, vade) Notifier.send üzerinden geçer, bildirim listesine yazılır ve her kanala dağıtılır.
   Kanallar main.js'te bağlanır (ekranda kısa mesaj, cihaz bildirimi). n = {id, type, title, body, posId, at}. */
export const Notifier={channels:[],
 add(fn){this.channels.push(fn);return()=>{this.channels=this.channels.filter(f=>f!==fn)}},
 send(n){n={id:uid(),at:Date.now(),read:false,...n};state.alerts.unshift(n);state.alerts=state.alerts.slice(0,100);save();for(const ch of this.channels){try{ch(n)}catch(e){/* bir kanalın hatası diğerlerini durdurmasın */}}return n}};
