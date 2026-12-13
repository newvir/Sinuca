/* ================= CONTROLES ================= */
const keys={};
function requestLock(){if(inGame&&document.pointerLockElement!==canvas){try{const r=canvas.requestPointerLock();if(r&&r.catch)r.catch(()=>{})}catch(e){}}}
document.addEventListener('pointerlockchange',()=>{const L=document.pointerLockElement===canvas;
  if(!L&&inGame&&!chatOpen&&$('help').classList.contains('hidden')&&$('bxMenu').classList.contains('hidden')&&!cardsOn&&!ffOn&&!dmOn&&!$('over').classList.contains('hidden')===false)$('pause').classList.remove('hidden');
  if(L)$('pause').classList.add('hidden')});
canvas.addEventListener('click',()=>{initAudio();if(inGame&&document.pointerLockElement!==canvas&&!chatOpen&&!cardsOn&&!ffOn&&!dmOn)requestLock()});
$('pause').addEventListener('click',e=>{if(e.target.closest('button,input,label,select,option,a'))return;requestLock()});
let chatOpen=false;
window.addEventListener('keydown',e=>{
  if(chatOpen){if(e.key==='Enter'){const t=$('chatIn').value.trim();if(t){netSend({t:'chat',text:t.slice(0,120)});log('<b>Você:</b> '+esc(t));chatAnim(myId)}closeChat()}else if(e.key==='Escape')closeChat();return}
  if(dmOn&&inGame){if(e.code==='Escape'||e.code==='KeyE'){e.preventDefault();closeDomino(true)}return}
  if(ffOn&&inGame){e.preventDefault();if(e.code==='Escape'||e.code==='KeyE'){closeFF(true)}else if(!e.repeat&&(e.code==='Space'||FF_KEYS.includes(e.code)))ffInput(e.code);return}
  if(cardsOn&&inGame){const inp=e.target.tagName==='INPUT';
    if(e.code==='Escape'||(e.code==='KeyE'&&!inp)){e.preventDefault();closeCards(true)}else if(e.code==='KeyT'&&!inp){e.preventDefault();openChat()}else if(e.code==='F1'){e.preventDefault();toggleHelp()}return}
  if(!inGame||e.target.tagName==='INPUT')return;
  if(mode==='ring'){if(['Space','Tab','KeyQ','KeyF','KeyR','KeyC','KeyZ'].includes(e.code))e.preventDefault();bxKey(e,true);return}
  if(mode==='arm'){awKey(e);return}
  if(e.code==='F1'){e.preventDefault();toggleHelp();return}
  if(e.code==='Tab'){e.preventDefault();topView=true;return}
  keys[e.code]=true;
  if(e.code==='KeyE'&&!e.repeat&&me.ko<=0&&mode==='walk'){const h=barE();if(h){h();return}}
  if(e.code==='KeyE'&&!e.repeat&&me.ko<=0){if(mode==='stance'||mode==='place'){mode='walk';camTrans=0.3}else if(mode==='walk'&&nearMesa())openMesa(nearMesa());else if(mode==='walk'&&nearCards())openCards();else if(mode==='walk'&&nearFF())openFF();else if(myTurnReady()){dartMode=false;myGun.has=false;autoStance()}}
  if(e.code==='KeyF'&&!e.repeat&&mode==='walk'&&!dartMode)tryGrab();
  if(e.code==='KeyG'&&!e.repeat&&mode==='walk'){dartMode=!dartMode;if(dartMode)myGun.has=false;if(dartMode&&me.held)dropHeld();toast(dartMode?'Dardos na mão. Vá até a linha no chão perto do alvo.':'Dardos guardados.')}
  if(e.code==='KeyT'&&!e.repeat){e.preventDefault();openChat()}
  if(e.code==='KeyR'&&!e.repeat)toggleGun();
  if(e.code==='KeyC'&&!e.repeat&&myGun.has)spinDrum();
  if(e.code==='KeyB'&&!e.repeat&&myGun.has)gunMode();
  if(e.code==='KeyQ'&&!e.repeat&&myGun.has&&mode==='walk'){myGun.self=true;myGun.aim=false}
  if(e.code==='KeyI'&&!e.repeat&&mode==='walk'&&me.ko<=0&&!myGun.has&&!dartMode&&!me.held&&!moving&&!chatOpen&&!cardsOn&&!ffOn&&!dmOn){
    e.preventDefault();if(beginCueInspect(myId,2.8)){netSend({t:'cueInspect',duration:2.8});toast('Inspecionando taco')}
  }
  if(e.code==='KeyV'&&!e.repeat){thirdPerson=!thirdPerson;toast(thirdPerson?'Câmera em terceira pessoa':'Câmera em primeira pessoa')}
  if((e.code==='ControlLeft'||e.code==='ControlRight')&&mode==='stance'){locked=true;e.preventDefault()}
  if(e.code==='KeyX'&&!e.repeat&&!wheel){wheel={x:0,y:0,sel:null};$('wheel').classList.remove('hidden');renderWheel()}
});
window.addEventListener('keyup',e=>{keys[e.code]=false;bxKeys[e.code]=false;
  if(e.code==='KeyQ')myGun.self=false;
  if(e.code==='Tab')topView=false;
  if((e.code==='ControlLeft'||e.code==='ControlRight')&&mode==='stance'&&!mouseL){locked=false;pull=0;maxPull=0}
  if(e.code==='KeyX'&&wheel){const sel=wheel.sel;wheel=null;$('wheel').classList.add('hidden');
    if(sel==='jogar')throwRandom();else if(sel){netSend({t:'emote',kind:sel});doEmote(myId,sel)}}
});
window.addEventListener('blur',()=>{for(const k in keys)keys[k]=false;for(const k in bxKeys)bxKeys[k]=false;topView=false});
function openChat(){chatOpen=true;$('chatIn').classList.remove('hidden');document.exitPointerLock&&document.exitPointerLock();setTimeout(()=>$('chatIn').focus(),30)}
function closeChat(){chatOpen=false;$('chatIn').value='';$('chatIn').classList.add('hidden');$('chatIn').blur();if(!cardsOn)requestLock()}
let mouseL=false;
canvas.addEventListener('contextmenu',e=>e.preventDefault());
document.addEventListener('mousedown',e=>{
  if(!inGame||document.pointerLockElement!==canvas)return;initAudio();
  if(mode==='ring'){bxMouse(e.button,true,e.shiftKey);return}
  if(mode==='arm')return;
  if(e.button===2){if(mode==='walk'&&myGun.has){myGun.aim=true;return}lookHeld=true;return}
  if(e.button!==0)return;mouseL=true;
  if(mode==='stance'){locked=true;pull=0;maxPull=0;strokeHist.length=0;return}
  if(mode==='place'){const c=C.getBall(0);if(C.canPlace(c.x,c.y,S.kitchen)){netSend({t:'place',x:c.x,y:c.y});enterStance()}else toast('Posição inválida para a branca.');return}
  if(mode==='walk'&&myGun.has){fireGun();return}
  if(mode==='walk'&&dartMode&&dartsLeft>0){dartCharging=true;dartCharge=0;dartHold=0;return}
  if(mode==='walk'&&me.held){me.charging=true;me.charge=0}
});
document.addEventListener('mouseup',e=>{
  if(e.button===2){lookHeld=false;lookOff.yaw=lookOff.pitch=0;myGun.aim=false;return}
  if(e.button!==0)return;mouseL=false;
  if(mode==='stance'&&!keys.ControlLeft&&!keys.ControlRight){locked=false;pull=0;maxPull=0}
  if(dartCharging){dartCharging=false;throwDart(dartCharge)}
  if(me.charging&&me.held){const pr=props[me.held];me.charging=false;if(pr){const d=lookDir();launch(pr,d,me.charge,false)}}
  me.charging=false;
});
function toggleHelp(){const h=$('help');h.classList.toggle('hidden');if(!h.classList.contains('hidden')){helpOpenT=performance.now();if(document.pointerLockElement)document.exitPointerLock()}}
let helpOpenT=0;
document.addEventListener('wheel',e=>{if(!$('help').classList.contains('hidden')&&document.pointerLockElement){$('help').scrollTop+=e.deltaY;return}if(mode==='stance'&&inGame&&document.pointerLockElement===canvas){aimA+=(e.deltaY>0?1:-1)*0.0012}},{passive:true});
document.addEventListener('mousemove',e=>{
  if(!inGame||document.pointerLockElement!==canvas||mode==='ring')return;
  const mx=e.movementX*cfg.sens,my=e.movementY*cfg.sens;
  if(wheel){wheel.x=clamp(wheel.x+mx,-120,120);wheel.y=clamp(wheel.y+my,-120,120);renderWheel();return}
  if(me.stun>0.5||me.ko>0)return;
  if(mode==='stance'){
    if(lookHeld){lookOff.yaw-=mx*0.003;lookOff.pitch=clamp(lookOff.pitch-my*0.003,-0.6,0.9);return}
    if(keys.ShiftLeft||keys.ShiftRight){spin.x=clamp(spin.x+mx*0.006,-0.8,0.8);spin.y=clamp(spin.y-my*0.006,-0.8,0.8);const l=Math.hypot(spin.x,spin.y);if(l>0.8){spin.x*=0.8/l;spin.y*=0.8/l}renderSpin();return}
    if(locked){const now=performance.now();strokeHist.push({t:now,my});while(strokeHist.length&&now-strokeHist[0].t>160)strokeHist.shift();
      pull=clamp(pull+my*0.0032,0,1);if(pull>maxPull)maxPull=pull;
      if(my<0&&maxPull>0.04&&pull<=0){const fwd=strokeHist.reduce((a,h)=>a+Math.min(0,h.my),0);const speed=Math.min(1,-fwd/110);doShoot(Math.min(1,maxPull*(0.5+0.65*speed)))}
      return}
    aimA+=mx*0.0016;return}
  if(mode==='place'){const c=C.getBall(0);
    const nx=c.x+mx*0.0021/S2M,ny=c.y+my*0.0021/S2M;
    if(C.canPlace(nx,ny,S.kitchen)){c.x=nx;c.y=ny}else if(C.canPlace(nx,c.y,S.kitchen))c.x=nx;else if(C.canPlace(c.x,ny,S.kitchen))c.y=ny;
    sendPlaceThrottled();return}
  const ads=myGun.has&&myGun.aim?0.55:1;me.yaw-=mx*0.0022*ads;me.pitch=clamp(me.pitch-my*0.0022*ads,-1.45,1.4);
});
let lastPlace=0;function sendPlaceThrottled(){const t=performance.now();if(t-lastPlace>60){lastPlace=t;const c=C.getBall(0);netSend({t:'place',x:c.x,y:c.y})}}

