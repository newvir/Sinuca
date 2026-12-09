let camShake=0; // tremida curta da câmera de quem atirou
/* ================= DARDOS (jogo) ================= */
const darts={};let dartMode=false,dartCharging=false,dartCharge=0,dartsLeft=3,dartRound=[],dartTotal=0,dartBest=0,dartRounds=0;
function makeDartMesh(col){if(dartTpl)return dartTpl.clone();const g=new THREE.Group(),metal=mat(0x9a9a9a,0.3,{metalness:0.7});
  const tip=new THREE.ConeGeometry(0.0025,0.03,6);tip.rotateX(Math.PI/2);tip.translate(0,0,-0.015);
  const bar=new THREE.CylinderGeometry(0.0062,0.0062,0.05,8);bar.rotateX(Math.PI/2);bar.translate(0,0,-0.055);
  const sh=new THREE.CylinderGeometry(0.0022,0.0022,0.05,6);sh.rotateX(Math.PI/2);sh.translate(0,0,-0.105);
  for(const [geo,m] of [[tip,metal],[bar,mat(0x333333,0.4,{metalness:0.6})],[sh,mat(0x111111,0.5)]]){const o=new THREE.Mesh(geo,m);g.add(o)}
  const fm=mat(new THREE.Color(col),0.6,{side:THREE.DoubleSide});
  box(0.034,0.0006,0.04,fm,0,0,-0.135,g,false);box(0.0006,0.034,0.04,fm,0,0,-0.135,g,false);return g}
