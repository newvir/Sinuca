/* ================= CARINHO NOS GATOS + GATOS NOVOS =================
   Carinho (E perto de um gato): o boneco se ajoelha (clipe "Kneel" do Mixamo), a mão direita vai até as costas do
   gato por IK e faz carinho indo e voltando, depois ele levanta. Gato em cima do balcão: carinho em pé.
   Todo mundo vê (mensagem 'pet').  Gatos novos: Pretinha (animada, sentada lambendo a pata), Malhada (parada,
   mexe rabo/cabeça/respira por código), Laranja (em cima do balcão) e o gato OIIA (balcão: E = gira).            */
const PET_LEN=6.8,PET_STAND=3.6;
function petClip(av,now){const P=av.pet;if(!P)return null;const t=(now-P.t0)/1000;
  if(!P.k){if(t>PET_STAND){av.pet=null;return null}return null}                      // em pé: corpo normal, só o braço
  if(t>PET_LEN||!ANIMS||!ANIMS.clips.ag_kneel){av.pet=null;return null}
  let ct;if(t<2)ct=0.4+t*1.2;else if(t<5)ct=3.0+1.4*(0.5-0.5*Math.cos(Math.PI*(t-2)/1.5));else ct=Math.min(8.2,6.0+(t-5)*1.2);
  return ['ag_kneel',ct]}
function petIK(av,mc,m,now){const P=av.pet;if(!P||!mc.slot.handN)return;const t=(now-P.t0)/1000;
  const a=P.k?2.0:0.3,b=P.k?5.0:PET_STAND-0.3,w=Math.max(0,Math.min(1,(t-a)/0.45,(b-t)/0.45));if(w<=0)return;
  m.updateMatrixWorld(true);const inv=new THREE.Matrix4().copy(m.matrixWorld).invert();
  const fx=P.x-av.root.position.x,fz=P.z-av.root.position.z,l=Math.hypot(fx,fz)||1,s=Math.sin((t-a)*Math.PI*2*0.8)*0.075;  // vai e volta ~0,8 vez por segundo
  const T=new THREE.Vector3(P.x+fx/l*s,P.y+Math.abs(s)*0.15,P.z+fz/l*s).applyMatrix4(inv);
  const hand=mc.slot.handN.getWorldPosition(new THREE.Vector3()).applyMatrix4(inv);
  armIK(mc,m,'N',hand.lerp(T,w),new THREE.Vector3(0.4,-1,-0.2))}

/* começa o carinho: quem faz (eu) manda para todo mundo */
let PETME=null;
function petStart(cx,cz,cy,kneel,catKey){const av=avatars[myId];if(!av||PETME)return;
  const dx=cx-me.x,dz=cz-me.z,d=Math.hypot(dx,dz)||1,stay=kneel?0.52:0.45;
  PETME={t0:performance.now(),px:cx-dx/d*stay,pz:cz-dz/d*stay,yaw:Math.atan2(-dx,-dz),x:cx,z:cz,y:cy,k:kneel,cat:catKey,sx:me.x,sz:me.z,
    cam:{p:camera.position.clone(),l:camera.position.clone().add(camera.getWorldDirection(new THREE.Vector3()))}};
  av.pet={t0:PETME.t0,x:cx,z:cz,y:cy,k:kneel};
  if(online)netSend({t:'pet',x:+cx.toFixed(3),z:+cz.toFixed(3),y:+cy.toFixed(3),k:kneel?1:0});
  if(catKey&&catKey!=='gata')setTimeout(()=>{try{sfx('click',2)}catch(e){}},300)}
