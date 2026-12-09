/* ================= A GATA DO BAR =================
   Anda, corre, senta, se lambe, deita e dorme pelo bar. Nunca para onde atrapalha os jogos: longe da mesa de sinuca,
   da linha dos dardos e das latinhas, das mesas (cartas, truco, pebolim, faca, braço de ferro), do balcão, da jukebox
   e da porta da academia. Foge (trotando) de quem chega perto, a não ser que esteja dormindo pesado.
   Online: o host decide o que ela faz e manda para todos; cada um só desenha. E perto dela: fazer carinho. */
const GATA={obj:null,mix:null,acts:{},cur:'',x:-4.6,z:-3.9,yaw:0.6,st:'idle',t:4,tx:0,tz:0,plan:'',restT:0,loading:false,
  sendT:0,net:null,pet:0,meowT:20};
function gBad(x,z,rest){
  if(Math.abs(x)>ROOM.x-0.28||Math.abs(z)>ROOM.z-0.28)return 'sala';
  if(Math.abs(x)<OUT_L+0.8&&Math.abs(z)<OUT_W+0.8)return 'sinuca';                                  // sinuca
  if(Math.abs(x-BOARD.x)<0.95&&z<OCHE_Z+0.9)return 'dardos';                                          // linha dos dardos
  if(Math.abs(x-CANR.x)<0.85&&z>CANR.mark.z-0.7)return 'latas';                                      // tiro às latinhas
  const near=(o,r)=>Math.hypot(x-o.x,z-o.z)<r;
  if(near(CT,1.45)||near(FF,1.15)||near(AW,1.35)||near(JUKE,1.0)||near(WAITER,0.95))return 'mesas';
  if(typeof TC!=='undefined'&&near(TC,1.35))return 'truco';
  if(typeof PB!=='undefined'&&Math.abs(x-PB.x)<PB.L/2+0.75&&Math.abs(z-PB.z)<PB.W/2+0.85)return 'pebolim';
  if(Math.abs(x)<2.9&&z<-2.35)return 'balcao';                                                         // balcão
  if(x<-4.7&&z>-0.25&&z<2.15)return 'porta';                                                          // porta da academia
  if(Math.abs(x-MIRROR.x)<0.7&&Math.abs(z-MIRROR.z)<1.1)return 'espelho';                               // espelho (atrás de quem atira nas latinhas)
  for(const b of COLLIDERS){if(b.maxy<0.12)continue;if(x>b.minx-0.18&&x<b.maxx+0.18&&z>b.minz-0.18&&z<b.maxz+0.18)return 'caixa'}
  if(rest){const wall=Math.min(ROOM.x-Math.abs(x),ROOM.z-Math.abs(z));let cozy=wall<0.9;  // descansa encostada na parede ou num móvel
    if(!cozy)for(const b of COLLIDERS){if(b.maxy<0.3)continue;if(x>b.minx-0.5&&x<b.maxx+0.5&&z>b.minz-0.5&&z<b.maxz+0.5){cozy=true;break}}if(!cozy)return 'parede'}    // descansa encostada na parede
  return false}
function gPathOk(x0,z0,x1,z1){const d=Math.hypot(x1-x0,z1-z0),n=Math.max(2,Math.ceil(d/0.15));for(let i=1;i<=n;i++){const k=i/n;if(gBad(x0+(x1-x0)*k,z0+(z1-z0)*k,false))return false}return true}
function gPick(rest,maxD){for(let i=0;i<80;i++){const x=(Math.random()*2-1)*(ROOM.x-0.35),z=(Math.random()*2-1)*(ROOM.z-0.35);
  if(maxD&&Math.hypot(x-GATA.x,z-GATA.z)>maxD)continue;if(!gBad(x,z,rest)&&(gBad(GATA.x,GATA.z,false)||gPathOk(GATA.x,GATA.z,x,z)))return {x,z}}return null}
function gPlay(n,fade){const a=GATA.acts[n];if(!a||GATA.cur===n)return;const o=GATA.acts[GATA.cur];a.reset();a.enabled=true;a.setEffectiveWeight(1);a.play();
  if(o)a.crossFadeFrom(o,fade==null?0.4:fade,false);GATA.cur=n}