/* ================= MOVIMENTO ================= */
function movePlayer(dt){
  if(me.stun>0)me.stun-=dt;me.shake=Math.max(0,me.shake-dt*1.5);me.ko=me.koUntil?Math.max(0,(me.koUntil-performance.now())/1000):0;
  if(flashT>0){flashT-=dt;gunLight.position.copy(camera.position);gunLight.intensity=flashT>0?40:0}
  if(mode==='ring'||mode==='arm'){me.vx=me.vz=0;return 0}
  let ix=0,iz=0;const px0=me.x;
  if(mode==='walk'&&me.stun<=0.3&&!chatOpen&&!cardsOn&&!ffOn&&!dmOn&&!(me.ko>0)){if(keys.KeyW)iz-=1;if(keys.KeyS)iz+=1;if(keys.KeyA)ix-=1;if(keys.KeyD)ix+=1}
  [ix,iz]=drunkInput(ix,iz);
  const sp=(keys.ShiftLeft||keys.ShiftRight)?3.8:2.1;const l=Math.hypot(ix,iz)||1;ix/=l;iz/=l;
  const sy=Math.sin(me.yaw),cy=Math.cos(me.yaw);
  const tx=(ix*cy+iz*sy)*sp*(ix||iz?1:0),tz=(-ix*sy+iz*cy)*sp*(ix||iz?1:0);
  const k=1-Math.exp(-dt*12);me.vx+=(tx-me.vx)*k;me.vz+=(tz-me.vz)*k;
  me.x+=me.vx*dt;me.z+=me.vz*dt;
  {const sp=Math.hypot(me.vx,me.vz);if(sp>0.6){me.stepT=(me.stepT||0)+dt*sp;if(me.stepT>1.05){me.stepT=0;sfx('passo',6)}}}
  const pr=0.28;
  for(const b of COLLIDERS){if(b.maxy<0.5)continue;const cx=clamp(me.x,b.minx,b.maxx),cz=clamp(me.z,b.minz,b.maxz),dx=me.x-cx,dz=me.z-cz,d=Math.hypot(dx,dz);
    if(d<pr){if(d<1e-6){const opts=[[b.minx-pr,me.z],[b.maxx+pr,me.z],[me.x,b.minz-pr],[me.x,b.maxz+pr]];let bo=null,bd=1e9;for(const o of opts){const dd=Math.hypot(o[0]-me.x,o[1]-me.z);if(dd<bd){bd=dd;bo=o}}me.x=bo[0];me.z=bo[1]}
      else{me.x=cx+dx/d*pr;me.z=cz+dz/d*pr}}}
  worldClamp(px0,pr);
  return Math.hypot(me.vx,me.vz);
}

