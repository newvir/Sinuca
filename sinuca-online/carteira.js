/* Carteira única do bar: as mesmas fichas valem na sinuca, nas cartas, no truco, na porrinha, no dominó e nos dardos.
   Fica guardada no navegador (localStorage), então vale em todas as páginas do jogo. por Derivan */
(function(root){
'use strict';
const KEY='bar_fichas';
function read(){let v=parseInt(localStorage.getItem(KEY),10);
  if(!(v>=0)){const old=parseInt(localStorage.getItem('s3d_fichas'),10);v=old>=0?old:1000;localStorage.setItem(KEY,String(v))}return v}
const subs=[];
const C={
  get(){try{return read()}catch(e){return 1000}},
  set(v){try{localStorage.setItem(KEY,String(Math.max(0,Math.round(v))))}catch(e){}subs.forEach(f=>{try{f(C.get())}catch(e){}})},
  add(n,motivo){if(!n)return C.get();const v=C.get()+Math.round(n);C.set(v);if(motivo)C.last={n:Math.round(n),motivo,t:Date.now()};return C.get()},
  /* se ficou sem nada, o dono do bar empresta */
  emprestimo(){if(C.get()<20){C.add(500,'empréstimo do bar');return true}return false},
  on(f){subs.push(f)}
};
window.addEventListener&&window.addEventListener('storage',e=>{if(e.key===KEY)subs.forEach(f=>{try{f(C.get())}catch(_){}})});
root.Carteira=C;
})(typeof window!=='undefined'?window:globalThis);