function gLoad(){if(GATA.loading)return;GATA.loading=true;
  new GLTFLoader().load('modelos/gata.glb',g=>{const o=g.scene;o.traverse(m=>{if(m.isMesh){m.castShadow=Q.shadow>0;m.receiveShadow=true;m.frustumCulled=false}});
    scene.add(o);GATA.obj=o;GATA.mix=new THREE.AnimationMixer(o);for(const c of (g.animations||[]))GATA.acts[c.name]=GATA.mix.clipAction(c);
    for(const k of ['espreguicar','miar']){const a=GATA.acts[k];if(a){a.setLoop(THREE.LoopOnce,1);a.clampWhenFinished=true}}
    if(gBad(GATA.x,GATA.z,false)){const p=gPick(false);if(p){GATA.x=p.x;GATA.z=p.z}}gPlay('parado',0)},undefined,e=>console.warn('gata não carregou',e))}
/* quem está perto (gente e robôs) */
function gNearest(){let best=9,dx=0,dz=0;const chk=(x,z)=>{const d=Math.hypot(x-GATA.x,z-GATA.z);if(d<best){best=d;dx=GATA.x-x;dz=GATA.z-z}};
  chk(me.x,me.z);for(const id in avatars){if(id===myId)continue;const a=avatars[id];if(a&&a.root&&a.root.visible)chk(a.x,a.z)}
  if(typeof BOTS!=='undefined')for(const id in BOTS)chk(BOTS[id].x,BOTS[id].z);if(typeof waiterAv!=='undefined'&&waiterAv)chk(waiterAv.x,waiterAv.z);
  return {d:best,dx,dz}}
function gGo(p,plan,run){GATA.st=run?'run':'walk';GATA.tx=p.x;GATA.tz=p.z;GATA.plan=plan||'';gPlay(run?'trotar':'andar',0.3)}
function gRest(kind){GATA.st='rest';GATA.plan=kind;gPlay(kind);
  GATA.restT=kind==='dormindo'?40+Math.random()*70:kind==='deitado'?14+Math.random()*20:kind==='lamber'?6+Math.random()*6:8+Math.random()*12}
/* o cérebro: só no host (ou sozinho) */
function gBrain(dt){const G=GATA;G.t-=dt;G.meowT-=dt;
  const n=gNearest(),deep=G.st==='rest'&&G.plan==='dormindo';
  if(n.d<(deep?0.38:0.62)&&G.pet<=0&&G.st!=='run'){ // alguém chegou perto: foge para longe dele
    const l=Math.hypot(n.dx,n.dz)||1;let best=null;
    for(let i=0;i<14&&!best;i++){const a=Math.atan2(n.dz/l,n.dx/l)+(Math.random()-0.5)*1.6,r=1.4+Math.random()*1.6,x=G.x+Math.cos(a)*r,z=G.z+Math.sin(a)*r;if(!gBad(x,z,false)&&gPathOk(G.x,G.z,x,z))best={x,z}}
    if(!best)best=gPick(false,3);if(best){gGo(best,'',true);return}}
  if(G.st==='walk'||G.st==='run'){const dx=G.tx-G.x,dz=G.tz-G.z,d=Math.hypot(dx,dz),sp=G.st==='run'?0.85:0.27;
    if(d<0.05){if(G.plan)gRest(G.plan);else{G.st='idle';G.t=1.5+Math.random()*3;gPlay('parado')}return}
    const nx=G.x+dx/d*Math.min(d,sp*dt),nz=G.z+dz/d*Math.min(d,sp*dt);if(gBad(nx,nz,false)&&!gBad(G.x,G.z,false)){G.st='idle';G.t=0.5;gPlay('parado');return}
    G.x=nx;G.z=nz;let dy=Math.atan2(dx,dz)-G.yaw;dy=Math.atan2(Math.sin(dy),Math.cos(dy));G.yaw+=dy*Math.min(1,dt*6);return}
  if(G.st==='once'){if(G.t<=0){if(G.plan){gRest(G.plan)}else{G.st='idle';G.t=2+Math.random()*4;gPlay('parado')}}return}
  if(G.st==='rest'){G.restT-=dt;if(G.pet>0)G.pet-=dt;
    if(G.plan==='sentado'&&G.meowT<=0&&Math.random()<0.4){G.meowT=25+Math.random()*40;G.st='once';G.t=1.6;gPlay('miar',0.25);return}
    if(G.restT<=0){if(G.plan==='dormindo'||G.plan==='deitado'){G.st='once';G.plan='';G.t=3.1;gPlay('espreguicar',0.5)}else{G.st='idle';G.t=1+Math.random()*3;gPlay('parado')}}return}
  // parada: escolhe o que fazer
  if(G.t>0)return;const r=Math.random();
  const kind=r<0.3?'dormindo':r<0.5?'deitado':r<0.72?'sentado':r<0.86?'lamber':'';
  const p=gPick(!!kind&&kind!=='sentado'&&kind!=='lamber'?true:false,kind?0:4);
  if(p){gGo(p,kind,false);if(Math.random()<0.15&&!kind)G.st='run',gPlay('trotar',0.3)}else{G.t=3}}
