/* ================= VISUAIS DO TURNO ================= */
function aimVisuals(){
  myCue.visible=false;guideLine.visible=false;ghost.visible=false;ghostBall.visible=false;placeRing.visible=false;guideRib.visible=false;
  if(!S||!inGame)return;const c=C.getBall(0);if(c.in)return;const w=cueW();
  if(mode==='place'){placeRing.visible=true;placeRing.position.set(w.x,TOP+0.002,w.z);placeRing.material.color.setHex(C.canPlace(c.x,c.y,S.kitchen)?0xffffff:0xff3333)}
  if(mode==='stance'&&!moving){const dx=Math.cos(aimA),dz=Math.sin(aimA);
    placeCue(myCue,w,dx,dz,pull);myCue.visible=true;
    if(cfg.guide){const g=C.computeGuide(c.x,c.y,aimA),gw=t2w(g.gx,g.gy),pos=guideArr,bad=g.ball&&!C.legalFirst(g.ball.n);pos.fill(0);
      for(const i of [7,13,10,16])pos[i]=-5;
      pos.set([w.x+dx*BR,BALLY,w.z+dz*BR,gw.x-dx*BR,BALLY,gw.z-dz*BR],0);
      if(g.ball&&!bad){const bw=t2w(g.ball.x,g.ball.y),L=0.1+g.dot*0.25;pos.set([bw.x,BALLY,bw.z,bw.x+g.od.x*L,BALLY,bw.z+g.od.y*L],6);
        const cl=Math.hypot(g.cd.x,g.cd.y);if(cl>0.05){const L2=0.04+cl*0.2;pos.set([gw.x,BALLY,gw.z,gw.x+g.cd.x/cl*L2,BALLY,gw.z+g.cd.y/cl*L2],12)}}
      setGuide(pos,true);
      const gc=bad?0xff3333:0xffffff;ghost.visible=true;ghost.position.set(gw.x,TOP+0.001,gw.z);ghost.material.color.setHex(gc);
      ghostBall.visible=true;ghostBall.position.set(gw.x,BALLY,gw.z);ghostBall.material.color.setHex(gc)}}
}
function placeCue(cue,w,dx,dz,pl){const back=BR+0.012+pl*0.25;cue.position.set(w.x-dx*back,BALLY+0.004,w.z-dz*back);cue.lookAt(w.x-dx*back+dx,BALLY+0.004-0.08,w.z-dz*back+dz)}
function updateAvatars(dt,now){
  if(!S)return;
  for(const id in avatars){const av=avatars[id],p=S.players[id];if(!p){av.root.visible=false;av.cue.visible=false;continue}
    if(av.label){const dx=camera.position.x-av.root.position.x,dz=camera.position.z-av.root.position.z;av.label.visible=(id===myId?thirdPerson:dx*dx+dz*dz>1.7*1.7)&&!(mode==='ring'&&av.bx);}
    if(id===myId){av.spd=window.__forceSpd||Math.hypot(me.vx,me.vz);av.x=me.x;av.z=me.z;av.yaw=me.yaw;av.pitch=me.pitch;av.mode=mode;av.aim=aimA;av.pull=pull;av.darts=dartMode;av.gun=myGun.has?(myGun.self?'self':myGun.aim?'aim':'hold'):'';
      if(mode==='stance'&&S){const w=cueW(),dx=Math.cos(aimA),dz=Math.sin(aimA),sp=stanceSpot(w,dx,dz);av.x=sp.x;av.z=sp.z;av.yaw=Math.atan2(dx,dz)+Math.PI}}
    else{av.spd=Math.hypot(av.tx-av.x,av.tz-av.z)*8;av.ko=av.koUntil?Math.max(0,(av.koUntil-performance.now())/1000):0;const k=1-Math.exp(-dt*10);av.x+=(av.tx-av.x)*k;av.z+=(av.tz-av.z)*k;let dy=av.tyaw-av.yaw;dy=Math.atan2(Math.sin(dy),Math.cos(dy));av.yaw+=dy*k}
    if((av.mode==='stance'||av.mode==='place')&&(!S||S.turn!==id||S.over))av.mode='walk';
    {const sm=av.suit;if(sm&&!sm.visible&&sm.userData.born&&(sm.userData.posed||performance.now()-sm.userData.born>2500))sm.visible=true} // só quem está com a vez fica na pose de tacada
    const first=id===myId&&!topView&&mode==='walk'&&!thirdOn();
    const hideMe=id===myId&&(first||((mode==='stance'||mode==='place')&&!topView))&&!(me.ko>0);
    av.root.visible=!p.left&&(!hideMe||cfg.mirror);
    if(id===myId&&(av.layer!==(hideMe?2:0)||av.layerK!==av.root.children.length+'|'+!!(av.suit&&av.suit.userData.mc))){av.layer=hideMe?2:0;av.layerK=av.root.children.length+'|'+!!(av.suit&&av.suit.userData.mc); /* refaz quando o modelo chega depois */ /* camada 2: só o espelho enxerga você em primeira pessoa */av.root.traverse(o=>o.layers.set(av.layer))}
    av.root.position.set(av.x,av.bx?RING.y:0,av.z);av.root.rotation.y=av.yaw+Math.PI;
    if(id!==myId)av.body.visible=!camInside(av.x,av.z,av.bx?RING.y:0);
    else{const dx=camera.position.x-av.x,dz=camera.position.z-av.z;av.body.visible=!((mode==='stance'||mode==='place')&&dx*dx+dz*dz<0.95*0.95)} // mirando: seu próprio braço não tapa a tela
    av.body.rotation.x=av.mode==='stance'?0.45:0;av.body.position.y=av.mode==='stance'?-0.12:0;
    const mcOn=!!(av.suit.userData.mc&&ANIMS);if(mcOn&&av.mode==='stance'){av.body.rotation.x=0;av.body.position.y=0; /* corpo 12 cm à esquerda da linha do taco: o taco passa ao lado do quadril direito, não por dentro */
      const a=av.aim||0,wx=Math.sin(a)*0.12,wz=-Math.cos(a)*0.12,ry=-av.root.rotation.y;av.body.position.x=wx*Math.cos(ry)+wz*Math.sin(ry);av.body.position.z=-wx*Math.sin(ry)+wz*Math.cos(ry)}
    else if(av.body.position.x||av.body.position.z)av.body.position.x=av.body.position.z=0;
    if((av.ko>0||(id===myId&&me.ko>0))&&!mcOn){av.body.rotation.x=-Math.PI/2;av.body.position.y=0.18}
    if(!p.alive){if(!mcOn){av.body.rotation.z=Math.PI/2;av.body.position.y=0.15}av.body.traverse(o=>{if(o.material&&!o.userData.ghosted){o.material=o.material.clone();o.material.transparent=true;o.material.opacity=0.35;o.userData.ghosted=1}})}
    if(av.hitT>0){av.hitT-=dt;av.body.rotation.z=Math.sin(av.hitT*30)*0.15}else if(p.alive||mcOn)av.body.rotation.z=0;
    animRig(av,dt,now,p);
    // taco
    const c=C.getBall(0);
    if(av.mode==='stance'&&id===S.turn&&!moving&&!c.in&&id!==myId){const w=cueW();placeCue(av.cue,w,Math.cos(av.aim),Math.sin(av.aim),av.pull||0);av.cue.visible=true}
    else if(id!==myId||mode==='walk'){const r=av.yaw+Math.PI;let hx=av.x+Math.cos(r)*0.36,hz=av.z-Math.sin(r)*0.36,hy=1.5;
      const mcH=av.suit.userData.mc&&ANIMS&&av.suit.userData.mc.slot.handP;if(mcH&&!av.gun){const hp=mcH.getWorldPosition(new THREE.Vector3());hx=hp.x;hz=hp.z;hy=hp.y+0.62}
      av.cue.position.set(hx,hy,hz);av.cue.lookAt(hx,hy+1.5,hz);av.cue.visible=p.alive&&!p.left&&!av.bx&&!av.arm&&!(av.cueInspectEnd>now)&&!(id===myId&&mode==='walk'&&!topView)}
    else av.cue.visible=false;
  }
  cueInspectUpdateVM(now);
}