function petMine(){return !!PETME}
/* trava o jogador, vira para o gato e mostra a cena de lado */
try{const _tp=thirdOn;thirdOn=function(){return _tp()||!!PETME}}catch(e){}
{const _uc=updateCamera;updateCamera=function(dt,...r){const out=_uc.call(this,dt,...r);if(!PETME)return out;
  const P=PETME,t=(performance.now()-P.t0)/1000,len=P.k?PET_LEN:PET_STAND;
  if(t>len+0.4||mode!=='walk'||me.ko>0){PETME=null;return out}
  const k=Math.min(1,t/0.6);me.x+=(P.px-me.x)*Math.min(1,dt*8);me.z+=(P.pz-me.z)*Math.min(1,dt*8);me.vx=me.vz=0;
  let dy=P.yaw-me.yaw;dy=Math.atan2(Math.sin(dy),Math.cos(dy));me.yaw+=dy*Math.min(1,dt*8);
  // câmera: de lado e um pouco à frente, olhando para a mão e o gato
  const fx=P.x-P.px,fz=P.z-P.pz,l=Math.hypot(fx,fz)||1,ux=fx/l,uz=fz/l;
  if(!P.cp)P.cp=petCamPick(P,ux,uz);
  const cx=P.cp.x,cz=P.cp.z,cy=P.cp.y;
  const out_=t>len-0.5?Math.min(1,(t-(len-0.5))/0.9):0,w=Math.min(k,1-out_);
  const tp=new THREE.Vector3(cx,cy,cz),tl=new THREE.Vector3((P.px+P.x)/2,P.k?0.45:P.y+0.15,(P.pz+P.z)/2);
  camera.position.lerpVectors(camera.position,tp,w);const lk=camera.position.clone().add(camera.getWorldDirection(new THREE.Vector3()));lk.lerp(tl,w);camera.lookAt(lk);
  return out}}

/* escolhe de onde a câmera olha: várias posições em volta, a primeira que enxerga o gato sem móvel no meio */
function petCamPick(P,ux,uz){const tgt=new THREE.Vector3((P.px+P.x)/2,P.k?0.45:P.y+0.15,(P.pz+P.z)/2),rc=new THREE.Raycaster(),skip=new Set();
  for(const id in avatars){const a=avatars[id];if(a&&a.root)a.root.traverse(o=>skip.add(o))}for(const c of XCATS)if(c.obj)c.obj.traverse(o=>skip.add(o));if(GATA.obj)GATA.obj.traverse(o=>skip.add(o));
  const meshes=[];scene.traverse(o=>{if(o.isMesh&&o.visible&&!skip.has(o)&&!o.isSkinnedMesh)meshes.push(o)});
  const base=Math.atan2(-ux,-uz);let best=null,bs=-1;
  for(const da of [0.55,-0.55,0.9,-0.9,0.25,-0.25,1.3,-1.3,1.7,-1.7])for(const r of [1.55,1.25,1.0]){
    const a=base+da,x=tgt.x+Math.sin(a)*r,z=tgt.z+Math.cos(a)*r,y=P.k?1.35:1.85;
    if(Math.abs(x)>ROOM.x-0.2||Math.abs(z)>ROOM.z-0.2)continue;
    const o=new THREE.Vector3(x,y,z),d=tgt.clone().sub(o),L=d.length();rc.set(o,d.normalize());rc.far=L-0.1;
    const hit=rc.intersectObjects(meshes,false).length>0;const sc=(hit?0:10)+r-Math.abs(da)*0.4;if(sc>bs){bs=sc;best={x,z,y}}if(!hit&&r>=1.25&&Math.abs(da)<1)return best}
  return best||{x:P.px-ux,z:P.pz-uz,y:1.6}}

/* ---------- gatos novos ---------- */
const XCATS=[
  {id:'pretinha',nome:'Pretinha',file:'modelos/gato_pretinha.glb',len:0.42,spot:'chao',seed:7,anim:true},
  {id:'malhada',nome:'Malhada',file:'modelos/gato_malhada.glb',len:0.46,spot:'chao',seed:23,proc:true},
  {id:'laranja',nome:'Laranja',file:'modelos/gato_laranja.glb',len:0.42,spot:'balcao',bx:-1.9},
  {id:'oiia',nome:'gato OIIA',file:'modelos/gato_oiia.glb',len:0.34,spot:'balcao',bx:1.9,oiia:true}];