function spawnDart(id,by,p,v,col){const m=makeDartMesh(col);scene.add(m);const d={id,by,m,p:{x:p[0],y:p[1],z:p[2]},v:{x:v[0],y:v[1],z:v[2]},stuck:false,legal:true};darts[id]=d;orientDart(d);return d}
function orientDart(d){d.m.position.set(d.p.x,d.p.y,d.p.z);const l=Math.hypot(d.v.x,d.v.y,d.v.z)||1;d.m.lookAt(d.p.x+d.v.x/l,d.p.y+d.v.y/l,d.p.z+d.v.z/l)}
function throwDart(charge){
  if(dartsLeft<=0)return;dartsLeft--;
  const d=lookDir(),r={x:-d.z,z:d.x};const err=0.004+(me.stun>0?0.05:0)+Math.max(0,dartHold-1.4)*0.03;
  const ex=(Math.random()-.5)*2*err,ey=(Math.random()-.5)*2*err;
  const dir={x:d.x+r.x*ex,y:d.y+ey,z:d.z+r.z*ex},l=Math.hypot(dir.x,dir.y,dir.z);
  const sp=5.5+charge*7.5;const v=[dir.x/l*sp,dir.y/l*sp,dir.z/l*sp];
  const p=[camera.position.x+d.x*0.25+r.x*0.08,camera.position.y+d.y*0.25-0.05,camera.position.z+d.z*0.25+r.z*0.08];
  const id=myId+'_d'+rid();const col=S&&S.players[myId]?PCOL[S.players[myId].color%6]:PCOL[myColor%6];
  const dd=spawnDart(id,myId,p,v,col);dd.legal=!(me.z<OCHE_Z-0.05&&Math.abs(me.x-BOARD.x)<1.6);
  netSend({t:'dart',id,p,v,col});sfx('cue',3);playAnim(myId,'dart');netSend({t:'anim',kind:'dart'});
}
function stickDart(d,label,pts){d.stuck=true;d.v={x:0,y:0,z:0};d.m.position.set(d.p.x,d.p.y,d.p.z);d.label=label;d.pts=pts}
function stepDarts(dt){
  for(const id in darts){const d=darts[id];if(d.stuck)continue;
    const px=d.p.x,py=d.p.y,pz=d.p.z;d.v.y-=9.8*dt;d.p.x+=d.v.x*dt;d.p.y+=d.v.y*dt;d.p.z+=d.v.z*dt;orientDart(d);
    let res=null;
    if(pz>BOARD.z&&d.p.z<=BOARD.z&&Math.abs(d.p.x-BOARD.x)<0.35&&Math.abs(d.p.y-BOARD.y)<0.35){const t=(pz-BOARD.z)/(pz-d.p.z);
      d.p.x=px+(d.p.x-px)*t;d.p.y=py+(d.p.y-py)*t;d.p.z=BOARD.z+0.001;const sc=dartScore(d.p.x-BOARD.x,d.p.y-BOARD.y);res=sc;sfx('dardo',12)}
    else if(d.p.y<=0.005){d.p.y=0.005;res={pts:0,label:'no chão'};d.m.rotation.x=Math.PI/2}
    else if(Math.abs(d.p.x)>=ROOM.x-0.005||Math.abs(d.p.z)>=ROOM.z-0.005){d.p.x=clamp(d.p.x,-ROOM.x+0.005,ROOM.x-0.005);d.p.z=clamp(d.p.z,-ROOM.z+0.005,ROOM.z-0.005);res={pts:0,label:'na parede'};sfx('impacto',3)}
    else for(const b of COLLIDERS){if(d.p.x>b.minx&&d.p.x<b.maxx&&d.p.y>b.miny&&d.p.y<b.maxy&&d.p.z>b.minz&&d.p.z<b.maxz){res={pts:0,label:'errou'};sfx('impacto',3);break}}
    if(!res)continue;
    if(!d.legal)res={pts:0,label:'pisou na linha'};
    stickDart(d,res.label,res.pts);
    if(d.by===myId){netSend({t:'dartHit',id:d.id,p:[d.p.x,d.p.y,d.p.z],label:res.label,pts:res.pts});dartRound.push(res);
      if(dartRound.length>=3){const tot=dartRound.reduce((a,b)=>a+b.pts,0);dartTotal+=tot;dartBest=Math.max(dartBest,tot);dartRounds++;
        log('Dardos: rodada de '+tot+' pontos ('+dartRound.map(x=>x.label).join(', ')+').');if(tot>0){Carteira.add(Math.round(tot/5));toast('+'+Math.round(tot/5)+' fichas pelos dardos')}netSend({t:'dartRound',tot,total:dartTotal});
        if(tot===180)sfx('aplauso',12);
        setTimeout(()=>{clearMyDarts();dartRound=[];dartsLeft=3},1600)}}
  }
}
function clearMyDarts(){for(const id in darts)if(darts[id].by===myId){scene.remove(darts[id].m);delete darts[id]}netSend({t:'dartClear'})}
function clearDartsOf(by){for(const id in darts)if(darts[id].by===by){scene.remove(darts[id].m);delete darts[id]}}
let dartHold=0;
function updateDartPanel(){const el=$('dartPanel');el.classList.toggle('hidden',!dartMode);if(!dartMode)return;
  const slots=[0,1,2].map(i=>dartRound[i]?'<b>'+esc(dartRound[i].label)+'</b>':'<span class="ds">—</span>').join(' · ');
  el.innerHTML='<div class="dt">DARDOS</div><div>Rodada: '+slots+'</div><div>Total: <b>'+dartTotal+'</b> em '+dartRounds+' rodada(s) · Melhor: <b>'+dartBest+'</b></div><div>Dardos na mão: '+dartsLeft+'</div>'+
    (me.z<OCHE_Z-0.05&&Math.abs(me.x-BOARD.x)<1.6?'<div class="warnL">Você está à frente da linha: dardo não conta!</div>':'')}