/* ================= ANIMAÇÕES DO BONECO ================= */
const EMOTE_TXT={aplaudir:'aplaudindo',mao:'acenando',beber:'bebendo',dedo:'mostrando o dedo',joinha:'joinha',rir:'rindo',dancar:'dançando',dancar2:'dançando',vitoria:'comemorando',provocar:'provocando',conversar:'conversando',pose:'fazendo pose',pose2:'fazendo pose'};
function lerpR(o,x,z,k){const bz=o.userData.baseZ||0;o.rotation.x+=(x-o.rotation.x)*k;o.rotation.z+=((z||0)+bz-o.rotation.z)*k}
function animRig(av,dt,now,p){
  if(av.suit.userData.skel){const ud=av.suit.userData;
    if(!ud.mc&&ANIMS&&!ud.mcTried){ud.mcTried=true;ud.mc=mcMap(av.suit)}
    if(ud.mc&&ANIMS){try{animMocap(av,dt,now)}catch(e){ud.mc=null;console.warn('animação',e)}return}
    if(!ANIMS&&!ANIMS_FAIL&&now<12000)return;animSkel(av,dt,now);return}
  const rig=av.suit.userData.rig;if(!rig||!av.suit.parent)return;
  const k=1-Math.exp(-dt*14),spd=Math.min(1,(av.spd||0)/2);av.ph=(av.ph||0)+dt*(av.spd||0)*4.5;
  let lx=0,lz=0.06,rx=0,rz=-0.06,legL=Math.sin(av.ph)*0.55*spd,legR=-legL,hx=0,ty=0;
  lx=-legL*0.7;rx=legR*0.7*-1;
  if(av.mode==='stance'){lx=-1.35;lz=0.25;rx=-0.95;rz=-0.1;legL=0.25;legR=-0.15}
  if(av.darts){rx=-1.9;rz=-0.15}
  if(av.gun==='aim'){rx=-1.55;rz=-0.05}else if(av.gun==='self'){rx=-2.55;rz=-0.75}
  if(av.gun&&!rig.gun.userData.rev)gunSwap(rig.gun);rig.gun.visible=!!av.gun;
  let em=av.emoteT>0?av.emote:null;if(av.emoteT>0)av.emoteT-=dt;
  rig.finger.visible=em==='dedo';rig.thumb.visible=em==='joinha';rig.mug.visible=em==='beber';
  if(em==='aplaudir'){const w=Math.sin((now-(av.emoteStart||now))/65)*0.3;lx=-1.25;rx=-1.25;lz=-0.35-w;rz=0.35+w}
  else if(em==='mao'){rx=-2.9;rz=Math.sin((now-(av.emoteStart||now))/120)*0.4}
  else if(em==='beber'){rx=-2.35;rz=-0.55;hx=-0.35}
  else if(em==='dedo'){rx=-1.75;rz=-0.1}
  else if(em==='joinha'){rx=-1.45;rz=-0.05}
  else if(em==='rir'){lx=-0.35;rx=-0.35;lz=-0.5;rz=0.5;hx=-0.25+Math.sin((now-(av.emoteStart||now))/80)*0.12;ty=Math.sin((now-(av.emoteStart||now))/90)*0.05}
  else if(em==='dancar'||em==='dancar2'){const t=(now-(av.emoteStart||now))/180*(em==='dancar2'?-1:1);lx=-2.6+Math.sin(t)*0.5;rx=-2.6-Math.sin(t)*0.5;legL=Math.sin(t*2)*0.4;legR=-legL;ty=Math.sin(t)*0.25}
  else if(em==='vitoria'){lx=-2.8;rx=-2.8;lz=-0.35;rz=0.35;ty=-0.08+Math.sin((now-(av.emoteStart||now))/130)*0.04}
  else if(em==='provocar'){rx=-1.35;rz=-0.55;hx=-0.08+Math.sin((now-(av.emoteStart||now))/190)*0.08}
  else if(em==='conversar'){rx=-1.0;rz=-0.35;lx=-0.55;ty=Math.sin((now-(av.emoteStart||now))/260)*0.06}
  else if(em==='pose'){lx=-1.05;rx=-1.05;lz=-0.45;rz=0.45;ty=-0.04}
  else if(em==='pose2'){lx=-1.2;rx=-1.2;lz=0.25;rz=-0.25;ty=0.08}
  if(av.animT>0){av.animT-=dt;const q=1-av.animT/0.45;if(av.anim==='throw'||av.anim==='dart'){rx=-2.8+q*3.3;rz=-0.1}else if(av.anim==='shoot'){rx+= -0.35*Math.sin(q*Math.PI)}}
  lerpR(rig.arms[0],lx,lz,k);lerpR(rig.arms[1],rx,rz,k);lerpR(rig.legs[0],legL,0,k);lerpR(rig.legs[1],legR,0,k);
  rig.head.rotation.x+=(hx-rig.head.rotation.x)*k;rig.torso.rotation.y+=(ty-rig.torso.rotation.y)*k;
}
function resolveOneShot(av,now){if(!av.onePending||!ANIMS||!ANIMS.clips.arremessar)return;av.onePending=false;av.oneClip='arremessar';av.oneLen=ANIMS.clips.arremessar.dur;
  const elapsed=Math.max(0,(now-(av.animStarted||now))/1000);av.oneT=Math.max(0,av.oneLen-0.76-elapsed)}