function xcRand(seed){let s=seed>>>0;return()=>{s=(s*1664525+1013904223)>>>0;return s/4294967296}}
function xcSpot(c,taken){
  if(c.spot==='balcao'){let best=null;for(const b of COLLIDERS){const mx=(b.minx+b.maxx)/2,mz=(b.minz+b.maxz)/2;
      if(b.maxy>0.8&&b.maxy<1.35&&c.bx>b.minx+0.15&&c.bx<b.maxx-0.15&&mz<-2.0&&(!best||b.maxy>best.maxy))best=b}
    if(best)return {x:c.bx,z:best.maxz-0.2,y:best.maxy,top:true}}
  const R=xcRand(c.seed||1);for(let i=0;i<400;i++){const x=(R()*2-1)*(ROOM.x-0.4),z=(R()*2-1)*(ROOM.z-0.4);
    if(gBad(x,z,true))continue;if(taken.some(p=>Math.hypot(p.x-x,p.z-z)<1.6))continue;if(Math.hypot(x-GATA.x,z-GATA.z)<1.2)continue;return {x,z,y:0}}
  return null}
let XC_LOADED=false;
function xcLoad(){if(XC_LOADED)return;XC_LOADED=true;const taken=[];
  for(const c of XCATS){const sp=xcSpot(c,taken);if(!sp){console.warn('sem lugar para',c.id);continue}taken.push(sp);Object.assign(c,{x:sp.x,z:sp.z,y:sp.y,top:!!sp.top});
    gltfLoader.load(c.file,g=>{const o=g.scene;o.traverse(m=>{if(m.isMesh){m.castShadow=true;m.receiveShadow=true;m.frustumCulled=false}});
      const box=new THREE.Box3().setFromObject(o),sz=box.getSize(new THREE.Vector3()),L=Math.max(sz.x,sz.z)||1,s=c.len/L;
      const wrap=new THREE.Group(),inner=new THREE.Group();inner.add(o);wrap.add(inner);inner.scale.setScalar(s);
      inner.position.set(-(box.min.x+box.max.x)/2*s,-box.min.y*s,-(box.min.z+box.max.z)/2*s);   // centro no chão
      // vira para o meio da sala (ou para frente do balcão)
      wrap.position.set(c.x,c.y,c.z);wrap.rotation.y=c.top?0:Math.atan2(-c.x,-c.z)+Math.PI/2*0;scene.add(wrap);c.obj=wrap;c.h=sz.y*s;
      if(g.animations&&g.animations.length){c.mix=new THREE.AnimationMixer(o);c.act=c.mix.clipAction(g.animations[0]);
        if(c.oiia){c.act.setLoop(THREE.LoopOnce,1);c.act.clampWhenFinished=false}else c.act.play()}
      if(c.proc){c.bones={};o.traverse(b=>{if(b.isBone){const n=b.name.replace(/_\d+$/,'');c.bones[n]=b;b.userData.q0=b.quaternion.clone()}})}
    },undefined,e=>console.warn('gato',c.id,e))}}
const _xq=new THREE.Quaternion(),_xe=new THREE.Euler();
function xcTick(dt,now){if(!inGame)return;if(!XC_LOADED){if(assetsReady&&GATA.obj)xcLoad();return}
  for(const c of XCATS){if(!c.obj)continue;
    if(c.mix)c.mix.update(dt*(c.oiia?2.2:1));
    if(c.oiia&&c.spinT>0){c.spinT-=dt;if(c.spinT<=0&&c.act)c.act.stop()}
    if(c.proc&&c.bones){const t=now/1000,B=c.bones,rot=(b,x,y,z)=>{if(!b)return;_xq.setFromEuler(_xe.set(x,y,z));b.quaternion.copy(b.userData.q0).multiply(_xq)};
      const petting=c.petT>0;if(petting)c.petT-=dt;
      rot(B.Tail,0,Math.sin(t*1.3)*0.35,0);rot(B.Tail1,0,Math.sin(t*1.3-0.6)*0.4,0);rot(B.Tail2,0,Math.sin(t*1.3-1.2)*0.45,0);
      rot(B.Head,petting?0.25:Math.sin(t*0.37)*0.12,petting?0:Math.sin(t*0.23)*0.45,0);rot(B.Back,Math.sin(t*2.4)*0.02,0,0)}
    if(!c.proc&&!c.mix&&c.obj){const t=now/1000;c.obj.children[0].scale.y=c.obj.children[0].scale.x*(1+Math.sin(t*2.4)*0.012)}}}
