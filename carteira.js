/* Carteira única do bar: as mesmas fichas valem na sinuca, nas cartas, nos dardos, no boxe e nas apostas.
   Fica guardada no navegador (localStorage) com um selo: quem editar o número na mão volta para o último valor com selo válido (ou zero).
   Não é à prova de hacker (para isso precisa de um servidor), mas acaba com a trapaça de "editar e ficar rico". por Derivan */
(function(root){
'use strict';
const KEY='bar_fichas',SALT='bar_sal',BASE=1000;
function fnv(s){let h=0x811c9dc5;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,0x01000193)>>>0}return h.toString(36)}
function salt(){let s=localStorage.getItem(SALT);if(!s){s=Math.random().toString(36).slice(2)+Date.now().toString(36);localStorage.setItem(SALT,s);salt.fresh=true}return s}
const seal=v=>fnv(v+'|'+salt()+'|bar do Derivan|'+(v*7919%104729));
const KEYB='bar_fichas_b';
function write(v){v=Math.max(0,Math.round(v));const s=v+'|'+seal(v);localStorage.setItem(KEY,s);localStorage.setItem(KEYB,s)}
function valid(raw){if(raw==null)return -1;const [a,b]=String(raw).split('|'),v=parseInt(a,10);return v>=0&&b===seal(v)?v:-1}
let tampered=false;
function read(){const raw=localStorage.getItem(KEY),fresh=!localStorage.getItem(SALT);salt();
  if(raw==null){const old=parseInt(localStorage.getItem('s3d_fichas'),10);const v=old>=0?old:BASE;write(v);return v}
  const [a,b]=String(raw).split('|'),v=parseInt(a,10);
  if(!(v>=0)){write(BASE);return BASE}
  if(b===undefined&&fresh){const nv=Math.min(v,20000);write(nv);return nv} // fichas de antes do selo: aceita uma vez (até 20 mil)
  if(b!==seal(v)){const bk=valid(localStorage.getItem(KEYB)),nv=bk>=0&&bk!==v?bk:0;tampered=true;write(nv);return nv} // adulterou: volta pro último valor com selo, senão zero
  return v}
const subs=[];
const C={
  get(){try{return read()}catch(e){return BASE}},
  set(v){try{write(v)}catch(e){}subs.forEach(f=>{try{f(C.get())}catch(e){}})},
  add(n,motivo){if(!n)return C.get();const v=C.get()+Math.round(n);C.set(v);if(motivo)C.last={n:Math.round(n),motivo,t:Date.now()};return C.get()},
  /* tira fichas só se tiver: devolve true se pagou */
  pay(n,motivo){n=Math.round(n);if(n<=0)return true;if(C.get()<n)return false;C.add(-n,motivo);return true},
  /* se ficou sem nada, o dono do bar empresta */
  emprestimo(){if(C.get()<20){C.add(500,'empréstimo do bar');return true}return false},
  get adulterada(){return tampered},
  on(f){subs.push(f)}
};
window.addEventListener&&window.addEventListener('storage',e=>{if(e.key===KEY)subs.forEach(f=>{try{f(C.get())}catch(_){}})});
root.Carteira=C;
})(typeof window!=='undefined'?window:globalThis);