function playAnim(id,kind){const av=avatars[id];if(!av)return;const now=performance.now();av.anim=kind;av.animT=0.45;av.animStarted=now;
  if(kind==='throw'||kind==='dart'){av.onePending=true;av.oneT=0;resolveOneShot(av,now)}else{av.onePending=false;av.oneT=0}} /* resolve o clipe mesmo quando o GLB/anims.json termina de carregar depois do evento */

/* ================= HUD ================= */
function esc(s){return String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]))}
function log(html){const el=$('logBox');const d=document.createElement('div');d.innerHTML=html;el.appendChild(d);while(el.children.length>7)el.removeChild(el.firstChild);
  setTimeout(()=>d.classList.add('old'),9000)}
function toast(t){const el=$('toast');el.textContent=t;el.style.opacity=1;clearTimeout(toast._t);toast._t=setTimeout(()=>el.style.opacity=0,2400)}
function drumSVG(pulls,dead){let s='<svg viewBox="0 0 24 24" class="drum'+(dead?' dead':'')+'"><circle cx="12" cy="12" r="10" fill="none" stroke="currentColor" stroke-width="2"/>';
  for(let i=0;i<6;i++){const a=i/6*Math.PI*2-Math.PI/2;s+='<circle cx="'+(12+Math.cos(a)*5.6).toFixed(1)+'" cy="'+(12+Math.sin(a)*5.6).toFixed(1)+'" r="2" fill="currentColor" opacity="'+(i<pulls?0.3:1)+'"/>'}return s+'</svg>'}
