/* ================= FLUXO DO JOGO ================= */
function startSolo(){solo=true;online=false;isHost=true;myId='solo';
  let nb=+($('soloBots')?$('soloBots').value:0);if(settings.mode==='8'&&nb>0&&nb%2===0){nb=Math.min(5,nb+1);toast('8 bolas é em duplas: entrou mais 1 bot para fechar '+(nb+1)+' jogadores.')}const lv=$('soloBotLv')?$('soloBotLv').value:'medio',pl=[{id:myId,name:myName,skin:mySkin,color:myColor}],bots={};
  for(let k=1;k<=nb;k++){const id='B'+k;pl.push({id,name:botName3(lv,k),skin:'cj',color:(myColor+k)%6});bots[id]=lv}
  const rc=nb>0?+(($('soloRace')||{}).value||0):0;const s=C.newGame(pl,{mode:settings.mode,race:rc,fb:false,timer:0,felt:settings.felt,practice:!rc&&(nb===0||(settings.mode!=='br'&&settings.mode!=='8'&&!($('soloRol')&&$('soloRol').checked)))});s.bots=nb?bots:null;s.meme=!!($('soloMeme')&&$('soloMeme').checked);for(const k in BOTS)delete BOTS[k];startFromState(s)}
function botName3(lv,k){return (SinucaIA.NAMES[(k*3+Math.floor(Math.random()*3))%SinucaIA.NAMES.length])+' ('+SinucaIA.LEVELS[lv].name+')'}
function hostStart(){
  if(settings.mode==='8'&&lobbyPlayers.length>1&&lobbyPlayers.length%2===1){lobbyErr('8 bolas é em duplas: precisa de 2, 4 ou 6 jogadores. Adicione ou tire um bot.');return}
  const s=C.newGame(lobbyPlayers,{mode:settings.mode,fb:settings.fb,race:settings.race|0,timer:settings.timer,felt:settings.felt});s.gid=Math.random().toString(36).slice(2,10);s.stake=settings.stake|0;s.meme=!!settings.meme;const bots={};for(const p of lobbyPlayers)if(p.bot)bots[p.id]=p.bot;s.bots=Object.keys(bots).length?bots:null;for(const k in BOTS)delete BOTS[k];
  netSend({t:'start',S:s});startFromState(s);
}
function startFromState(s){if(!assetsReady&&performance.now()-(window.__waitT||performance.now())<12000){const a=arguments;if(!window.__waitT){window.__waitT=performance.now();toast('Preparando os gráficos, só um instante...')}setTimeout(()=>startFromState(...a),300);return}window.__waitT=0; // entrar no meio da preparação travava o jogo

  C.setState(s);S=C.S;moving=false;C.clearShot();inGame=true;lastEvSeq=S.evSeq;rq.length=0;rqCur=null;
  removeAvatars();resetProps();setFelt(S.felt);setTimeout(()=>{try{tutStart()}catch(e){}},900);try{betOnStart()}catch(e){console.warn('aposta',e)}
  try{Carteira.get();if(Carteira.adulterada&&!window.__advT){window.__advT=1;toast('As fichas foram editadas fora do jogo: a carteira voltou para o último valor válido.')}}catch(e){}
  const ids=S.order,n=ids.length,i=ids.indexOf(myId);
  const a=(i<0?0:i)/n*Math.PI*2+0.3;me.x=Math.cos(a)*2.3;me.z=Math.sin(a)*1.75;me.yaw=Math.atan2(me.x,me.z);me.pitch=-0.2;me.held=null;me.stun=0;
  for(const id of ids)ensureAvatar(id);
  hideOverlays();$('hud').classList.remove('hidden');
  $('logBox').innerHTML='';log(S.msg);mode='walk';turnT=performance.now();
  updateHUD();requestLock();
  if(myTurnReady())autoStance();
  setTimeout(warmShaders,1500);setTimeout(warmShaders,5000);
}
function applySync(ns){for(const k in ballPrev)delete ballPrev[k];C.setState(ns);S=C.S;for(const b of S.balls){b.vx=0;b.vy=0}moving=false;C.clearShot();onNewState()}
let lastTurnKey='';
function onNewState(){
  S=C.S;if(!S)return;
  for(const e of S.events)if(e.seq>lastEvSeq){rq.push(e);lastEvSeq=e.seq}
  if(S.msg)log(S.msg);
  for(const id of S.order){const av=ensureAvatar(id);drawLabel(av,S.players[id])}
  const key=S.turn+'|'+S.shotNo+'|'+S.rackNo;if(key!==lastTurnKey){lastTurnKey=key;turnT=performance.now()}
  if(S.turn!==myId&&(mode==='stance'||mode==='place'))mode='walk';
  if(myTurnReady()&&!dartMode&&!cardsOn)autoStance();
  updateHUD();
}
function myTurnReady(){return S&&inGame&&!S.over&&S.turn===myId&&S.players[myId]&&S.players[myId].alive&&!moving&&!rqCur&&!rq.length&&!(me.ko>0)}
function autoStance(){if(S.ballInHand){mode='place';camTrans=0.35}else enterStance()}
function cueW(){const c=C.getBall(0);return t2w(c.x,c.y)}
function stanceSpot(b,dx,dz){for(let t=0.85;t<3;t+=0.05){const x=b.x-dx*t,z=b.z-dz*t;if(Math.abs(x)>OUT_L+0.16||Math.abs(z)>OUT_W+0.16)return {x,z}}return {x:b.x-dx*3,z:b.z-dz*3}}
function enterStance(){
  const c=C.getBall(0),pt=w2t(me.x,me.z);aimA=Math.atan2(c.y-pt.y,c.x-pt.x);
  mode='stance';pull=0;maxPull=0;locked=false;lookOff.yaw=lookOff.pitch=0;camTrans=0.35;
  if(me.held)dropHeld();
}
function doShoot(power){
  if(!myTurnReady()||mode!=='stance'||RP.play)return;
  const c=C.getBall(0);const v=Math.max(0.8,Math.pow(power,1.15)*C.MAXV),vx=Math.cos(aimA)*v,vy=Math.sin(aimA)*v,sp={x:spin.x,y:spin.y};
  const obs=tableObstacles();netSend({t:'shot',cx:c.x,cy:c.y,vx,vy,spin:sp,obs});
  const brk=S.isBreak&&power>0.55;C.setState(S);C.startShot(c.x,c.y,vx,vy,sp,true,obs);moving=true;sfx(brk&&sndBuf.abertura?'abertura':'cue',v);
  locked=false;pull=0;maxPull=0;strokeHist.length=0;
  const w=cueW(),d={x:Math.cos(aimA),z:Math.sin(aimA)},sp2=stanceSpot(w,d.x,d.z);me.x=sp2.x;me.z=sp2.z;me.yaw=Math.atan2(d.x,d.z)+Math.PI;
}
function tableObstacles(){const out=[];for(const id in props){const pr=props[id];if(pr.holder||pr.broken)continue;
    if(pr.p.y<TOP-0.01||pr.p.y>TOP+0.5||Math.abs(pr.p.x)>TW/2+0.02||Math.abs(pr.p.z)>TD/2+0.02)continue;
    const t=w2t(pr.p.x,pr.p.z);out.push({x:+t.x.toFixed(2),y:+t.y.toFixed(2),r:+(Math.min(pr.rad,0.2)/S2M*0.85).toFixed(2)})}return out}
