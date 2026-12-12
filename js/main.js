/* giriş noktası: olay dinleyicileri yan etkiyle kaydolur, bildirim kanalları bağlanır, sonra kasa ekranı açılır */
import './events.js';
import {Notifier} from './notify.js';
import {state} from './store.js';
import {toast} from './ui/components.js';
import {boot} from './security.js';
import {flush} from './vault.js';
import {TODAY,hid} from './util.js';

Notifier.add(n=>toast(n.title));
Notifier.add(n=>{if(!(state.settings.webNotify&&'Notification'in window&&Notification.permission==='granted'))return;
 const opts={body:hid()?undefined:n.body,tag:n.id,icon:'icons/icon-192.png'};
 if(navigator.serviceWorker&&navigator.serviceWorker.controller)navigator.serviceWorker.ready.then(r=>r.showNotification(n.title,opts)).catch(()=>{});
 else try{new Notification(n.title,opts)}catch(e){/* bu tarayıcı yalnız service worker ile bildirim gösterir */}});

boot();
/* TODAY modül yüklenirken sabitlenir; ana ekrana eklenmiş uygulama günlerce açık kalabilir. Yeni güne geçildiyse veriyi yazıp yeniden yükle. */
document.addEventListener('visibilitychange',async()=>{if(document.hidden)return;const now=new Date();now.setHours(0,0,0,0);
 if(now.getTime()!==TODAY.getTime()){await flush().catch(()=>{});location.reload()}});
if('serviceWorker'in navigator&&(location.protocol==='https:'||location.hostname==='localhost'))navigator.serviceWorker.register('./sw.js').catch(()=>{});