function ballDot(n){if(n>20)return '<span class="bd" style="background:'+BRCOL[n]+'"><i>'+(n-20)+'</i></span>';const c=BALLCOL[n<=8?n:n-8],bg=n>8?'linear-gradient(#fff 24%,'+c+' 24% 76%,#fff 76%)':c;return '<span class="bd" style="background:'+bg+'"><i>'+n+'</i></span>'}
function updateHUD(){
  if(!S)return;
  $('order').innerHTML=S.order.map(id=>{const p=S.players[id];return '<span class="'+(id===S.turn&&!S.over?'cur ':'')+(p.alive?'':'dead')+'" style="color:'+(p.alive?PCOL[p.color%6]:'#777')+'">'+esc(p.name)+(id===myId?' (você)':'')+' '+(S.mode==='br'?'<b class="pts">'+((S.pts&&S.pts[id])||0)+' pts</b>':(S.race?'<b class="pts">🏆 '+(p.wins||0)+'/'+S.race+'</b>':drumSVG(p.pulls,!p.alive)+'<small>'+p.pulls+'/6</small>'))+'</span>'}).join('<b class="arr">→</b>');
  const cur=S.players[S.turn];$('curName').innerHTML=cur?'<span style="color:'+PCOL[cur.color%6]+'">'+esc(cur.name)+'</span>'+(S.mode==='br'?' '+((S.pts&&S.pts[S.turn])||0)+' pts':(S.race?' 🏆 '+(cur.wins||0)+'/'+S.race:drumSVG(cur.pulls)+' '+cur.pulls+'/6')):'';
  if(S.mode==='8'){const t=C.teamOf(S.turn),gr=S.groups&&S.groups[t];$('ballNow').innerHTML=!gr?'Mesa aberta: qualquer bola menos a 8':gr==='solid'?(C.groupLeft('solid')?'Vez das lisas (1 a 7)':'Agora é a 8!'):(C.groupLeft('stripe')?'Vez das listradas (9 a 15)':'Agora é a 8!')}
  else if(S.mode==='br'){const low=C.lowestOnTable(),left=S.balls.filter(b=>!b.in&&b.n>0).reduce((a,b)=>a+b.n-20,0);
    $('ballNow').innerHTML=!low?'':S.free&&!S.isBreak?'Bola livre: qualquer numerada sem castigo · restam '+left+' pts':'Bola da vez: '+ballDot(low)+' <b>'+C.BRN[low-20]+'</b> ('+(low-20)+') <small>(outra bola = castigo de 7 se errar) · restam '+left+' pts</small>'}
  else{const low=C.lowestOnTable();$('ballNow').innerHTML=low?'A bola a ser jogada é: '+ballDot(low):''}
  $('modeTag').textContent=C.MODES[S.mode].name+(S.fb?' · FB':'')+(solo?' · treino':'');
}
function updateHints(){
  let h='';const myTurn=S&&S.turn===myId&&alive()&&!S.over;
  if(!S||!inGame)h='';
  else if(cardsOn||ffOn||dmOn)h='';
  else if(mode==='ring'||mode==='arm')h='';
  else if(!alive())h='Você foi eliminado. Pode andar e assistir (WASD).';
  else if(moving)h='';
  else if(rqCur||rq.length)h='';
  else if(mode==='place')h='Bola na mão'+(S.kitchen?' (antes da linha)':'')+': mova o mouse para posicionar a branca e clique para confirmar. E para levantar.';
  else if(mode==='stance')h=locked?'Puxe o mouse para trás e empurre para frente para tacar (mais rápido = mais forte).':'Mouse: mira · Roda: ajuste fino · Segure o botão esquerdo (ou Ctrl) para travar · Shift+mouse: efeito · Botão direito: olhar · E: levantar';
  else if(myTurn)h='Sua vez! Aperte E para se posicionar na bola.';
  else if(me.ko>0)h='Você desmaiou...';
  else if(myGun.has)h=(myGun.mode==='tiro'?'Tiro ao alvo: '+myGun.ammo+'/6 balas · C recarrega':'Roleta russa: '+myGun.pulls+'/6 puxadas · C gira o tambor')+' · Botão direito: mirar · Clique: atirar · Segure Q e clique: na própria cabeça · B troca o modo · R guarda';
  else if(dartMode)h=dartsLeft>0?'Segure o clique para dar força e solte para arremessar o dardo (mire um pouco acima). G guarda os dardos.'+(myTurn?' Sua vez na sinuca: E.':''):'Buscando os dardos...';
  else{const t=lookTarget();h=me.held?'Clique (segure para mais força) para arremessar · F para soltar':t?'F para pegar '+(ITEM_NAMES[t.type]||'objeto'):barHint()?barHint():nearMesa()?'E: sentar e jogar '+MESAS[nearMesa()].nome+' (com os amigos da sala ou robôs)':nearFF()?'E: sentar e jogar faca nos dedos':nearCards()?'E: sentar na mesa de cartas (Poker e 21)':''}
  $('hint').textContent=h;
  $('powerWrap').classList.toggle('hidden',mode!=='stance');$('powerFill').style.height=(Math.max(pull,0)*100)+'%';$('powerMax').style.bottom=(maxPull*100)+'%';
  $('spinBox').classList.toggle('hidden',mode!=='stance');
  $('cross').classList.toggle('hidden',mode!=='walk'||topView||cardsOn||ffOn||dmOn);
  $('chargeBar').style.width=(me.charging?me.charge*100:dartCharging?dartCharge*100:0)+'%';$('chargeWrap').classList.toggle('hidden',!(me.charging||dartCharging));
}
function renderSpin(){$('spinDot').style.left=(50+spin.x*50)+'%';$('spinDot').style.top=(50-spin.y*50)+'%'}
const WHEEL_OPTS=[...document.querySelectorAll('#wheel .opt')].map(el=>({k:el.dataset.k,a:(+el.dataset.a)*Math.PI/180}));
function renderWheel(){if(!wheel)return;const d=Math.hypot(wheel.x,wheel.y);wheel.sel=null;
  if(d>25){const a=Math.atan2(wheel.y,wheel.x);let best=null,bd=9;for(const o of WHEEL_OPTS){let da=Math.abs(Math.atan2(Math.sin(a-o.a),Math.cos(a-o.a)));if(da<bd){bd=da;best=o}}wheel.sel=best.k}
  document.querySelectorAll('#wheel .opt').forEach(el=>el.classList.toggle('on',el.dataset.k===wheel.sel))}