/* ================= ROLETA RUSSA (minigame) ================= */
const myGun={has:false,self:false,aim:false,mode:'roleta',ammo:6,cd:0,reload:0,pulls:0,bullet:1+Math.floor(Math.random()*6)};
let thirdPerson=false;const holes=[];
function thirdOn(){const av=avatars[myId];return mode==='walk'&&(thirdPerson||(av&&av.emoteT>0)||(myGun.has&&myGun.self))}
function toggleGun(){if(mode!=='walk'||me.ko>0)return;myGun.has=!myGun.has;myGun.self=false;myGun.aim=false;if(myGun.has){dartMode=false;if(me.held)dropHeld();toast(myGun.mode==='roleta'?'Revólver na mão (roleta russa: 1 bala). B troca para tiro ao alvo.':'Revólver na mão (tiro ao alvo: 6 balas). B troca para roleta russa.')}}
function gunMode(){if(!myGun.has)return;myGun.mode=myGun.mode==='roleta'?'tiro':'roleta';myGun.ammo=6;myGun.pulls=0;myGun.bullet=1+Math.floor(Math.random()*6);sfx('tambor',8);
  toast(myGun.mode==='tiro'?'Tiro ao alvo: 6 balas. Botão direito mira, clique atira, C recarrega.':'Roleta russa: 1 bala no tambor. C gira o tambor.')}
function reloadGun(){if(myGun.mode!=='tiro'||myGun.reload>0||myGun.ammo===6)return;myGun.reload=1.3;sfx('tambor',8);toast('Recarregando...')}
function spinDrum(){if(myGun.mode==='tiro'){reloadGun();return}myGun.pulls=0;myGun.bullet=1+Math.floor(Math.random()*6);sfx('tambor',8);toast('Tambor girado.')}
function rayHit(o,d){ // primeiro alvo na direção d (jogadores, alvo de dardos, parede)
  let best={t:Infinity,type:'nada'};
  for(const id in avatars){if(id===myId)continue;const av=avatars[id],pl=S&&S.players[id];if(!pl||pl.left)continue;
    const ox=av.x-o.x,oz=av.z-o.z,dd=d.x*d.x+d.z*d.z;if(dd<1e-6)continue;const t=(ox*d.x+oz*d.z)/dd;if(t<=0)continue;
    const px=o.x+d.x*t-av.x,pz=o.z+d.z*t-av.z,py=o.y+d.y*t;if(Math.hypot(px,pz)<0.3&&py>0&&py<1.95&&t<best.t)best={t,type:'player',id}}
  if(d.z<0){const t=(BOARD.z-o.z)/d.z;const x=o.x+d.x*t,y=o.y+d.y*t;if(t>0&&t<best.t&&Math.hypot(x-BOARD.x,y-BOARD.y)<=BOARD.r)best={t,type:'board',p:[x,y,BOARD.z+0.002]}}
  best=canHitTest(o,d,best);
  if(memeCan())for(const b of S.balls){if(b.in)continue;const w=t2w(b.x,b.y),ox=w.x-o.x,oy=BALLY-o.y,oz=w.z-o.z,t=ox*d.x+oy*d.y+oz*d.z;if(t<=0||t>=best.t)continue; // modo meme: dá tiro nas bolas
    const qx=o.x+d.x*t-w.x,qy=o.y+d.y*t-BALLY,qz=o.z+d.z*t-w.z;if(qx*qx+qy*qy+qz*qz<(BR*1.35)**2)best={t,type:'ball',n:b.n,p:[o.x+d.x*t,o.y+d.y*t,o.z+d.z*t]}}
  for(const id in props){const pr=props[id];if(pr.broken)continue;const ox=pr.p.x-o.x,oy=pr.p.y-o.y,oz=pr.p.z-o.z,t=ox*d.x+oy*d.y+oz*d.z;if(t<=0||t>=best.t)continue;
    const r=Math.max(pr.rad,0.06),qx=o.x+d.x*t-pr.p.x,qy=o.y+d.y*t-pr.p.y,qz=o.z+d.z*t-pr.p.z;if(qx*qx+qy*qy+qz*qz<r*r)best={t,type:'prop',id,p:[o.x+d.x*t,o.y+d.y*t,o.z+d.z*t]}}
  for(const b of COLLIDERS){let t0=0,t1=best.t,ok=true;for(const [a,mn,mx] of [['x',b.minx,b.maxx],['y',b.miny,b.maxy],['z',b.minz,b.maxz]]){const v=d[a];
      if(Math.abs(v)<1e-9){if(o[a]<mn||o[a]>mx){ok=false;break}continue}let ta=(mn-o[a])/v,tb=(mx-o[a])/v;if(ta>tb)[ta,tb]=[tb,ta];t0=Math.max(t0,ta);t1=Math.min(t1,tb);if(t0>t1){ok=false;break}}
    if(ok&&t0>0.05&&t0<best.t)best={t:t0,type:'wall',p:[o.x+d.x*t0,o.y+d.y*t0,o.z+d.z*t0]}}
  if(best.type==='nada'){let t=1e9;for(const [axis,lim] of [['x',ROOM.x],['z',ROOM.z],['y',ROOM.h]]){const v=d[axis];if(Math.abs(v)<1e-6)continue;const tt=((v>0?lim:(axis==='y'?0:-lim))-o[axis])/v;if(tt>0&&tt<t)t=tt}
    best={t,type:'wall',p:[o.x+d.x*t,o.y+d.y*t,o.z+d.z*t]}}
  return best}