/* ================= CÂMERA ================= */
const camTarget=new THREE.PerspectiveCamera();let bob=0; // câmera 'fantasma' (lookAt de câmera aponta o -Z pro alvo)
function updateCamera(dt,speed){
  for(const sh of shades)sh.visible=!topView&&mode!=='place';
  camTarget.up.set(0,1,0);
  if(topView){camTarget.position.set(0,ROOM.h-0.08,0);camTarget.up.set(0,0,-1);camTarget.lookAt(0,TOP,0)}
  else if(S&&shotCam(camTarget,dt)){}
  else if(SPEC.on&&S&&specCam(camTarget,dt)){}
  else if(mode==='stance'&&S){const w=cueW(),dx=Math.cos(aimA),dz=Math.sin(aimA);
    const back=0.5+pull*0.12,yaw=lookOff.yaw,pit=lookOff.pitch;
    const ox=-dx*back,oz=-dz*back,cs=Math.cos(yaw),sn=Math.sin(yaw);
    const rx=ox*cs-oz*sn,rz=ox*sn+oz*cs;
    camTarget.position.set(w.x+rx*Math.cos(pit),BALLY+0.14+Math.sin(pit)*0.6,w.z+rz*Math.cos(pit));
    {const p=camTarget.position,ox2=Math.max(0,Math.abs(p.x)-(TW/2-0.03)),oz2=Math.max(0,Math.abs(p.z)-(TD/2-0.03)),out=Math.max(ox2,oz2);
      if(out>0)p.y=Math.max(p.y,TOP+0.1+Math.min(0.25,out*1.4))} // perto da tabela: sobe a câmera por cima do trilho
    camTarget.lookAt(w.x+dx*0.9*(lookHeld?0:1),BALLY-0.02,w.z+dz*0.9*(lookHeld?0:1));}
  else if(mode==='place'&&S){camTarget.position.set(0,TOP+1.4,0);camTarget.up.set(0,0,-1);camTarget.lookAt(0,TOP,0)}
  else if(cardsOn&&!(me.ko>0)){camTarget.position.set(CT_SEATS[0].x,1.6,CT_SEATS[0].z+0.05);camTarget.lookAt(CT.x,CT.h-0.2,CT.z+0.1)}
  else if(dmOn&&!(me.ko>0)){const M=MESAS[dmKind];camTarget.position.set(M.x,1.35,M.z+0.72);camTarget.lookAt(M.x,M.h,M.z)}
  else if(ffOn&&!(me.ko>0)){camTarget.position.set(FF.x,1.45,FF.z+0.55);camTarget.lookAt(FF.x,FF.h,FF.z)}
  else if(typeof dartCam!=='undefined'&&dartCamTick(performance.now())){const d=dartCam.d;camTarget.position.set(BOARD.x+(d.p.x-BOARD.x)*0.3+0.12,BOARD.y+0.04,BOARD.z+0.78);camTarget.lookAt(BOARD.x+(d.p.x-BOARD.x)*0.5,BOARD.y+(d.p.y-BOARD.y)*0.5,BOARD.z)}
  else if(mode==='ring'&&bxCam(camTarget)){}
  else if(mode==='arm'&&awCam(camTarget)){}
  else if(thirdOn()||me.ko>0){const f={x:-Math.sin(me.yaw),z:-Math.cos(me.yaw)},av=avatars[myId];
    const front=!thirdPerson&&((av&&av.emoteT>0)||(myGun.has&&myGun.self));
    if(front){const a=myGun.self?0.7:0.25,fx=f.x*Math.cos(a)-f.z*Math.sin(a),fz=f.x*Math.sin(a)+f.z*Math.cos(a);
      camTarget.position.set(me.x+fx*1.9,1.6,me.z+fz*1.9);camTarget.lookAt(me.x,1.35,me.z)}
    else{const back=me.ko>0?1.6:2.1;camTarget.position.set(me.x-f.x*back,me.ko>0?1.3:1.85,me.z-f.z*back);camTarget.lookAt(me.x+f.x*0.6,me.ko>0?0.3:1.35,me.z+f.z*0.6)}}
  else{bob+=speed*dt*6;const by=speed>0.3?Math.sin(bob)*0.025:0;
    camTarget.position.set(me.x,EYE+by,me.z);camTarget.rotation.set(me.pitch,me.yaw,0,'YXZ')}
  {const fv=(typeof dartCam!=='undefined'&&dartCam)?40:mode==='stance'&&!topView?56:(mode==='walk'&&myGun.has&&myGun.aim&&!thirdOn()?42:70);if(Math.abs(camera.fov-fv)>0.1){camera.fov+=(fv-camera.fov)*0.2;camera.updateProjectionMatrix()}}
  if(camTrans>0){camTrans-=dt;const k=1-Math.exp(-dt*14);camera.position.lerp(camTarget.position,k);camera.quaternion.slerp(camTarget.quaternion,k)}
  else{camera.position.copy(camTarget.position);camera.quaternion.copy(camTarget.quaternion)}
  if(me.shake>0){camera.position.x+=(Math.random()-.5)*me.shake*0.04;camera.position.y+=(Math.random()-.5)*me.shake*0.04}
}