function chatAnim(id){const av=avatars[id];if(av&&!(av.emoteT>0)&&av.suit.userData.mc){av.emote='conversar';av.emoteT=3}}
function showOver(){try{betSettle()}catch(e){console.warn('aposta',e)}
  if(S&&S.winner&&avatars[S.winner])doEmote(S.winner,'vitoria');
  if(S&&!S.practice&&window.__paid3!==S.rackNo+'|'+S.shotNo){window.__paid3=S.rackNo+'|'+S.shotNo;if(S.winner===myId){Carteira.add(300);toast('+300 fichas pela vitória!')}}
  if(!S||!S.over)return;if(cardsOn)closeCards(false);if(ffOn)closeFF(false);if(dmOn)closeDomino(false);mode='walk';
  const w=S.winner?S.players[S.winner]:null;
  $('oTitle').textContent=w?(S.winner===myId?'Você venceu!':w.name+' venceu!'):(solo?'Fim do treino':'Ninguém venceu');
  $('oText').innerHTML=S.mode==='br'?S.order.slice().sort((a,b)=>(S.pts[b]||0)-(S.pts[a]||0)).map(id=>esc(S.players[id].name)+': '+(S.pts[id]||0)+' pontos').join('<br>'):S.order.map(id=>{const p=S.players[id];return esc(p.name)+': '+(p.alive?'vivo':'eliminado')+' · '+p.pulls+'/6 · '+p.wins+' rodada(s)'}).join('<br>');
  $('bAgain').classList.toggle('hidden',!(isHost||solo));$('oWait').classList.toggle('hidden',isHost||solo);
  $('over').classList.remove('hidden');document.exitPointerLock&&document.exitPointerLock();
}
function hideOverlays(){['lobby','room','over','pause','testBox'].forEach(id=>$(id).classList.add('hidden'))}