/* desenha (todos) e manda o estado (host) */
function gTick(dt,now){if(!inGame)return;if(!GATA.obj){if(assetsReady)gLoad();return}
  const brain=!online||isHost;
  if(brain){gBrain(dt);if(online&&now-GATA.sendT>250){GATA.sendT=now;netSend({t:'gata',x:+GATA.x.toFixed(3),z:+GATA.z.toFixed(3),y:+GATA.yaw.toFixed(2),a:GATA.cur})}}
  else if(GATA.net){const N=GATA.net,k=1-Math.exp(-dt*6);GATA.x+=(N.x-GATA.x)*k;GATA.z+=(N.z-GATA.z)*k;let dy=N.y-GATA.yaw;dy=Math.atan2(Math.sin(dy),Math.cos(dy));GATA.yaw+=dy*k;if(N.a&&N.a!==GATA.cur)gPlay(N.a)}
  const sp=GATA.cur==='andar'?1.0:GATA.cur==='trotar'?1.0:1;GATA.mix.timeScale=sp;GATA.mix.update(dt);
  GATA.obj.position.set(GATA.x,0,GATA.z);GATA.obj.rotation.y=GATA.yaw;
}
function gNear(){return !!GATA.obj&&Math.hypot(me.x-GATA.x,me.z-GATA.z)<0.85&&mode==='walk'}
function gPet(){if(!gNear())return;const m={t:'gataPet'};if(!online||isHost)gOnPet();else netSend(m);toast('Você fez carinho na gata.')}
function gOnPet(){const G=GATA;G.pet=6;if(G.st==='rest'&&G.plan==='dormindo'){G.restT=Math.min(G.restT,4);return}G.st='once';G.plan='sentado';G.t=1.6;gPlay('miar',0.25)}
/* ---------- encaixes (mesmo jeito do pebolim e do truco) ---------- */
try{if(typeof barTick==='function'){const _bt=barTick;barTick=function(dt,now){_bt(dt,now);try{gTick(dt,now)}catch(e){console.warn('gata',e)}}}}catch(e){console.warn('encaixe barTick gata',e)}
try{if(typeof barE==='function'){const _be=barE;barE=function(){const f=_be();if(f)return f;if(gNear())return gPet;return null}}}catch(e){console.warn('encaixe barE gata',e)}
try{if(typeof barHint==='function'){const _bh=barHint;barHint=function(){const h=_bh();if(h)return h;if(gNear())return 'E: fazer carinho na gata';return h}}}catch(e){console.warn('encaixe barHint gata',e)}
try{if(typeof onNet==='function'){const _on=onNet;onNet=function(m,fromConn,noRelay){if(m&&m.t==='gata'){if(!isHost)GATA.net=m;return}
  if(m&&m.t==='gataPet'){if(isHost)gOnPet();return}return _on(m,fromConn,noRelay)}}}catch(e){console.warn('encaixe onNet gata',e)}
