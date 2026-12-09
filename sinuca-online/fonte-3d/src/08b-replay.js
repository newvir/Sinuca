/* ================= CÂMERA DA TACADA E REPLAY ================= */
/* A física roda em passos fixos de 60 Hz: cada passo da tacada é gravado (posição de cada bola). Lance bonito
   (3 bolas na mesma tacada, tabela dupla, bola de tabela) passa de novo em câmera lenta com a câmera seguindo a bola. */
cfg.follow=localStorage.getItem('s3d_follow')!=='0';cfg.replay=localStorage.getItem('s3d_replay')!=='0';
const RP={rec:null,last:null,play:null,view:[]};
const SC={on:false,p:new THREE.Vector3(),l:new THREE.Vector3(),dir:{x:1,z:0},focus:0};
function rpBegin(){RP.rec={f:[],rails:{},pots:[],firstF:-1,cueRails:0,mine:!!S&&S.turn===myId}}
function rpFrame(){if(!S)return;if(!RP.rec)rpBegin();const r=RP.rec;
  if(r.f.length<1800)r.f.push(S.balls.map(b=>[b.n,b.x,b.y,b.in?1:0]));
  if(r.firstF<0&&C.shot&&C.shot.first!==null)r.firstF=r.f.length}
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
  RP.play={r,a,b,t:a,why};SC.on=false;
  $('rpBar').innerHTML='<b>REPLAY</b> '+esc(why||'Última tacada')+' <small>Espaço ou clique pula</small>';$('rpBar').classList.remove('hidden');document.body.classList.add('replay');sfx('sino',3)}
function rpStop(){if(!RP.play)return;RP.play=null;RP.view.length=0;$('rpBar').classList.add('hidden');document.body.classList.remove('replay');SC.on=false;camTrans=0.6;
  for(const k in drops)delete drops[k];for(const k in ballMeshes)ballMeshes[k].userData.last=null}
function rpTick(dtMs){const P=RP.play;if(!P)return;if(moving||!inGame){rpStop();return}
  const prevI=Math.floor(P.t);P.t+=dtMs/STEP*0.45; // câmera lenta: 45% da velocidade
  if(P.t>=P.b){if(!P.endT)P.endT=performance.now();P.t=P.b;if(performance.now()-P.endT>900){rpStop();return}}
  const i=Math.floor(P.t),fr=P.t-i,A=P.r.f[i],B=P.r.f[Math.min(P.b,i+1)];
  RP.view=A.map((q,k)=>{const w=B[k];return {n:q[0],x:q[1]+(w[1]-q[1])*fr,y:q[2]+(w[2]-q[2])*fr,in:!!q[3],vx:w[1]-q[1],vy:w[2]-q[2]}});
  for(let j=prevI+1;j<=i;j++)for(const pq of P.r.pots)if(pq.f===j&&pq.n>0){const q=P.r.f[Math.max(0,j-1)].find(x=>x[0]===pq.n);if(!q)continue;const f=t2w(q[1],q[2]),t=pocketW(pq.p);drops[pq.n]={t0:performance.now(),fx:f.x,fz:f.z,tx:t.x,tz:t.z};sfx('pocket',8)}}
/* bola que a câmera acompanha: a branca até a primeira batida, depois a bola mais rápida */
function scFocus(list,firstHit){let best=null,bs=0.4;
  for(const b of list){if(b.in)continue;const s=Math.hypot(b.vx||0,b.vy||0);if(!firstHit&&b.n!==0)continue;const w=b.n===0&&firstHit?0.6:1;if(s*w>bs){bs=s*w;best=b}}
  return best||list.find(b=>b.n===SC.focus&&!b.in)||list.find(b=>b.n===0)}
function shotCam(ct,dt){
  const live=cfg.follow&&moving&&RP.rec&&(RP.rec.mine||SPEC.on)&&!topView&&(mode==='stance'||mode==='walk')&&!(me.ko>0);
  if(!RP.play&&!live){return false}
  const list=RP.play?RP.view:S.balls;if(!list.length)return false;
  const firstHit=RP.play?RP.play.t>=RP.play.r.firstF&&RP.play.r.firstF>=0:!!(C.shot&&C.shot.first!==null);
  const b=scFocus(list,firstHit);if(!b)return false;SC.focus=b.n;
  const w=t2w(b.x,b.y),sp=Math.hypot(b.vx||0,b.vy||0);
  if(sp>0.5){const k=1-Math.exp(-dt*3);SC.dir.x+=((b.vx/sp)-SC.dir.x)*k;SC.dir.z+=((b.vy/sp)-SC.dir.z)*k;const l=Math.hypot(SC.dir.x,SC.dir.z)||1;SC.dir.x/=l;SC.dir.z/=l}
  const back=RP.play?0.55:0.8,hy=RP.play?0.32:0.55;
  let px=w.x-SC.dir.x*back,pz=w.z-SC.dir.z*back;px=clamp(px,-ROOM.x+0.4,ROOM.x-0.4);pz=clamp(pz,-ROOM.z+0.4,ROOM.z-0.4);
  const tp=new THREE.Vector3(px,BALLY+hy,pz),tl=new THREE.Vector3(w.x+SC.dir.x*0.25,BALLY,w.z+SC.dir.z*0.25);
  if(!SC.on){SC.on=true;SC.p.copy(camera.position);SC.l.copy(tl)}
  SC.p.lerp(tp,1-Math.exp(-dt*(RP.play?3.5:2.6)));SC.l.lerp(tl,1-Math.exp(-dt*5));
  ct.position.copy(SC.p);ct.lookAt(SC.l);return true}
addEventListener('keydown',e=>{if(!RP.play)return;if(['Space','Escape','KeyE','Enter'].includes(e.code)){e.preventDefault();e.stopImmediatePropagation();rpStop()}},true);
addEventListener('mousedown',e=>{if(RP.play&&inGame&&!e.target.closest('button,input,select,label,a')){e.stopImmediatePropagation();rpStop()}},true);
addEventListener('keydown',e=>{if(e.code==='KeyH'&&!e.repeat&&inGame&&!chatOpen&&!moving&&!RP.play&&RP.last&&(mode==='walk'||mode==='stance')&&!cardsOn&&!ffOn){rpPlay(RP.last,'Última tacada')}});