/* ================= LOOP ================= */
let last=performance.now(),acc=0,poseT=0;const STEP=1000/60;
function frame(now){
  requestAnimationFrame(frame);statsTick(now);ffTick(now);try{botsTick(Math.min(0.1,(now-(window.__bt||now))/1000),now)}catch(e){console.warn('bot',e)}window.__bt=now;
  const dtMs=Math.min(100,now-last);last=now;const dt=dtMs/1000;acc+=dtMs;sfxN=0;
  let steps=0;
  while(acc>=STEP&&steps<6){
    if(moving&&S){for(const b of S.balls)ballPrev[b.n]=[b.x,b.y];C.setState(S);const any=C.physicsFrame();rpFrame();if(!any)onStop()}
    stepProps(STEP/1000,now);stepDarts(STEP/1000);
    acc-=STEP;steps++}
  if(steps>=6)acc=0;
  rpTick(dtMs);tutTick(now);try{cosTick(now)}catch(e){}
  if(inGame){
    const sp=movePlayer(dt);if(!soloPaused())try{bxTick(dt,now)}catch(e){console.warn('boxe',e)}try{barTick(dt,now)}catch(e){console.warn('bar',e)}
    if(me.charging)me.charge=Math.min(1,me.charge+dt*1.25);
    if(dartCharging){dartCharge=Math.min(1,dartCharge+dt*1.1);dartHold+=dt}
    updateDartPanel();
    updateCamera(dt,sp);if(window.__camFix){const c=window.__camFix;camera.position.set(c[0],c[1],c[2]);camera.lookAt(c[3],c[4],c[5])}drunkCam(now);if(camShake>0){camShake-=dt;const a=Math.max(0,camShake)*0.09;camera.rotateX(a*(0.6+Math.random()*0.5));camera.rotateY((Math.random()-0.5)*a*0.8)}updateAvatars(dt,now);try{if(STK.t>0)for(const id in avatars)specCue(id,avatars[id])}catch(e){}aimVisuals();rouletteTick(now);checkTimer();updateHints();cardsTick(now);
    if(online&&now-poseT>66){poseT=now;const avm=avatars[myId]||me;netSend({t:'pose',cos:cosPose(),cards:cardsOn?cardGame:ffOn?'ff':dmOn?(dmKind==='domino'?'dm':dmKind):'',x:+avm.x.toFixed(3),z:+avm.z.toFixed(3),yaw:+avm.yaw.toFixed(3),pitch:+me.pitch.toFixed(3),mode,aim:aimA,pull,darts:dartMode,gun:myGun.has?(myGun.self?'self':myGun.aim?'aim':'hold'):'',ko:me.ko>0?me.ko:0})}
  }else{const t=now/9000;camera.position.set(Math.cos(t)*3.4,2.1,Math.sin(t)*2.6);camera.lookAt(0,TOP,0);
    // menu: só desenha o bar depois de tudo pronto, e a 30 quadros por segundo (o menu fica leve para digitar e clicar)
    // menu: gira liso a ~30 quadros por segundo, em resolução baixa (fica atrás do painel) e sem refazer sombras
    if(!assetsReady||document.hidden)return;if(now-(window.__menuR||0)<32)return;window.__menuR=now;
    const mpr=Math.min(0.6,Q.pr);if(Math.abs(renderer.getPixelRatio()-mpr)>0.001){renderer.setPixelRatio(mpr);if(composer)composer.setPixelRatio(mpr)}}
  if(inGame&&Math.abs(renderer.getPixelRatio()-dyn.pr)>0.001){renderer.setPixelRatio(dyn.pr);if(composer)composer.setPixelRatio(dyn.pr)}
  if(window.__noRender)return;
  updateBalls(now);if(inGame)dynRes(dtMs);fxTick(now);dustTick(now);
  window.__shF=(window.__shF||0)+1;renderer.shadowMap.needsUpdate=inGame?(moving||window.__shF%2===0):window.__shF<3;
  if(typeof mirror!=='undefined'&&mirror)mirror.visible=inGame||QUAL==='baixa'; // sombras: todo quadro com bola andando, senão um sim um não
  if(composer&&cfg.fx&&inGame)composer.render(dt);else renderer.render(scene,camera);
  updateVM(Math.min(0.05,(now-(window.__lastVM||now))/1000));window.__lastVM=now;
  if((gun&&gun.visible)||(vm&&vm.visible)){renderer.autoClear=false;renderer.clearDepth();renderer.render(gunScene,gunCam);renderer.autoClear=true}
}