function onStop(){for(const k in ballPrev)delete ballPrev[k];
  moving=false;const sh=C.shot;if(!sh){rpEnd(null);return}
  if(!online||sh.byMe){C.evaluate();if(online)netSend({t:'sync',S:C.S});onNewState()}
  else C.clearShot();
  try{rpEnd(sh)}catch(e){console.warn('replay',e)}
  if(mode==='stance'&&S.turn!==myId)mode='walk';
}
function checkTimer(){
  if(!S||!S.timer||S.over||moving||rqCur||rq.length)return;
  const left=S.timer-(performance.now()-turnT)/1000;
  if(cardsOn&&S.turn===myId&&left<8&&left>0){closeCards(false);toast('Sua vez na sinuca! Clique na tela.')}
  if(ffOn&&S.turn===myId&&left<8&&left>0&&ffG.st!=='play'){closeFF(false);toast('Sua vez na sinuca! Clique na tela.')}
  $('timer').textContent=S.timer?Math.max(0,Math.ceil(left))+'s':'';
  $('timer').classList.toggle('low',left<10);
  if(left<=0&&S.turn===myId&&inGame){C.setState(S);C.timeoutShot();C.evaluate();if(online)netSend({t:'sync',S:C.S});mode='walk';onNewState()}
}
C.hooks.pocket=(b,p)=>{const f=t2w(b.x,b.y),t=pocketW(p);drops[b.n]={t0:performance.now(),fx:f.x,fz:f.z,tx:t.x,tz:t.z};sfx('pocket',8)};
C.hooks.ball=dv=>sfx('ball',dv);
C.hooks.rail=v=>sfx('rail',v);

