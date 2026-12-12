import {THEME_VARS} from '../config.js';
import {save,state} from '../store.js';
import {hexOk,lum,mix,toHsl} from '../util.js';

/* özel tema: tek arka plan renginden yüzey, çizgi ve yazı renklerini türetir */
export function customTokens(bg){const dark=lum(bg)<.2;const W='#FFFFFF',B='#000000';
 return dark?{'--bg':bg,'--surface':mix(bg,W,.06),'--surface-2':mix(bg,W,.11),'--fg':mix(bg,W,.92),'--muted':mix(bg,W,.6),'--line':mix(bg,W,.16),'--good':'#3DD68C','--warn':'#F0A44B','--bad':'#FF6B6B','--shadow':'none','color-scheme':'dark'}
  :{'--bg':bg,'--surface':mix(bg,W,.65),'--surface-2':mix(bg,B,.06),'--fg':mix(bg,B,.88),'--muted':mix(bg,B,.58),'--line':mix(bg,B,.12),'--good':'#18794E','--warn':'#B25E09','--bad':'#C2252D','--shadow':'0 1px 2px rgba(0,0,0,.06),0 4px 16px rgba(0,0,0,.05)','color-scheme':'light'}}
export function applyTheme(){
 const r=document.documentElement;const t=state.settings.theme;
 THEME_VARS.forEach(v=>r.style.removeProperty(v));
 if(t==='custom'&&hexOk(state.settings.bg)){const tk=customTokens(state.settings.bg);r.setAttribute('data-theme',tk['color-scheme']==='dark'?'dark':'light');for(const[k,v]of Object.entries(tk))r.style.setProperty(k,v)}
 else if(t==='system')r.removeAttribute('data-theme');else r.setAttribute('data-theme',t);
 const a=hexOk(state.settings.accent)?state.settings.accent:'#0F6E6A';r.style.setProperty('--accent',a);r.style.setProperty('--on-accent',lum(a)>.45?'#10201E':'#FFFFFF');
}
/* renk seçici: hazır renkler + ton ve parlaklık skalası + kod */
export function colorPicker(key,label,presets){const v=hexOk(state.settings[key])?state.settings[key]:'#0F6E6A';const[H,S,L]=toHsl(v);
 return`<div class="field cpick" data-key="${key}"><span>${label}</span>
 <div class="swatches">${presets.map(([c,n])=>`<button type="button" class="sw-b ${c.toLowerCase()===v.toLowerCase()?'on':''}" style="background:${c}" data-a="pickColor" data-key="${key}" data-c="${c}" aria-label="${n}" title="${n}"></button>`).join('')}</div>
 <div class="cp-row"><input type="color" value="${v}" data-cp="native" aria-label="${label}: renk paleti"><input type="text" value="${v.toUpperCase()}" data-cp="hex" maxlength="7" spellcheck="false" autocomplete="off" aria-label="${label}: renk kodu"></div>
 <label class="cp-l"><span>Ton</span><input type="range" min="0" max="359" value="${H}" data-cp="h" class="hue"></label>
 <label class="cp-l"><span>Doygunluk</span><input type="range" min="0" max="100" value="${S}" data-cp="s"></label>
 <label class="cp-l"><span>Parlaklık</span><input type="range" min="0" max="100" value="${L}" data-cp="l"></label></div>`}
export function setColor(key,hex,from){if(!hexOk(hex))return;state.settings[key]=hex.toUpperCase();if(key==='bg'&&state.settings.theme!=='custom')state.settings.theme='custom';
 applyTheme();save();const box=document.querySelector(`.cpick[data-key="${key}"]`);if(!box)return;const[H,S,L]=toHsl(hex);
 const set=(n,v)=>{const el=box.querySelector(`[data-cp="${n}"]`);if(el&&n!==from)el.value=v};set('native',hex.toLowerCase());set('hex',hex.toUpperCase());set('h',H);set('s',S);set('l',L);
 box.querySelectorAll('.sw-b').forEach(b=>b.classList.toggle('on',b.dataset.c.toLowerCase()===hex.toLowerCase()));
 if(key==='bg')document.querySelectorAll('[name=theme]').forEach(r=>r.checked=r.value==='custom')}