/* ================= LOBBY / UI ================= */
function lobbyErr(t){$('lobbyErr').textContent=t;$('roomErr').textContent=t}
function readLobby(){myName=($('iName').value.trim()||'Jogador').slice(0,16);localStorage.setItem('s3d_name',myName);mySkin=$('iSkin').value==='custom'?'cj':$('iSkin').value;localStorage.setItem('s3d_skin2',$('iSkin').value)}
function showRoom(){$('lobby').classList.add('hidden');$('room').classList.remove('hidden');renderRoom()}
function renderRoom(){
  $('rCode').textContent=roomCode;
  $('rPlayers').innerHTML=lobbyPlayers.map(p=>'<div class="rp"><span class="sw" style="background:'+PCOL[p.color%6]+'"></span>'+esc(p.name)+(p.id===myId?' (você)':'')+(p.id.startsWith('H')?' <small>host</small>':'')+'<small>'+(SKINS[p.skin]?SKINS[p.skin].name:'Terno')+'</small></div>').join('');
  document.querySelectorAll('#room [data-set]').forEach(el=>{el.disabled=!isHost});
  $('sMode').value=settings.mode;$('sFb').checked=settings.fb;$('sMeme').checked=!!settings.meme;if($('sRace'))$('sRace').value=String(settings.race||0);$('sTimer').value=String(settings.timer);$('sFelt').value=settings.felt;$('sStake').value=String(settings.stake||0);
  $('bStart').classList.toggle('hidden',!isHost);$('rBots').classList.toggle('hidden',!isHost);$('rWait').classList.toggle('hidden',isHost);setFelt(settings.felt);
}
function readSettings(){settings={mode:$('sMode').value,fb:$('sFb').checked,timer:+$('sTimer').value,felt:$('sFelt').value,stake:+$('sStake').value||0,meme:$('sMeme').checked,race:+($('sRace')?$('sRace').value:0)||0};setFelt(settings.felt);if(isHost)netSend({t:'lobby',players:lobbyPlayers,settings,code:roomCode})}
document.querySelectorAll('#room [data-set]').forEach(el=>el.addEventListener('change',readSettings));
$('iName').value=localStorage.getItem('s3d_name')||'';
{const sel=$('iSkin');for(const k in SKINS){if(SKINS[k].hidden)continue;const o=document.createElement('option');o.value=k;o.textContent=SKINS[k].name;sel.appendChild(o)}
  const o=document.createElement('option');o.value='custom';o.textContent='Arquivo do meu PC (só eu vejo)';sel.appendChild(o);
  sel.value=localStorage.getItem('s3d_skin2')||'cj';if(sel.value==='custom'||!SKINS[sel.value]||SKINS[sel.value].hidden)sel.value='cj';
  sel.addEventListener('change',()=>{$('skinFiles').classList.toggle('hidden',sel.value!=='custom')})}
$('skinFiles').addEventListener('change',e=>{
  const files=[...e.target.files];const model=files.find(f=>/\.(fbx|glb|gltf)$/i.test(f.name));if(!model){toast('Escolha um arquivo .fbx, .glb ou .gltf (pode junto com as texturas).');return}
  const blobs={};files.forEach(f=>blobs[f.name]=URL.createObjectURL(f));
  const manager=new THREE.LoadingManager();manager.setURLModifier(u=>{const base=decodeURIComponent(u.split(/[\\/]/).pop());return blobs[base]||u});
  const texFiles={};files.forEach(f=>{const n=f.name.toLowerCase();if(!/\.(png|jpe?g|bmp|tga|webp)$/.test(n))return;
    if(/head|face/.test(n))texFiles.head=f.name;else if(/shoe|feet|foot/.test(n))texFiles.shoes=f.name;else if(/leg|pant/.test(n))texFiles.legs=f.name;else if(/upper|body|torso/.test(n))texFiles.upper=f.name});
  SKINS.custom={name:'Arquivo local',url:blobs[model.name],ext:model.name.split('.').pop(),manager,blobs,texFiles};delete skinCache.custom;mySkinLocal='custom';
  toast('Personagem carregado: '+model.name);
});
$('bHost').onclick=()=>{initAudio();readLobby();hostRoom()};
$('bJoin').onclick=()=>{initAudio();readLobby();const c=$('iCode').value.trim().toUpperCase();if(c.length<4){lobbyErr('Digite o código da sala.');return}joinRoom(c)};
$('bSolo').onclick=()=>{initAudio();readLobby();settings.mode=$('soloMode').value;settings.felt=$('soloFelt').value;startSolo()};
$('bStart').onclick=()=>{readSettings();hostStart()};
$('bAddBot').onclick=()=>{if(!isHost||inGame||lobbyPlayers.length>=6)return;const lv=$('rBotLv').value,k=lobbyPlayers.length;lobbyPlayers.push({id:'B'+Math.random().toString(36).slice(2,6),name:botName3(lv,k),skin:'cj',color:k%6,bot:lv});netSend({t:'lobby',players:lobbyPlayers,settings,code:roomCode});renderRoom()};
$('bDelBot').onclick=()=>{if(!isHost||inGame)return;for(let i=lobbyPlayers.length-1;i>=0;i--)if(lobbyPlayers[i].bot){lobbyPlayers.splice(i,1);break}netSend({t:'lobby',players:lobbyPlayers,settings,code:roomCode});renderRoom()};
$('bLeaveRoom').onclick=()=>location.href=location.pathname+(NETKIND==='bc'?'?net=bc':'');
$('bCopy').onclick=()=>{const u=location.origin+location.pathname+'?sala='+roomCode+(NETKIND==='bc'?'&net=bc':'');(navigator.clipboard?navigator.clipboard.writeText(u):Promise.reject()).then(()=>toast('Link copiado!')).catch(()=>prompt('Copie o link:',u))};
$('bAgain').onclick=()=>{if(solo){startSolo();return}if(!isHost){netSend({t:'again'});return}
  lobbyPlayers=lobbyPlayers.filter(p=>p.id===myId||conns[p.id]||NETKIND==='bc');hostStart()};
