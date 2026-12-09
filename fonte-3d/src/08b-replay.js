/* ================= CÂMERA DA TACADA E REPLAY ================= */
/* A física roda em passos fixos de 60 Hz: cada passo da tacada é gravado (posição de cada bola). Lance bonito
   (3 bolas na mesma tacada, tabela dupla, bola de tabela) passa de novo em câmera lenta com a câmera seguindo a bola. */
cfg.follow=localStorage.getItem('s3d_follow')!=='0';cfg.replay=localStorage.getItem('s3d_replay')!=='0';
const RP={rec:null,last:null,play:null,view:[]};
const SC={on:false,p:new THREE.Vector3(),l:new THREE.Vector3(),dir:{x:1,z:0},focus:0};
function rpBegin(){RP.rec={f:[],rails:{},pots:[],firstF:-1,cueRails:0,mine:!!S&&S.turn===myId}}
function rpFrame(){if(!S)return;if(!RP.rec)rpBegin();const r=RP.rec;
  if(r.f.length<1800)r.f.push(S.balls.map(b=>[b.n,b.x,b.y,b.in?1:0]));
  if(r.firstF<0&&C.shot&&C.shot.first!==null){r.firstF=r.f.length;r.first=C.shot.first}}
{const oR=C.hooks.rail,oP=C.hooks.pocket;
  C.hooks.rail=(v,b)=>{if(oR)oR(v,b);const r=RP.rec;if(!r||!b||v<0.6)return;const fr=r.f.length,e=r.rails[b.n]||(r.rails[b.n]={c:0,lf:-99});
    if(fr-e.lf>6){e.c++;e.lf=fr;if(b.n===0&&r.firstF<0)r.cueRails++}};
  C.hooks.pocket=(b,p)=>{if(oP)oP(b,p);const r=RP.rec;if(r)r.pots.push({n:b.n,f:r.f.length,rails:(r.rails[b.n]||{c:0}).c,p})}}
function rpEnd(sh){const r=RP.rec;RP.rec=null;if(SC.on){SC.on=false;camTrans=0.6}
  if(!r||r.f.length<10)return;RP.last=r;
  if(!sh||sh.cueIn||sh.timeout||!cfg.replay)return;
  if(!r.mine&&!(typeof SPEC!=='undefined'&&SPEC.on))return; // replay sozinho só da sua tacada ou de quem você está assistindo (H revê qualquer uma)
  const pots=r.pots.filter(q=>q.n>0);if(!pots.length)return;let why='';
  if(pots.length>=3)why=pots.length+' bolas numa tacada só!';
  else if(pots.some(q=>q.rails>=2))why='Tabela dupla!';
  else if(r.cueRails>=2)why='Bola de tabela: a branca bateu em '+r.cueRails+' tabelas antes!';
  else if(pots.some(q=>q.rails>=1)&&pots.length>=2)why='Duas de uma vez, com tabela!';
  if(why)setTimeout(()=>{if(!moving)rpPlay(r,why)},700)}
function rpPlay(r,why){if(!r||moving)return;r=r||RP.last;
  const pots=r.pots.filter(q=>q.n>0),lastF=pots.length?pots[pots.length-1].f:r.f.length-1;
  let a=Math.max(0,(r.firstF>0?r.firstF:0)-25),b=Math.min(r.f.length-1,lastF+45);if(b-a>300)a=b-300;
  RP.play={r,a,b,t:a,why,plan:null};SC.on=false;
  $('rpBar').innerHTML='<b>REPLAY</b> '+esc(why||'Última tacada')+' <small>Espaço ou clique pula</small>';$('rpBar').classList.remove('hidden');document.body.classList.add('replay');sfx('sino',3)}
function rpStop(){if(!RP.play)return;RP.play=null;RP.view.length=0;$('rpBar').classList.add('hidden');document.body.classList.remove('replay');SC.on=false;camTrans=0.6;
  for(const k in drops)delete drops[k];for(const k in ballMeshes)ballMeshes[k].userData.last=null}
function rpTick(dtMs){const P=RP.play;if(!P)return;if(moving||!inGame){rpStop();return}
  const prevI=Math.floor(P.t);P.t+=dtMs/STEP*0.45; // câmera lenta: 45% da velocidade
  if(P.t>=P.b){if(!P.endT)P.endT=performance.now();P.t=P.b;if(performance.now()-P.endT>900){rpStop();return}}
  const i=Math.floor(P.t),fr=P.t-i,A=P.r.f[i],B=P.r.f[Math.min(P.b,i+1)];
  RP.view=A.map((q,k)=>{const w=B[k];return {n:q[0],x:q[1]+(w[1]-q[1])*fr,y:q[2]+(w[2]-q[2])*fr,in:!!q[3],vx:w[1]-q[1],vy:w[2]-q[2]}});
  for(let j=prevI+1;j<=i;j++)for(const pq of P.r.pots)if(pq.f===j&&pq.n>0){const q=P.r.f[Math.max(0,j-1)].find(x=>x[0]===pq.n);if(!q)continue;const f=t2w(q[1],q[2]),t=pocketW(pq.p);drops[pq.n]={t0:performance.now(),fx:f.x,fz:f.z,tx:t.x,tz:t.z};sfx('pocket',8)}}