const sparkL=[];function sparks(p){for(let i=0;i<6;i++){const m=new THREE.Mesh(new THREE.BoxGeometry(0.008,0.008,0.008),new THREE.MeshBasicMaterial({color:0xffc060}));m.position.set(p[0],p[1],p[2]);scene.add(m);
  sparkL.push({m,v:new THREE.Vector3((Math.random()-.5)*3,Math.random()*2,(Math.random()-.5)*3),t:0})}}
function addHole(p){const m=new THREE.Mesh(new THREE.CircleGeometry(0.012,10),new THREE.MeshBasicMaterial({color:0x080808}));m.position.set(p[0],p[1],p[2]);
  const n=new THREE.Vector3(-p[0],1.5-p[1],-p[2]);m.lookAt(p[0]+n.x,p[1]+n.y,p[2]+n.z);scene.add(m);holes.push(m);if(holes.length>30)scene.remove(holes.shift())}
function fireGun(){
  const tnow=performance.now();if(!myGun.has||me.ko>0||!S||tnow<myGun.cd||myGun.reload>0)return;
  let bang,memeH=null;
  if(memeCan()&&!myGun.self){const o=camera.position,d=lookDir(),h=rayHit({x:o.x,y:o.y,z:o.z},{x:d.x,y:d.y,z:d.z});if(h.type==='ball')memeH=h} // tiro na bola sempre dispara
  if(memeH){bang=true;myGun.cd=tnow+380}
  else if(myGun.mode==='tiro'){if(myGun.ammo<=0){sfx('click',10);toast('Sem balas. Aperte C para recarregar.');myGun.cd=tnow+250;return}myGun.ammo--;bang=true;myGun.cd=tnow+380}
  else{myGun.pulls++;bang=myGun.pulls>=myGun.bullet;myGun.cd=tnow+300}
  playAnim(myId,'shoot');netSend({t:'anim',kind:'shoot'});vmKick=bang?1:0.25;camShake=bang?0.2:0.12;
  if(!bang){sfx('click',10);netSend({t:'gun',bang:false});toast('CLICK ('+myGun.pulls+'/6)');return}
  if(myGun.mode==='roleta'&&!memeH){myGun.pulls=0;myGun.bullet=1+Math.floor(Math.random()*6)}
  sfx('bang',16);me.shake=Math.max(me.shake,myGun.aim?0.3:0.6);flashT=0.12;
  let hit;
  if(myGun.self)hit={type:'self'};
  else{const o=camera.position,d=lookDir();const h=rayHit({x:o.x,y:o.y,z:o.z},{x:d.x,y:d.y,z:d.z});hit=h;
    if(h.type==='board'){const sc=dartScore(h.p[0]-BOARD.x,h.p[1]-BOARD.y);hit.label=sc.label}
    if(h.type==='can'){canKnock(h.i,[d.x,d.y,d.z],myId);netSend({t:'can',i:h.i,d:[d.x,d.y,d.z]})}
    if(h.type==='ball'){memeShot(h.n,d.x,d.z);hit={type:'wall',p:h.p}}
    if(h.type==='prop'){const pr=props[h.id];
      if(pr){if(pr.holder===myId)me.held=null;
        if(ITEM_TYPES[pr.type].breaks){netSend({t:'break',id:pr.id});breakProp(pr)}
        else{pr.holder=null;pr.resting=false;pr.by=myId;pr.hit={};pr.v.set(d.x*6,d.y*6+2,d.z*6);pr.spin.set((Math.random()-.5)*20,(Math.random()-.5)*20,(Math.random()-.5)*20);
          netSend({t:'throw',id:pr.id,p:[pr.p.x,pr.p.y,pr.p.z],v:[pr.v.x,pr.v.y,pr.v.z],s:[pr.spin.x,pr.spin.y,pr.spin.z]})}}}}
  netSend({t:'gun',bang:true,hit});onGun(myId,{bang:true,hit});
}
function onGun(by,m){
  const pb=S&&S.players[by];const nm=pb?esc(pb.name):'Alguém';
  if(!m.bang){if(by!==myId)sfx('click',5);return}
  if(by!==myId){sfx('bang',12);playAnim(by,'shoot')}
  const h=m.hit||{};
  if(h.type==='self'){log(nm+' brincou de roleta russa e desmaiou.');knockOut(by)}
  else if(h.type==='player'){const v=S.players[h.id];log(nm+' acertou '+(v?esc(v.name):'alguém')+' com um tiro. Desmaiou!');knockOut(h.id)}
  else if(h.type==='board'){addHole(h.p);log(nm+' acertou o alvo com um tiro: '+esc(h.label||''))}
  else if(h.type==='prop'){if(h.p)sparks(h.p)}
  else if(h.p)addHole(h.p);
}
function knockOut(id){sfx('queda',12);const av=avatars[id];if(av){av.ko=4;av.koUntil=performance.now()+4000}
  if(id===myId){me.ko=4;me.koUntil=performance.now()+4000;myGun.self=false;$('fade').classList.add('on');setTimeout(()=>$('fade').classList.remove('on'),1400);if(mode!=='walk'){mode='walk'}if(me.held)dropHeld();toast('Você desmaiou!')}}