/* ================= ROLETA ================= */
const drum=$('drum'),dg=drum.getContext('2d');
function rouletteTick(now){
  if(!rqCur&&rq.length){rqCur=Object.assign({t0:now,phase:0},rq.shift());const p=S.players[rqCur.id];
    $('rName').textContent=(rqCur.id===myId?'Você':p.name)+' puxa o gatilho...';$('rRes').textContent='';$('rRes').className='';$('roulette').classList.remove('hidden');sfx('tambor',8)}
  if(!rqCur)return;
  const k=(now-rqCur.t0)/1000,p=S.players[rqCur.id];
  dg.clearRect(0,0,260,260);dg.save();dg.translate(130,130);dg.rotate(k<1.5?k*k*9:Math.PI*2*Math.floor(9*2.25/(Math.PI*2)));
  dg.fillStyle='#2a2a2e';dg.beginPath();dg.arc(0,0,110,0,7);dg.fill();dg.strokeStyle='#888';dg.lineWidth=6;dg.stroke();
  for(let i=0;i<6;i++){const a=i/6*Math.PI*2;dg.fillStyle=i<rqCur.pulls-1?'#555':'#0b0b0c';dg.beginPath();dg.arc(Math.cos(a)*62,Math.sin(a)*62,24,0,7);dg.fill();dg.strokeStyle='#aaa';dg.lineWidth=3;dg.stroke()}
  dg.fillStyle='#777';dg.beginPath();dg.arc(0,0,16,0,7);dg.fill();dg.restore();
  {const av=avatars[rqCur.id];if(av){av.gun='self';av.gunT=0.2}}
  if(gun){gun.visible=true;$('drum').style.visibility='hidden';gun.rotation.y=-0.5+Math.sin(k*1.3)*0.25;gun.rotation.x=0.15;
    if(gunCyl){const ang=k<1.5?k*k*14:Math.round(1.5*1.5*14/(Math.PI/3))*(Math.PI/3);gunCyl.quaternion.copy(gunCyl.userData.q0).multiply(new THREE.Quaternion().setFromAxisAngle(gunCyl.userData.axis,ang))}
    gunFlash.intensity=rqCur.bang&&k>1.6&&k<1.75?60:0;}
  if(k>1.6&&rqCur.phase===0){rqCur.phase=1;
    if(rqCur.bang){sfx('bang',16);$('rRes').textContent='BANG! '+(rqCur.id===myId?'Você foi eliminado.':p.name+' foi eliminado.');if(rqCur.id===myId)setTimeout(()=>deadShow(),1200);$('rRes').className='bang';shakeAll(rqCur.id===myId?1.2:0.4);
      if(rqCur.id===myId){$('fade').classList.add('on');setTimeout(()=>$('fade').classList.remove('on'),1600)}}
    else{sfx('click',10);$('rRes').textContent='CLICK. Sobreviveu ('+rqCur.pulls+'/6)';$('rRes').className='click'}}
  if(k>3.1){try{botReact(rqCur)}catch(e){}rqCur=null;$('roulette').classList.add('hidden');if(gun){gun.visible=false;gunFlash.intensity=0}$('drum').style.visibility='';turnT=performance.now();
    if(!rq.length){if(S.over)showOver();else if(myTurnReady()&&!dartMode)autoStance()}}
}
const STAT={n:0,t0:0,fps:0,worst:0,last:0};
function statsTick(now){{const fh=document.getElementById('fichasHud');if(fh&&inGame){const t='Fichas: '+Carteira.get();if(fh.textContent!==t)fh.textContent=t;fh.classList.remove('hidden')}}if(typeof CT_BOTS!=='undefined')for(const b of CT_BOTS)b.tag.visible=!!cardsOn;STAT.n++;const ft=now-(STAT.last||now);STAT.last=now;if(ft>STAT.worst)STAT.worst=ft;if(now-STAT.t0<500)return;
  STAT.fps=STAT.n*1000/(now-STAT.t0);const worst=STAT.worst;STAT.n=0;STAT.t0=now;STAT.worst=0;const el=document.getElementById('stats');if(!el||el.classList.contains('hidden'))return;
  const mem=performance.memory?(performance.memory.usedJSHeapSize/1048576).toFixed(0)+' MB (limite '+(performance.memory.jsHeapSizeLimit/1048576).toFixed(0)+' MB)':'não disponível neste navegador';
  const inf=renderer.info;el.innerHTML='FPS: <b>'+STAT.fps.toFixed(0)+'</b> · pior quadro: '+worst.toFixed(0)+' ms<br>RAM do jogo: '+mem+'<br>Desenhos: '+inf.render.calls+' · triângulos: '+(inf.render.triangles/1000).toFixed(0)+'k · texturas: '+inf.memory.textures+' · resolução: '+renderer.getPixelRatio().toFixed(2)+'x'}
