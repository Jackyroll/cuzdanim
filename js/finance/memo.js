/* Veri sürümü ve hafızalama
   Ağır hesaplar (ekstreler, aylık dağılım, abonelik tespiti) aynı ekran çiziminde defalarca çağrılır.
   Sonuçlar veri değişene kadar saklanır; her save() ve kasa değişiminde (set_state) sürüm artar ve önbellek geçersiz olur.
   Hafızalanan fonksiyonların döndürdüğü nesneler salt okunur kabul edilir. */
export let dataVer=0;
export const invalidate=()=>{dataVer++};
/* argümansız fonksiyonu veri sürümüne bağlı hafızalar */
export function memo(fn){let ver=-1,val;return()=>{if(ver!==dataVer){val=fn();ver=dataVer}return val}}
/* tek argümanlı (anahtar = argümanın id'si) fonksiyonu hafızalar */
export function memoBy(fn,keyOf=x=>x&&x.id){let ver=-1;const m=new Map();return x=>{if(ver!==dataVer){m.clear();ver=dataVer}const k=keyOf(x);if(m.has(k))return m.get(k);const v=fn(x);m.set(k,v);return v}}