$('bOverLeave').onclick=$('bQuit').onclick=()=>location.href=location.pathname+(NETKIND==='bc'?'?net=bc':'');
$('bResume').onclick=()=>requestLock();
document.querySelectorAll('[data-k]').forEach(()=>{});
document.querySelectorAll('#help .close').forEach(b=>b.onclick=()=>$('help').classList.add('hidden'));
for(const [id,key,fn] of [['cBright','bright',v=>renderer.toneMappingExposure=v],['cSens','sens',()=>{}],['cVol','vol',()=>{}]]){const el=$(id);el.value=cfg[key];
  el.addEventListener('input',()=>{cfg[key]=+el.value;localStorage.setItem('s3d_'+key,el.value);fn(+el.value)})}
for(const id of ['cQual','iQual']){const el=$(id);if(!el)continue;el.value=QUAL;el.addEventListener('change',()=>{localStorage.setItem('s3d_qual',el.value);toast(inGame?'Qualidade salva: vale quando recarregar a página (F5).':'Qualidade salva.')})}
$('cStats').checked=localStorage.getItem('s3d_stats')==='1';$('cStats').addEventListener('change',()=>{localStorage.setItem('s3d_stats',$('cStats').checked?'1':'0');$('stats').classList.toggle('hidden',!$('cStats').checked)});$('stats').classList.toggle('hidden',!$('cStats').checked);
$('cMirror').checked=cfg.mirror;$('cMirror').addEventListener('change',()=>setMirror($('cMirror').checked));if(!cfg.mirror)setMirror(false); /* o espelho de verdade só é criado depois da primeira carga (warmUp) */
$('cFx').checked=cfg.fx;$('cFx').addEventListener('change',()=>{cfg.fx=$('cFx').checked;localStorage.setItem('s3d_fx',cfg.fx?'1':'0');if(cfg.fx&&QUAL!=='alta')toast('Os efeitos só aparecem com a qualidade Alta.')});
$('cFollow').checked=cfg.follow;$('cFollow').addEventListener('change',()=>{cfg.follow=$('cFollow').checked;localStorage.setItem('s3d_follow',cfg.follow?'1':'0')});
$('bTut').onclick=()=>{localStorage.removeItem('s3d_tut');if(inGame){tutStart(true);toast('Tutorial reiniciado.')}else toast('O tutorial aparece quando você entrar no bar.')};
$('cReplay').checked=cfg.replay;$('cReplay').addEventListener('change',()=>{cfg.replay=$('cReplay').checked;localStorage.setItem('s3d_replay',cfg.replay?'1':'0')});
$('cGuide').checked=cfg.guide;$('cGuide').addEventListener('change',()=>{cfg.guide=$('cGuide').checked;localStorage.setItem('s3d_guide',cfg.guide?'1':'0')});
$('bTest').onclick=()=>{const r=C.runTests({fuzz:400});$('testOut').innerHTML='<b>'+r.passed+'/'+r.total+' testes passaram</b>\n\n'+r.results.map(x=>(x.ok?'<span class="ok">[OK]</span> ':'<span class="bad">[FALHOU]</span> ')+x.name+(x.detail?' -> '+x.detail:'')).join('\n');$('testBox').classList.remove('hidden')};
$('bTestClose').onclick=()=>$('testBox').classList.add('hidden');
{const q=new URLSearchParams(location.search).get('sala');if(q)$('iCode').value=q.toUpperCase().slice(0,6)}
if((matchMedia('(pointer:coarse)').matches&&!matchMedia('(pointer:fine)').matches)||Math.min(innerWidth,innerHeight)<500)$('mobileWarn').classList.remove('hidden');