/* ===== diretor da câmera =====
   Antes: seguia "a bola mais rápida" e virava junto com cada tabela, então pulava de bola em bola e girava à toa.
   Agora a tacada é prevista (ou lida da gravação) e a câmera escolhe UMA bola principal: a primeira bola que cai
   (senão a primeira bola tocada). Até a batida ela vai atrás da branca; depois desliza para trás da bola principal
   olhando para a caçapa onde ela vai cair, com a direção fixa (não gira a cada tabela). */
function scPlan(r){const pots=(r.pots||[]).filter(q=>q.n>0),hero=pots.length?pots[0].n:(r.first!=null?r.first:null);
  const at=(n,fi)=>{const fr=r.f[Math.max(0,Math.min(r.f.length-1,fi))];const q=fr&&fr.find(x=>x[0]===n);return q?{x:q[1],y:q[2]}:null};
  const c0=at(0,0),c1=at(0,Math.min(r.f.length-1,6));let cdx=1,cdz=0;
  if(c0&&c1){const a=t2w(c0.x,c0.y),b=t2w(c1.x,c1.y),l=Math.hypot(b.x-a.x,b.z-a.z);if(l>1e-4){cdx=(b.x-a.x)/l;cdz=(b.z-a.z)/l}}
  const pl={hero,cdx,cdz,firstF:r.firstF,pocket:null,hdx:cdx,hdz:cdz,potF:pots.length?pots[0].f:-1};
  if(hero!=null&&r.firstF>=0&&at(hero,r.firstF)){const h0=at(hero,r.firstF);
    if(pots.length){const pw=pocketW(pots[0].p),hw=t2w(h0.x,h0.y),l=Math.hypot(pw.x-hw.x,pw.z-hw.z)||1;pl.pocket=pw;pl.hdx=(pw.x-hw.x)/l;pl.hdz=(pw.z-hw.z)/l}
    else{const h1=at(hero,r.firstF+10)||h0,a=t2w(h0.x,h0.y),b=t2w(h1.x,h1.y),l=Math.hypot(b.x-a.x,b.z-a.z);if(l>1e-3){pl.hdx=(b.x-a.x)/l;pl.hdz=(b.z-a.z)/l}}}
  return pl}
const _tp=new THREE.Vector3(),_tl=new THREE.Vector3();
function shotCam(ct,dt){
  const live=cfg.follow&&moving&&RP.rec&&(RP.rec.mine||SPEC.on)&&!topView&&(mode==='stance'||mode==='walk')&&!(me.ko>0);
  if(!RP.play&&!live){SC.plan=null;return false}
  const list=RP.play?RP.view:S.balls;if(!list.length)return false;
  if(RP.play){if(!RP.play.plan)RP.play.plan=scPlan(RP.play.r);SC.plan=RP.play.plan}
  else if(!SC.plan||SC.planRec!==RP.rec){SC.planRec=RP.rec;try{SC.plan=scPlan(C.predict(1800))}catch(e){console.warn('prever tacada',e);SC.plan=scPlan({f:[S.balls.map(b=>[b.n,b.x,b.y,b.in?1:0])],pots:[],firstF:-1})}}
  const pl=SC.plan,hit=RP.play?(pl.firstF>=0&&RP.play.t>=pl.firstF):!!(C.shot&&C.shot.first!==null);
  const heroB=pl.hero!=null?list.find(b=>b.n===pl.hero):null,cue=list.find(b=>b.n===0);
  let w,dx,dz,back,hy,look;
  if(hit&&heroB){const hw=t2w(heroB.x,heroB.y);
    if(heroB.in&&pl.pocket)w=pl.pocket;else w=hw;dx=pl.hdx;dz=pl.hdz;back=RP.play?0.75:0.9;hy=RP.play?0.45:0.6;
    if(pl.pocket){const k=0.45;look=[w.x+(pl.pocket.x-w.x)*k,w.z+(pl.pocket.z-w.z)*k]}else look=[w.x+dx*0.3,w.z+dz*0.3]}
  else{if(!cue||cue.in)return SC.on;w=t2w(cue.x,cue.y);dx=pl.cdx;dz=pl.cdz;back=RP.play?0.6:0.8;hy=RP.play?0.35:0.5;look=[w.x+dx*0.35,w.z+dz*0.35]}
  let px=w.x-dx*back,pz=w.z-dz*back;px=clamp(px,-ROOM.x+0.4,ROOM.x-0.4);pz=clamp(pz,-ROOM.z+0.4,ROOM.z-0.4);
  _tp.set(px,BALLY+hy,pz);_tl.set(look[0],BALLY,look[1]);
  if(!SC.on){SC.on=true;SC.p.copy(camera.position);SC.l.copy(_tl)}
  SC.p.lerp(_tp,1-Math.exp(-dt*(RP.play?2.6:2.2)));SC.l.lerp(_tl,1-Math.exp(-dt*6));
  ct.position.copy(SC.p);ct.lookAt(SC.l);return true}
addEventListener('keydown',e=>{if(!RP.play)return;if(['Space','Escape','KeyE','Enter'].includes(e.code)){e.preventDefault();e.stopImmediatePropagation();rpStop()}},true);
addEventListener('mousedown',e=>{if(RP.play&&inGame&&!e.target.closest('button,input,select,label,a')){e.stopImmediatePropagation();rpStop()}},true);
addEventListener('keydown',e=>{if(e.code==='KeyH'&&!e.repeat&&inGame&&!chatOpen&&!moving&&!RP.play&&RP.last&&(mode==='walk'||mode==='stance')&&!cardsOn&&!ffOn){rpPlay(RP.last,'Última tacada')}});
