/* ================= ASSISTIR PELA VISÃO DE QUEM JOGA =================
   Quem está na sala e não é a vez dele aperta O: a câmera vai para trás da branca, igual à de quem está tacando,
   e mostra o taco dele puxando e batendo na bola. Durante a tacada a câmera segue a bola. O de novo, WASD ou a sua vez: volta. */
const SPEC={on:false,lastTurn:null};
const STK={id:null,w:null,a:0,t:0}; // a tacada de quem joga, vista de fora: o taco atravessa a bola por um instante
function specCan(){return inGame&&S&&!S.over&&S.turn!==myId&&mode==='walk'&&!miniBusy()&&!topView}
function specToggle(on){on=on==null?!SPEC.on:on;if(on&&!specCan()){toast('Dá para assistir quando for a vez de outro jogador na sinuca.');return}
  SPEC.on=on;SPEC.p=null;camTrans=on?0:0.5;$('specBar').classList.toggle('hidden',!on);if(on)specDraw()}
function specDraw(){const p=S&&S.players[S.turn];$('specBar').innerHTML='<b>ASSISTINDO</b> '+(p?esc(p.name):'')+' <small>O ou WASD volta</small>'}
function specCam(ct,dt){const id=S.turn,av=avatars[id];if(!av)return false;const now=performance.now();
  if(av.mode==='stance'){SPEC.aim=av.aim||0;SPEC.pull=av.pull||0;SPEC.st=now} // o modo do boneco pisca entre quadros: guarda a última mira
  const w=cueW(),tp=new THREE.Vector3(),tl=new THREE.Vector3();
  if(now-(SPEC.st||0)<1500){const dx=Math.cos(SPEC.aim),dz=Math.sin(SPEC.aim),back=0.85;
    tp.set(w.x-dx*back-dz*0.16,BALLY+0.33,w.z-dz*back+dx*0.16);tl.set(w.x+dx*1.2,BALLY,w.z+dz*1.2)} // um pouco acima e de lado: dá para ver o taco puxando e batendo
  else{tp.set(0,TOP+1.55,TD/2+1.25);tl.set(0,TOP,0)} // ainda não se posicionou: vista alta de lado da mesa
  if(!SPEC.p){SPEC.p=camera.position.clone();SPEC.l=tl.clone()}
  const k=1-Math.exp(-(dt||0.016)*9);SPEC.p.lerp(tp,k);SPEC.l.lerp(tl,k);ct.position.copy(SPEC.p);ct.lookAt(SPEC.l);return true}
let specPrevMoving=false;
function specTick(dt){if(!inGame||!S)return;
  if(SPEC.on){if(S.turn===myId||S.over||mode!=='walk'){specToggle(false);if(S.turn===myId)toast('Sua vez!')}else if(SPEC.lastTurn!==S.turn){SPEC.lastTurn=S.turn;specDraw()}}
  // começo da tacada de outra pessoa: guarda onde estava a branca e a mira, para desenhar o taco batendo
  if(moving&&!specPrevMoving&&S.turn!==myId){const av=avatars[S.turn];if(av){const b=RP.rec&&RP.rec.f[0]&&RP.rec.f[0].find(q=>q[0]===0);STK.id=S.turn;STK.w=b?t2w(b[1],b[2]):cueW();STK.a=av.aim||0;STK.t=0.32}}
  specPrevMoving=moving;if(STK.t>0)STK.t-=dt}
/* chamado depois de posicionar os tacos dos bonecos: mostra a batida para quem assiste */
function specCue(id,av){if(STK.t<=0||STK.id!==id||id===myId||!av.cue)return;const k=1-STK.t/0.32;
  placeCue(av.cue,STK.w,Math.cos(STK.a),Math.sin(STK.a),k<0.35?-0.16*(k/0.35):-0.16*(1-(k-0.35)/0.65));av.cue.visible=true}
addEventListener('keydown',e=>{if(!inGame||chatOpen||e.repeat)return;
  if(e.code==='KeyO'&&!barMenuOpen()){specToggle();return}
  if(SPEC.on&&['KeyW','KeyA','KeyS','KeyD','Escape'].includes(e.code))specToggle(false)});
try{if(typeof barHint==='function'){const _bh=barHint;barHint=function(){const h=_bh();if(h)return h;if(!SPEC.on&&specCan()&&!moving)return 'O: assistir a tacada pela visão de quem joga';return h}}}catch(e){console.warn('encaixe barHint assistir',e)}
try{if(typeof barTick==='function'){const _bt=barTick;barTick=function(dt,now){_bt(dt,now);try{specTick(dt)}catch(e){console.warn('assistir',e)}}}}catch(e){console.warn('encaixe barTick assistir',e)}
/* rede de segurança: boneco novo nasce escondido até a primeira pose; se por algum motivo ele não for mostrado, mostra em 2 s */
setInterval(()=>{try{const now=performance.now();for(const id in avatars){const a=avatars[id];for(const m of [a.model,a.suit]){if(!m||!m.userData||!m.userData.born||m.userData.shown)continue;
  if(m.visible)m.userData.shown=true;else if(now-m.userData.born>2000){m.visible=true;m.userData.shown=true}}}}catch(e){}},500);