function updateVM(dt){
  if(myGun.reload>0){myGun.reload-=dt;if(myGun.reload<=0){myGun.ammo=6;toast('Revólver carregado (6 balas).')}}
  if(!vm)return;const show=inGame&&myGun.has&&mode==='walk'&&!thirdOn()&&!rqCur&&!(me.ko>0)&&!(gun&&gun.visible);vm.visible=show;
  vmAim+=((myGun.aim?1:0)-vmAim)*Math.min(1,dt*12);vmKick=Math.max(0,vmKick-dt*5);
  const rl=myGun.reload>0?Math.sin(Math.min(1,1-myGun.reload/1.3)*Math.PI):0;
  vm.position.set(0.62*(1-vmAim),-0.5+0.2*vmAim-rl*0.35+vmKick*0.05,1.3+0.35*vmAim+vmKick*0.18);
  vm.rotation.set(vmKick*0.45+rl*0.6,0.06*(1-vmAim),rl*0.8);
  if(vmFlash){vmFlash.visible=show&&flashT>0.05;vmFlash.position.set(vm.position.x-0.02,vm.position.y+0.1,vm.position.z-0.55);gunFlash.intensity=vmFlash.visible?40:(rqCur?gunFlash.intensity:0);gunFlash.position.copy(vmFlash.position)}
}
function shakeAll(v){me.shake=Math.max(me.shake,v)}

/* ================= AÇÕES ================= */
function onHit(victim,by,item,dx,dz){
  const v=S&&S.players[victim],b=S&&S.players[by];if(!v)return;sfx('impacto',14);
  log((b?esc(b.name):'Alguém')+' acertou '+esc(v.name)+' com '+(ITEM_NAMES[item]||'um objeto')+'.');
  const av=avatars[victim];if(av)av.hitT=0.5;
  if(victim===myId){me.stun=0.9;me.shake=Math.max(me.shake,0.7);me.vx+=dx*3;me.vz+=dz*3;
    if(mode==='stance'){aimA+=(Math.random()-.5)*0.14;locked=false;pull=0;maxPull=0}
    if(me.held)dropHeld()}
}
function doEmote(id,kind,dur){const av=avatars[id];if(!av||!EMOTE_TXT[kind])return;const d=Number.isFinite(+dur)&&+dur>0?Math.min(30,Math.max(0.2,+dur)):emoteDur(kind);
  av.emote=kind;av.emoteT=d;av.emoteStart=performance.now();av.emoteSeq=(av.emoteSeq||0)+1;const seq=av.emoteSeq;
  const p=S&&S.players&&S.players[id];if(p)drawLabel(av,p,EMOTE_TXT[kind]);
  if(kind==='aplaudir')sfx('aplauso',10);
  setTimeout(()=>{const cur=avatars[id];if(cur&&S&&cur.emoteSeq===seq&&cur.emoteT<=0&&S.players[id])drawLabel(cur,S.players[id])},Math.ceil(d*1000)+80)}