function xcNear(){let best=null,bd=0.95;for(const c of XCATS){if(!c.obj)continue;const d=Math.hypot(me.x-c.x,me.z-c.z)-(c.top?0.35:0);if(d<bd){bd=d;best=c}}return mode==='walk'?best:null}
function xcUse(c){if(!c)return;
  if(c.oiia){oiiaSpin(c);if(online)netSend({t:'oiia'});return}
  petStart(c.x,c.z,c.y+c.h*(c.top?0.8:0.75),!c.top,c.id);if(c.proc)c.petT=PET_LEN;toast('Você fez carinho na '+c.nome+'.')}
function oiiaSpin(c){c=c||XCATS.find(x=>x.oiia);if(!c||!c.act)return;c.act.reset();c.act.play();c.spinT=2.6;gatoSom('oiia',c.x,c.z,14)}

/* carinho na gata principal: agora com animação (ela senta e espera) */
try{const _gp=gPet;gPet=function(){if(!gNear())return;_gp();petStart(GATA.x,GATA.z,0.2,true,'gata')}}catch(e){console.warn('gPet',e)}
try{const _go=gOnPet;gOnPet=function(){_go();GATA.pet=Math.max(GATA.pet,PET_LEN+1)}}catch(e){}

/* ---------- encaixes ---------- */
try{const _bt=barTick;barTick=function(dt,now){_bt(dt,now);try{xcTick(dt,now)}catch(e){console.warn('gatos',e)}}}catch(e){}
try{const _be=barE;barE=function(){if(PETME)return ()=>{};{const c=xcNear();if(c&&Math.hypot(me.x-c.x,me.z-c.z)<0.75)return ()=>xcUse(c)}const f=_be();if(f)return f;const c=xcNear();if(c)return ()=>xcUse(c);return null}}catch(e){}
try{const _bh=barHint;barHint=function(){if(PETME)return '';const c=xcNear();if(c&&Math.hypot(me.x-c.x,me.z-c.z)<0.75)return c.oiia?'E: girar o gato OIIA':'E: fazer carinho na '+c.nome;const h=_bh();if(h)return h;return ''}}catch(e){}
try{const _on=onNet;onNet=function(m,fromConn,noRelay){const r=_on(m,fromConn,noRelay);try{
  if(m&&m.t==='pet'&&m.from!==myId){const av=avatars[m.from];if(av)av.pet={t0:performance.now(),x:m.x,z:m.z,y:m.y,k:!!m.k}}
  if(m&&m.t==='oiia'&&m.from!==myId)oiiaSpin()}catch(e){console.warn('pet rede',e)}return r}}catch(e){}

/* ---------- sons dos gatos (mais baixo quanto mais longe de você) ---------- */
function gatoSom(tipo,x,z,vol){const d=Math.hypot(me.x-x,me.z-z),v=(vol||10)*Math.max(0,1-d/9);if(v>0.4)try{sfx(tipo,v)}catch(e){}}
try{const _gpl=gPlay;gPlay=function(n,f){const was=GATA.cur;_gpl(n,f);if(GATA.cur===n&&was!==n){
  if(n==='miar')gatoSom('miau',GATA.x,GATA.z,11);else if(n==='espreguicar')gatoSom('bocejo',GATA.x,GATA.z,8);
  else if(n==='trotar'&&Math.random()<0.2)gatoSom('bravo',GATA.x,GATA.z,8)}}}catch(e){}
let _snT=0;
function gatoSonsTick(dt,now){_snT-=dt;
  for(const id in avatars){const av=avatars[id],P=av&&av.pet;if(!P)continue;const t=(now-P.t0)/1000,on=P.k?2.0:0.4;   // ronrona quando a mão encosta
    if(!P.purr&&t>=on){P.purr=1;gatoSom('ronrom',P.x,P.z,12)}}
  if(_snT>0)return;_snT=6+Math.random()*5;
  if(GATA.obj&&GATA.st==='rest'&&GATA.plan==='dormindo'&&Math.random()<0.5)gatoSom('ronco',GATA.x,GATA.z,6);
  for(const c of XCATS){if(!c.obj||c.oiia)continue;if(Math.random()<0.12)gatoSom('miau',c.x,c.z,9)}}
try{const _bt2=barTick;barTick=function(dt,now){_bt2(dt,now);try{if(inGame)gatoSonsTick(dt,now)}catch(e){}}}catch(e){}