let flashT=0;const gunLight=new THREE.PointLight(0xffc070,0,4,2);scene.add(gunLight);


/* ================= MODO MEME: TACADA DE BALA =================
   Na sua vez (bolas paradas), com o revólver na mão, um tiro numa bola é a sua tacada: a bola atingida sai com força na
   direção do tiro. Acertou a branca: tacada normal. Acertou outra bola: ela sai andando e a branca nem tocou em nada,
   então é falta (é meme). Fora da sua vez a bala passa pelas bolas. */
function memeCan(){return !!(S&&S.meme&&inGame&&S.turn===myId&&!moving&&!S.over&&mode==='walk')}
function memeShot(n,dx,dz){const l=Math.hypot(dx,dz)||1,v=C.MAXV*(0.62+Math.random()*0.25),vx=dx/l*v,vy=dz/l*v,c=C.getBall(0),obs=tableObstacles();
  S.ballInHand=false;S.kitchen=false;
  if(n===0){netSend({t:'shot',cx:c.x,cy:c.y,vx,vy,spin:{x:0,y:0},obs});C.setState(S);C.startShot(c.x,c.y,vx,vy,{x:0,y:0},true,obs)}
  else{netSend({t:'shot',cx:c.x,cy:c.y,vx:0,vy:0,spin:{x:0,y:0},obs,hit:{n,vx,vy}});C.setState(S);C.startShot(c.x,c.y,0,0,{x:0,y:0},true,obs);const b=C.getBall(n);b.vx=vx;b.vy=vy}
  moving=true;sfx('cue',20);toast(n===0?'Tacada de bala!':'Tiro na bola '+(n>20?n-20:n)+'! A branca não tocou em nada: falta.')}
try{if(typeof barHint==='function'){const _bh=barHint;barHint=function(){const h=_bh();if(h)return h;if(S&&S.meme&&inGame&&S.turn===myId&&!moving&&mode==='walk')return myGun.has?'Modo meme: atire numa bola para tacar (a branca = tacada normal)':'Modo meme: R pega o revólver e você taca dando tiro';return h}}}catch(e){}