function lookDir(){return new THREE.Vector3(0,0,-1).applyQuaternion(camera.quaternion)}
function throwRandom(){
  if(!S)return;const type=RANDOM_ITEMS[Math.floor(Math.random()*RANDOM_ITEMS.length)];
  const id=myId+'_'+rid();const d=lookDir(),p=camera.position.clone().addScaledVector(d,0.45);p.y-=0.12;
  const pr=addProp(id,type,p.x,p.y,p.z,true);launch(pr,d,0.7,true);
}
function launch(pr,d,charge,isNew){
  const sp=4+charge*10;pr.holder=null;pr.resting=false;pr.by=myId;pr.hit={};
  pr.v.set(d.x*sp,d.y*sp+1.2+charge*1.2,d.z*sp);if(charge>0){playAnim(myId,'throw');netSend({t:'anim',kind:'throw'})}pr.spin.set((Math.random()-.5)*12,(Math.random()-.5)*12,(Math.random()-.5)*12);
  netSend({t:'throw',id:pr.id,item:isNew?pr.type:undefined,p:[pr.p.x,pr.p.y,pr.p.z],v:[pr.v.x,pr.v.y,pr.v.z],s:[pr.spin.x,pr.spin.y,pr.spin.z]});
  if(me.held===pr.id)me.held=null;
}
function dropHeld(){const pr=props[me.held];me.held=null;if(!pr)return;const d=lookDir();d.y=0;d.normalize();pr.p.addScaledVector(d,0.1);launch(pr,d,0,false);pr.v.multiplyScalar(0.1)}
function tryGrab(){
  if(me.held){dropHeld();return}
  if(!alive())return;
  const eye=camera.position,d=lookDir();let best=null,bd=9;
  for(const id in props){const pr=props[id];if(pr.holder||pr.broken)continue;const to=pr.p.clone().sub(eye),dist=to.length();if(dist>2.3)continue;
    const dot=to.normalize().dot(d);if(dot>0.93&&dist<bd){bd=dist;best=pr}}
  if(best){best.holder=myId;best.resting=false;best.by=myId;me.held=best.id;netSend({t:'grab',id:best.id})}
}
function lookTarget(){const eye=camera.position,d=lookDir();for(const id in props){const pr=props[id];if(pr.holder||pr.broken)continue;const to=pr.p.clone().sub(eye),dist=to.length();if(dist<2.3&&to.normalize().dot(d)>0.93)return pr}return null}
function alive(){return S&&S.players[myId]&&S.players[myId].alive}


/* eliminado: aparece um quadro com "Jogar de novo" (sozinho) ou "Assistir" (online, o host decide a próxima) */
function deadShow(){if(!inGame||!S||S.over)return;const el=$('deadBox');
  el.innerHTML='<b>Você foi eliminado</b><div>'+(solo?'<button id="dAgain" class="btn g">Jogar de novo (Enter)</button>':'')+'<button id="dWatch" class="btn">Assistir até o fim</button></div><small>'+(solo?'':'A próxima partida começa quando o dono da sala mandar. ')+'O: assistir pela visão de quem joga</small>';
  el.classList.remove('hidden');if(document.pointerLockElement)document.exitPointerLock();setTimeout(()=>$('pause').classList.add('hidden'),150);
  const a=$('dAgain');if(a)a.onclick=()=>{el.classList.add('hidden');startSolo()};
  $('dWatch').onclick=()=>{el.classList.add('hidden');try{requestLock()}catch(e){}}}
addEventListener('keydown',e=>{const el=$('deadBox');if(!el||el.classList.contains('hidden'))return;if(e.code==='Enter'&&solo){e.preventDefault();el.classList.add('hidden');startSolo()}});
setInterval(()=>{const el=$('deadBox');if(el&&!el.classList.contains('hidden'))$('pause').classList.add('hidden'); /* o quadro já dá as opções: o menu de pausa não abre por trás */
  if(el&&!el.classList.contains('hidden')&&(!inGame||!S||S.over||(S.players[myId]&&S.players[myId].alive)))el.classList.add('hidden')},500);
