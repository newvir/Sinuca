/* ================= PERSONAGENS ================= */
const SKINS={
  terno:{name:'Terno',hidden:true},
  cj:{name:'CJ',url:'modelos/cj.glb',rigged:true,norm:1.78}
};
const skinCache={},texCache={};
function loadTex(url){if(!texCache[url]){const t=new THREE.TextureLoader().load(url);t.colorSpace=THREE.SRGBColorSpace;texCache[url]=t}return texCache[url]}
function pickTex(key,sk){
  if(!sk.texFiles)return null;const k=key.toLowerCase();let slot=null;
  if(/head|face|hair|cabe/.test(k))slot='head';else if(/shoe|feet|foot|boot|sneak|tenis|sapato/.test(k))slot='shoes';
  else if(/leg|pant|jean|cal/.test(k))slot='legs';else if(/upper|torso|body|chest|shirt|jacket|vest|corpo/.test(k))slot='upper';
  if(!slot||!sk.texFiles[slot])return null;
  const f=sk.texFiles[slot];return loadTex(sk.blobs&&sk.blobs[f]?sk.blobs[f]:(sk.tex||'')+f);
}
function lowerArms(root){
  const bones=[];root.traverse(o=>{if(o.isBone)bones.push(o)});
  root.updateMatrixWorld(true);
  for(const b of bones){const n=b.name.toLowerCase();
    if(!/(upper ?arm|upperarm|(left|right)arm$|_arm_?[lr]$|^arm_?[lr]$)/.test(n)||/fore/.test(n))continue;
    const child=b.children.find(c=>c.isBone);if(!child||!b.parent)continue;
    const p=b.getWorldPosition(new THREE.Vector3()),q=child.getWorldPosition(new THREE.Vector3()),dir=q.sub(p).normalize();
    if(dir.y<-0.6)continue;
    const target=new THREE.Vector3(dir.x*0.25,-1,dir.z*0.25).normalize();
    const rot=new THREE.Quaternion().setFromUnitVectors(dir,target);
    const wq=b.getWorldQuaternion(new THREE.Quaternion()),pq=b.parent.getWorldQuaternion(new THREE.Quaternion());
    b.quaternion.copy(pq.invert().multiply(rot.multiply(wq)));b.updateMatrixWorld(true);
  }
}
/* pinta só a camisa (pixels claros e sem cor) com a cor do jogador; pele e resto da textura ficam iguais */
const shirtCache={};
function shirtTex(map,color){const img=map&&map.image;if(!img||!img.width)return null;const key=(map.uuid||'')+'_'+color;if(shirtCache[key])return shirtCache[key];
  try{const cv=document.createElement('canvas');cv.width=img.width;cv.height=img.height;const x=cv.getContext('2d');x.drawImage(img,0,0);
    const d=x.getImageData(0,0,cv.width,cv.height),a=d.data,c=new THREE.Color(color),cr=c.r*255,cg=c.g*255,cb=c.b*255;
    for(let i=0;i<a.length;i+=4){const r=a[i],g=a[i+1],b=a[i+2],mx=Math.max(r,g,b),mn=Math.min(r,g,b);
      if(mx>120&&mx-mn<28){const k=mx/255;a[i]=cr*k*0.95+20*k;a[i+1]=cg*k*0.95+20*k;a[i+2]=cb*k*0.95+20*k}}
    x.putImageData(d,0,0);const t=new THREE.CanvasTexture(cv);t.colorSpace=map.colorSpace;t.flipY=map.flipY;t.wrapS=map.wrapS;t.wrapT=map.wrapT;t.anisotropy=map.anisotropy;t.userData.orig=map;
    return shirtCache[key]=t}catch(e){return null}}
function prepareModel(root,sk){
  root.traverse(o=>{if(!o.isMesh)return;o.castShadow=true;o.frustumCulled=false;
    const mats=Array.isArray(o.material)?o.material:[o.material];
    const nm=mats.map(m=>{const key=((m&&m.name)||'')+' '+(o.name||'');let map=(m&&m.map)||null;const t=pickTex(key,sk);if(t)map=t;
      return new THREE.MeshStandardMaterial({name:(m&&m.name)||'',map,color:map?0xffffff:((m&&m.color)?m.color.clone():new THREE.Color(0x888888)),roughness:0.85,metalness:0})});
    o.material=Array.isArray(o.material)?nm:nm[0]});
  const bx=new THREE.Box3().setFromObject(root),size=bx.getSize(new THREE.Vector3());
  if(size.y<Math.max(size.x,size.z)*0.9){root.rotation.x=-Math.PI/2;root.updateMatrixWorld(true);bx.setFromObject(root);bx.getSize(size)}
  if(size.y>0){root.scale.multiplyScalar(1.8/size.y)}
  root.updateMatrixWorld(true);bx.setFromObject(root);const c=bx.getCenter(new THREE.Vector3());
  root.position.x-=c.x;root.position.z-=c.z;root.position.y-=bx.min.y;
  try{lowerArms(root)}catch(e){console.warn('braços',e)}
}
function loadSkin(id){
  const sk=SKINS[id];if(!sk||!sk.url)return Promise.resolve(null);
  if(skinCache[id])return skinCache[id];
  skinCache[id]=new Promise(res=>{
    const ext=(sk.ext||sk.url.split('.').pop()).toLowerCase();
    const manager=sk.manager||new THREE.LoadingManager();
    const loader=ext==='fbx'?new FBXLoader(manager):new GLTFLoader(manager);
    if(sk.tex&&loader.setResourcePath)loader.setResourcePath(sk.tex);
    loader.load(sk.url,obj=>{const root=obj.scene||obj;try{if(sk.rigged)root.traverse(o=>{if(o.isMesh){o.castShadow=Q.shadow>0;o.frustumCulled=false}});else prepareModel(root,sk)}catch(e){console.warn(e)}res(root)},undefined,err=>{console.warn('Personagem não carregou:',id,err);res(null)});
  });
  return skinCache[id];
}
function makeSuit(color){
  const g=new THREE.Group(),suit=mat(0x1b1b21,0.75),shirt=mat(0xe8e4dc,0.8),skin=mat(0xd8a27e,0.6),black=mat(0x080808,0.3),tie=mat(new THREE.Color(color),0.5);
  const legs=[];for(const sx of [-1,1]){const L=new THREE.Group();L.position.set(sx*0.1,0.84,0);box(0.15,0.8,0.17,suit,0,-0.4,0,L);box(0.16,0.07,0.27,black,0,-0.81,0.04,L);g.add(L);legs.push(L)}
  const torso=new THREE.Group();torso.position.y=0.84;g.add(torso);
  box(0.46,0.6,0.27,suit,0,0.31,0,torso);box(0.14,0.36,0.01,shirt,0,0.41,0.136,torso);box(0.05,0.3,0.012,tie,0,0.36,0.143,torso);
  const arms=[];let finger=null,thumb=null,gun=null,mugM=null;
  for(const sx of [-1,1]){const a=new THREE.Group();a.position.set(sx*0.29,0.58,0);box(0.12,0.62,0.14,suit,0,-0.31,0,a);
    const h=new THREE.Mesh(new THREE.SphereGeometry(0.055,10,8),skin);h.position.y=-0.65;h.castShadow=true;a.add(h);torso.add(a);arms.push(a);
    if(sx===1){finger=box(0.025,0.09,0.025,skin,0,-0.71,0.02,a,false);finger.visible=false;
      thumb=box(0.025,0.08,0.025,skin,0,-0.64,0.07,a,false);thumb.rotation.x=1.57;thumb.visible=false;
      gun=new THREE.Group();box(0.03,0.05,0.16,mat(0x222222,0.3,{metalness:0.6}),0,0,0.06,gun,false);cyl(0.025,0.025,0.04,mat(0x333333,0.3,{metalness:0.6}),0,0.01,0.01,gun);
      box(0.03,0.09,0.035,mat(0x5a3418,0.6),0,-0.05,-0.03,gun,false);gun.position.set(0,-0.7,0.03);gun.rotation.x=-Math.PI/2;gun.visible=false;a.add(gun);
      mugM=cyl(0.04,0.035,0.1,mat(0xb8862b,0.2,{transparent:true,opacity:0.85}),0,-0.72,0.05,a);mugM.visible=false}}
  const head=new THREE.Group();head.position.y=0.66;torso.add(head);
  cyl(0.06,0.06,0.1,skin,0,0,0,head);
  const hm=new THREE.Mesh(new THREE.SphereGeometry(0.13,20,16),skin);hm.scale.y=1.12;hm.position.y=0.15;hm.castShadow=true;head.add(hm);
  box(0.03,0.05,0.05,skin,0,0.14,0.135,head);box(0.24,0.05,0.03,black,0,0.18,0.12,head);box(0.12,0.022,0.02,mat(0x2a1a10,0.9),0,0.095,0.128,head);
  cyl(0.115,0.125,0.13,black,0,0.31,0,head);cyl(0.22,0.22,0.015,black,0,0.25,0,head);cyl(0.127,0.127,0.03,tie,0,0.265,0,head);
  g.userData.rig={legs,arms,torso,head,finger,thumb,gun,mug:mugM};g.userData.arms=arms;return g;
}
/* ===== animações capturadas (Mixamo) adaptadas ao esqueleto de cada personagem ===== */
let ANIMS=null,ANIMS_FAIL=false;
fetch('modelos/anims.json').then(r=>r.json()).then(j=>{const A={fps:j.fps,clips:{},bind:j.bind,hipY:j.hipY,footY:j.footY};
  for(const k in j.clips){const c=j.clips[k],b=atob(c.d),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);
    const a=new Int16Array(u.buffer);let f=null; // descompacta só quando a animação for usada
    A.clips[k]={n:c.n,w:c.w,loop:!!c.loop,get f(){if(!f){f=new Float32Array(a.length);for(let i=0;i<a.length;i++)f[i]=a[i]/32767*((i%c.w)<3?2:1)}return f},a:c.a||0,b:c.b||c.n,dur:Math.max(1,c.n-1)/j.fps}}
  const w=A.clips.walk;if(w)w.speed=Math.abs(w.f[(w.b-1)*w.w+2]-w.f[w.a*w.w+2])/((w.b-1-w.a)/A.fps);
  const r=A.clips.run;if(r)r.speed=Math.abs(r.f[(r.n-1)*r.w+2]-r.f[2])/((r.n-1)/A.fps);
  ANIMS=A}).catch(e=>{ANIMS_FAIL=true;console.warn('animações não carregaram',e)});
const MC_TOR=['hips','spine','chest','neck','head'],MC_LIMB=['upperarm','forearm','hand','thigh','shin','foot'];
// Reconhece tanto nomes Mixamo quanto o rig GTA SA do CJ (FBX/GLB).
// No CJ: +X = lado esquerdo (P); -X = lado direito (N).
const MC_RX={
  hips:/^(?:root[ _-]?)?hips(?:[ _-]?\d+)?$/i,
  spine:/^spine[ _-]?lower(?:[ _-]?\d+)?$/i,
  chest:/^spine[ _-]?upper(?:[ _-]?\d+)?$/i,
  neck:/^(?:head[ _-]?)?neck[ _-]?lower(?:[ _-]?\d+)?$/i,
  head:/^(?:head[ _-]?)?neck[ _-]?upper(?:[ _-]?\d+)?$/i,
  upperarm:/^upperarm|shoulder[ _-]?2/i,
  forearm:/^forearm|elbow/i,
  hand:/^hand[lr]?$|wrist/i,
  thigh:/thigh/i,
  shin:/^shin|knee/i,
  foot:/^foot[lr]?$|ankle/i
};
const UPPER=new Set(['spine','chest','neck','head','upperarmP','forearmP','handP','upperarmN','forearmN','handN']);
function relQ(m,o,cache,d=0){if(!o||o===m||d>80)return new THREE.Quaternion();let q=cache.get(o);if(q)return q;q=relQ(m,o.parent,cache,d+1).clone().multiply(o.quaternion);cache.set(o,q);return q}
function mcMap(m){try{return mcMap0(m)}catch(e){console.warn('esqueleto',e);return null}}
function mcMap0(m){ // acha os ossos do personagem e guarda a pose de repouso
  m.updateMatrixWorld(true);const inv=new THREE.Matrix4().copy(m.matrixWorld).invert(),bones=[];m.traverse(o=>{if(o.isBone)bones.push(o)});
  const lp=o=>o.getWorldPosition(new THREE.Vector3()).applyMatrix4(inv);
  const slot={};for(const k of MC_TOR){const b=bones.find(b=>MC_RX[k].test(b.name));if(b)slot[k]=b}
  for(const k of MC_LIMB){const c=bones.filter(b=>MC_RX[k].test(b.name)&&!(k==='hand'&&/finger/i.test(b.name)));for(const b of c)slot[k+(lp(b).x>=0?'P':'N')]=b}
  const required=['hips','spine','chest','neck','head','upperarmP','upperarmN','forearmP','forearmN','handP','handN','thighP','thighN','shinP','shinN','footP','footN'];
  const missing=required.filter(k=>!slot[k]);
  if(missing.length){console.warn('Rig do CJ incompleto; slots ausentes:',missing,'ossos encontrados:',bones.map(b=>b.name));return null;}
  for(const b of bones)if(/shoulder[ _-]?1|clavicle/i.test(b.name)&&!/finger/i.test(b.name))slot['clav'+(lp(b).x>=0?'P':'N')]=b; // clavícula: divide a rotação do braço
  const cache=new Map(),bindW={},rest={};for(const k in slot)bindW[k]=relQ(m,slot[k],cache).clone();
  const kid=(k,next)=>{const b=slot[k];if(next&&slot[next])return lp(slot[next]);const c=b.children.find(o=>o.isBone);return c?lp(c):null};
  let fwd=new THREE.Vector3(0,0,1);
  if(slot.footP){const t=kid('footP',null);if(t){const d=t.sub(lp(slot.footP));d.y=0;if(d.length()>1e-4)fwd=d.normalize()}}
  const Rf=new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,0,1),fwd);
  for(const sd of ['P','N'])MC_LIMB.forEach((k,i)=>{const s=k+sd;if(!slot[s])return;const next=i===0?'forearm'+sd:i===1?'hand'+sd:i===3?'shin'+sd:i===4?'foot'+sd:null;
    const t=kid(s,next);if(t&&t.distanceTo(lp(slot[s]))>1e-4)rest[s]=t.sub(lp(slot[s])).normalize();
    else if(k==='hand'&&rest['forearm'+sd])rest[s]=rest['forearm'+sd].clone();
    else if(ANIMS&&k!=='foot'){const o=((sd==='P'?0:6)+i)*3;rest[s]=new THREE.Vector3(ANIMS.bind[o],ANIMS.bind[o+1],ANIMS.bind[o+2]).applyQuaternion(Rf)}});
  const O={};for(const sd of ['P','N'])MC_LIMB.forEach((k,i)=>{const s=k+sd;if(!slot[s]||!rest[s]||!ANIMS)return;const o=((sd==='P'?0:6)+i)*3;
    const sb=new THREE.Vector3(ANIMS.bind[o],ANIMS.bind[o+1],ANIMS.bind[o+2]).normalize().applyQuaternion(Rf);O[s]=new THREE.Quaternion().setFromUnitVectors(rest[s],sb)});
  const len={};for(const sd of ['P','N']){if(slot['upperarm'+sd]&&slot['forearm'+sd])len['upperarm'+sd]=lp(slot['upperarm'+sd]).distanceTo(lp(slot['forearm'+sd]));if(slot['forearm'+sd]&&slot['hand'+sd])len['forearm'+sd]=lp(slot['forearm'+sd]).distanceTo(lp(slot['hand'+sd]))}
  let footY=Infinity;for(const s of ['footP','footN'])if(slot[s])footY=Math.min(footY,lp(slot[s]).y);
  const hipW=lp(slot.hips),hipH=(hipW.y-footY)/((ANIMS?ANIMS.hipY-ANIMS.footY:0.9));
  slot.hips.parent.updateMatrixWorld(true);const pm=new THREE.Matrix4().multiplyMatrices(inv,slot.hips.parent.matrixWorld);const pinv=new THREE.Matrix3().setFromMatrix4(pm).invert();
  return {slot,bindW,rest,O,len,Rf,RfI:Rf.clone().invert(),hipH,pinv,hipBind:slot.hips.position.clone(),cur:{},hip:new THREE.Vector3(),pose:{}};
}
const _mq=new THREE.Quaternion(),_mq2=new THREE.Quaternion(),_mv=new THREE.Vector3(),_mv2=new THREE.Vector3();
function mcSample(mc,clipKey,t,out,only){if(!(t>0))t=0; // escreve em out[slot] o quaternion (no espaço do modelo) do clip no tempo t
  const c=ANIMS&&ANIMS.clips[clipKey];if(!c)return false;
  let fr=t*ANIMS.fps;const a=c.a,b=c.b;
  if(c.loop||clipKey==='walk'){const L=b-a;fr=a+(((fr%L)+L)%L)}else fr=Math.min(fr,c.n-1);
  const i0=Math.floor(fr),i1=Math.min(i0+1,(c.loop||clipKey==='walk')?b-1:c.n-1),u=fr-i0,W=c.w,F=c.f,r0=i0*W,r1=(i1<i0?a:i1)*W;
  const g=j=>F[r0+j]+(F[r1+j]-F[r0+j])*u;
  if(!only||only.has('hips'))out.hipD=_mv.set(g(0),g(1),g(2)).clone();
  MC_TOR.forEach((k,i)=>{if(!mc.slot[k]||(only&&!only.has(k)))return;const o=3+i*4;_mq.set(g(o),g(o+1),g(o+2),g(o+3)).normalize();
    out[k]=mc.Rf.clone().multiply(_mq).multiply(mc.RfI).multiply(mc.bindW[k])});
  for(const sd of ['P','N'])MC_LIMB.forEach((k,i)=>{const s=k+sd;if(!mc.slot[s]||!mc.O[s]||(only&&!only.has(s)))return;const o=23+((sd==='P'?0:6)+i)*4;
    _mq.set(g(o),g(o+1),g(o+2),g(o+3)).normalize();out[s]=mc.Rf.clone().multiply(_mq).multiply(mc.RfI).multiply(mc.O[s]).multiply(mc.bindW[s])});
  return true}
const EMOTE_CLIP={aplaudir:['aplaudir',3],mao:['mao',2.4],joinha:['joinha',2.6],beber:['beber',3],dedo:['dedo',0],rir:['rir',5],dancar:['dancar',8],dancar2:['dancar2',0],
  vitoria:['vitoria',0],provocar:['provocar',0],conversar:['conversar',10],pose:['pose',3],pose2:['pose2',3]};
function emoteDur(kind){const e=EMOTE_CLIP[kind];if(!e)return 2.4;const c=ANIMS&&ANIMS.clips[e[0]];if(e[1])return e[1];return c?c.dur:2.4}
function animMocap(av,dt,now){
  const m=av.suit,mc=m.userData.mc,rig=m.userData.rig,p=S&&S.players[av.id];
  resolveOneShot(av,now);if(av.cueInspectEnd&&now>=av.cueInspectEnd){if(av.cueInspectItem&&av.cueInspectItem.parent)av.cueInspectItem.parent.remove(av.cueInspectItem);av.cueInspectItem=null;av.cueInspectEnd=0}
  if(av.emoteT>0)av.emoteT-=dt;if(av.animT>0)av.animT-=dt;if(av.oneT>0)av.oneT-=dt;
  const em=av.emoteT>0?av.emote:null,spd=av.spd||0,dead=p&&!p.alive,ko=av.ko>0||(av.id===myId&&me.ko>0);
  av.mcT=(av.mcT||0)+dt;
  // base: parado / andando / correndo
  const tgt={};let base='idle',rate=1;
  if(spd>2.7&&!ko){base='run';const c=ANIMS.clips.run;rate=Math.min(1.6,spd/((c.speed||3)*mc.hipH))}
  else if(spd>0.35&&!ko){base='walk';const c=ANIMS.clips.walk;rate=Math.min(2.2,Math.max(0.6,spd/((c.speed||1.2)*mc.hipH)))}
  if(base!==av.mcBase){av.mcBase=base;av.locoT=0}av.locoT=(av.locoT||0)+dt*rate;
  if(av.bx&&!dead&&bxAnim(av,mc,tgt,dt)){}
  else if(ko||dead){if(!av.koStart)av.koStart=now;mcSample(mc,'morrer',(now-av.koStart)/1000,tgt)}
  else{av.koStart=0;mcSample(mc,base,av.locoT,tgt);
    let over=null,ot=0;
    if(em==='joinha'){} // joinha: corpo no idle, braço montado por IK (o clipe inclinava o corpo todo)
    else if(em&&EMOTE_CLIP[em]){over=EMOTE_CLIP[em][0];ot=emoteDur(em)-av.emoteT}
    else if(av.oneT>0){over=av.oneClip;ot=av.oneLen-av.oneT}
    else if(av.gun==='aim'&&av.mode!=='stance'){over='mirar';av.gunT=(av.gunT||0)+dt;ot=Math.min(av.gunT,1.2)}
    if(av.gun!=='aim')av.gunT=0;
    const seated=av.id===myId?((typeof ffOn!=='undefined'&&ffOn)||(typeof dmOn!=='undefined'&&dmOn)):(av.cards==='ff'||av.cards==='dm'||av.cards==='truco');
    if(seated){mcSample(mc,'conversar',av.mcT,tgt);over=null} // sentado na cadeira da faca nos dedos
    {const pc=petClip(av,now);if(pc){mcSample(mc,pc[0],pc[1],tgt);over=null}}
    if(over){if(base==='idle'&&!av.gun&&over!=='conversar')mcSample(mc,over,ot,tgt);else mcSample(mc,over,ot,tgt,UPPER)}}
  // poses feitas à mão (taco, dardos, arma na cabeça)
  const dirOver=(s,x,y,z)=>{if(mc.slot[s]&&mc.rest[s])tgt[s]=new THREE.Quaternion().setFromUnitVectors(mc.rest[s],_mv2.set(x,y,z).normalize().applyQuaternion(mc.Rf)).multiply(mc.bindW[s])};
  if(!ko&&!dead){
    if(av.mode==='stance'){const ax=new THREE.Vector3(1,0,0).applyQuaternion(mc.Rf);if(tgt.spine)tgt.spine=new THREE.Quaternion().setFromAxisAngle(ax,0.6).multiply(tgt.spine);if(tgt.chest)tgt.chest=new THREE.Quaternion().setFromAxisAngle(ax,0.95).multiply(tgt.chest);if(tgt.neck)tgt.neck=new THREE.Quaternion().setFromAxisAngle(ax,0.75).multiply(tgt.neck);if(tgt.head)tgt.head=new THREE.Quaternion().setFromAxisAngle(ax,0.55).multiply(tgt.head)}
    if(av.mode==='stance'){dirOver('thighP',0.05,-1,0.38);dirOver('shinP',0,-1,-0.05);dirOver('thighN',-0.08,-1,-0.12);dirOver('shinN',0,-1,0.05)} // perna da frente adiantada e dobrada
    if(av.darts&&!em&&!(av.oneT>0)){dirOver('upperarmN',-0.2,-0.6,0.5);dirOver('forearmN',0,0.8,0.6)}
    if(av.arm){const ax=new THREE.Vector3(1,0,0).applyQuaternion(mc.Rf);if(tgt.spine)tgt.spine=new THREE.Quaternion().setFromAxisAngle(ax,0.5).multiply(tgt.spine);if(tgt.chest)tgt.chest=new THREE.Quaternion().setFromAxisAngle(ax,0.42).multiply(tgt.chest);dirOver('upperarmP',0.3,-0.6,0.8);dirOver('forearmP',-0.6,-0.1,0.5)}
    if(av.gun==='hold'&&!em&&!(av.oneT>0)){dirOver('upperarmN',-0.12,-1,0.15);dirOver('forearmN',0,-0.5,0.85)}
    } // joinha: o braço vem do clipe do Mixamo (Standing Thumbs Up); aqui só fecham os dedos (fingerPose) e o polegar fica esticado
  if(av.gun&&rig.gun&&!rig.gun.userData.rev)gunSwap(rig.gun);rig.gun.visible=!!av.gun;rig.finger.visible=em==='dedo';rig.thumb.visible=!m.userData.mc&&em==='joinha';rig.mug.visible=em==='beber';
  // suaviza e aplica na hierarquia
  const k=1-Math.exp(-dt*(av.mcFast?30:14));av.mcFast=false;const cache=new Map();
  /* 30% do giro do braço vai para a clavícula: o ombro deforma por igual em vez de rasgar quando o braço vai pra frente/cima */
  for(const sd of ['P','N']){const c='clav'+sd,u='upperarm'+sd;if(!mc.slot[c]||!mc.bindW[c]||!mc.bindW[u])continue;const tu=tgt[u]||mc.bindW[u];
    const dq=tu.clone().multiply(mc.bindW[u].clone().invert());tgt[c]=new THREE.Quaternion().slerp(dq,CLAV_SHARE).multiply(mc.bindW[c])}
  for(const s of ['hips',...MC_TOR.slice(1),'clavP','upperarmP','forearmP','handP','clavN','upperarmN','forearmN','handN','thighP','shinP','footP','thighN','shinN','footN']){
    const b=mc.slot[s];if(!b||(!MC_TOR.includes(s)&&!s.startsWith('clav')&&!mc.rest[s]))continue;const t=tgt[s]||mc.bindW[s];let c=mc.cur[s];if(!c)c=mc.cur[s]=t.clone();else c.slerp(t,k);
    const pw=relQ(m,b.parent,cache);b.quaternion.copy(pw.clone().invert().multiply(c));cache.set(b,c.clone())}
  const hd=tgt.hipD?tgt.hipD.clone():new THREE.Vector3();
  const sitting=av.id===myId?((typeof ffOn!=='undefined'&&ffOn)||(typeof dmOn!=='undefined'&&dmOn)):(av.cards==='ff'||av.cards==='dm'||av.cards==='truco');
  if(!ko&&!dead&&!(em&&(em==='dancar'||em==='dancar2')&&av.mcBase==='idle'))hd.x=hd.z=0;
  if(!sitting&&!ko&&!dead&&!(av.bx&&(av.bx.down||av.bx.act==='bx_up'))&&hd.y<-0.12&&!(em==='dancar'||em==='dancar2')&&!(av.pet&&av.pet.k))hd.y=-0.12; // ajoelhado (carinho no gato) pode descer
  hd.applyQuaternion(mc.Rf).multiplyScalar(mc.hipH);mc.hip.lerp(hd,k);
  mc.slot.hips.position.copy(mc.hipBind).add(_mv.copy(mc.hip).applyMatrix3(mc.pinv));
  if(ko||dead)try{ /* caído: se a cabeça, o peito ou o quadril afundam no chão, sobe o corpo até ficarem por cima */
    m.updateMatrixWorld(true);const fy=av.root.getWorldPosition(new THREE.Vector3()).y;let lo=Infinity;
    for(const s of ['head','chest','spine','hips']){const b=mc.slot[s];if(b)lo=Math.min(lo,b.getWorldPosition(_kv).y)}
    const lift=fy+0.08-lo;if(lift>0&&lift<1.2){const inv=new THREE.Matrix4().copy(m.matrixWorld).invert(),a=new THREE.Vector3(0,fy,0).applyMatrix4(inv),b2=new THREE.Vector3(0,fy+lift,0).applyMatrix4(inv);
      mc.slot.hips.position.add(b2.sub(a).applyMatrix3(mc.pinv))}}catch(e){}
  if(av.cueInspectEnd>now&&!ko&&!dead)try{cueInspectIK(av,mc,m,now)}catch(e){console.warn('inspeção do taco',e)}
  else if(av.mode==='stance'&&!ko&&!dead)try{stanceIK(av,mc,m)}catch(e){}
  else if(av.gun==='aim'&&!ko&&!dead&&!(av.oneT>0)&&!(av.emoteT>0))try{gunIK(av,mc,m)}catch(e){}
  else if(av.gun==='self'&&!ko&&!dead)try{selfIK(av,mc,m)}catch(e){}
  else if(av.gun==='hold'&&!ko&&!dead)try{m.updateMatrixWorld(true);const rg=m.userData.rig,hb=mc.slot.handN;if(rg&&hb){const p=hb.getWorldPosition(new THREE.Vector3()),fw=new THREE.Vector3(Math.sin(av.root.rotation.y),0,Math.cos(av.root.rotation.y));gunAim(av,mc,m,p.clone().addScaledVector(fw,1).add(new THREE.Vector3(0,-0.55,0)))}}catch(e){}
  else if(av.arm&&!ko&&!dead)try{armWrestIK(av,mc,m)}catch(e){}
  if(em==='joinha'&&!ko&&!dead&&!av.gun)try{joinhaIK(av,mc,m)}catch(e){}
  if(av.pet&&!ko&&!dead)try{petIK(av,mc,m,now)}catch(e){}
  try{fingerPose(m,!ko&&!dead&&em==='joinha')}catch(e){}
  m.userData.posed=true;
}
const _kv=new THREE.Vector3();let CLAV_SHARE=0.3;
/* joinha: cotovelo dobrado ~90° perto do corpo, antebraço pra cima, mão na altura do ombro, palma pro peito */
function joinhaIK(av,mc,m){const U=mc.slot.upperarmN,Hd=mc.slot.handN;if(!U||!Hd)return;m.updateMatrixWorld(true);const inv=new THREE.Matrix4().copy(m.matrixWorld).invert(),sc=mc.hipH||1;
  const S=U.getWorldPosition(new THREE.Vector3()).applyMatrix4(inv),side=Math.sign(S.clone().applyQuaternion(mc.Rf.clone().invert()).x)||-1;
  const el=emoteDur('joinha')-(av.emoteT||0),w=Math.min(1,el/0.3,(av.emoteT||0)/0.3); // sobe em 0,3 s, segura, desce em 0,3 s
  if(w<=0)return;
  const hand=mc.slot.handN.getWorldPosition(new THREE.Vector3()).applyMatrix4(inv);
  const T=S.clone().add(new THREE.Vector3(-side*0.10*sc,0.05*sc,0.22*sc).applyQuaternion(mc.Rf)); // 5 cm acima do ombro, 22 à frente, 10 pra dentro
  armIK(mc,m,'N',hand.lerp(T,w),new THREE.Vector3(side*0.3,-1,0));if(w<1)return;
  const q=new THREE.Quaternion().setFromAxisAngle(_mv2.set(0,1,0).applyQuaternion(mc.Rf),0);
  m.updateMatrixWorld(true);const hb=mc.slot.handN,fa=mc.slot.forearmN;if(!hb||!fa)return;
  /* gira a mão em volta do antebraço até o polegar apontar pra cima */
  const rel=new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,1,0),window.__hroll!=null?window.__hroll:HAND_ROLL);hb.quaternion.multiply(rel);
  /* dobra o pulso: dedos (fechados) apontando pra frente, polegar pra cima */
  hb.updateMatrixWorld(true);const mq=m.getWorldQuaternion(new THREE.Quaternion()),ax=new THREE.Vector3(1,0,0).applyQuaternion(mc.Rf).applyQuaternion(mq);
  const qw=hb.getWorldQuaternion(new THREE.Quaternion()),qn=new THREE.Quaternion().setFromAxisAngle(ax,window.__hbend!=null?window.__hbend:HAND_BEND).multiply(qw);
  hb.quaternion.copy(hb.parent.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(qn));
  /* polegar (finger 1) esticado e apontando pra cima */
  let th=m.userData.thumb;if(!th){th=m.userData.thumb=[];m.traverse(b=>{if(b.isBone&&/right[ _]finger[ _]1[abc]/i.test(b.name))th.push({b,q0:b.quaternion.clone()})});th.sort((a,b)=>a.b.name<b.b.name?-1:1)}
  if(th.length>=2){for(const t of th)t.b.quaternion.copy(t.q0);const a=th[0].b,c=th[1].b;m.updateMatrixWorld(true);
    const pa=a.getWorldPosition(new THREE.Vector3()),pc=c.getWorldPosition(new THREE.Vector3()),d=pc.sub(pa).normalize(),up=new THREE.Vector3(0,1,0).applyQuaternion(mq);
    const qa=a.getWorldQuaternion(new THREE.Quaternion()),q2=new THREE.Quaternion().slerp(new THREE.Quaternion().setFromUnitVectors(d,up),window.__thw!=null?window.__thw:THUMB_W).multiply(qa);a.quaternion.copy(a.parent.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(q2))}}
/* dedos do CJ: "finger 2" (a/b/c) são os quatro dedos juntos, "finger 1" é o polegar. Joinha = dedos fechados e polegar esticado */
let FINGER_AX=new THREE.Vector3(1,0,0),FINGER_ANG=0.55,HAND_ROLL=1.57,HAND_BEND=1.2,THUMB_W=0.5; // gira a mão de lado: polegar pra cima
function fingerPose(m,thumbsUp){let F=m.userData.fingers;
  if(!F){F=m.userData.fingers=[];m.traverse(b=>{if(b.isBone&&/right[ _]finger[ _]2[abc]/i.test(b.name))F.push({b,q0:b.quaternion.clone()})})}
  if(!F.length)return;const on=thumbsUp?1:0;if(F.on===on)return;F.on=on;
  for(const f of F){f.b.quaternion.copy(f.q0);if(on)f.b.quaternion.multiply(new THREE.Quaternion().setFromAxisAngle(FINGER_AX,FINGER_ANG*(/2a/i.test(f.b.name)?0.9:1)))}}
function armIK(mc,m,sd,Tl,poleM){ // IK de 2 ossos no espaço do modelo
  const U=mc.slot['upperarm'+sd],F=mc.slot['forearm'+sd],Hd=mc.slot['hand'+sd];if(!U||!F||!Hd||!mc.rest['upperarm'+sd]||!mc.rest['forearm'+sd])return;
  const inv=new THREE.Matrix4().copy(m.matrixWorld).invert(),Sp=U.getWorldPosition(new THREE.Vector3()).applyMatrix4(inv);
  const L1=mc.len['upperarm'+sd],L2=mc.len['forearm'+sd];const v=Tl.clone().sub(Sp);let d=v.length();if(d<1e-4)return;v.divideScalar(d);d=Math.min(d,(L1+L2)*0.9); /* não estica até o fim: a malha do ombro rasgava */
  const a=(L1*L1-L2*L2+d*d)/(2*d),h=Math.sqrt(Math.max(0,L1*L1-a*a));
  const pole=poleM.clone().applyQuaternion(mc.Rf);const perp=pole.sub(v.clone().multiplyScalar(pole.dot(v)));if(perp.lengthSq()<1e-6)perp.set(0,-1,0);perp.normalize();
  let E=Sp.clone().addScaledVector(v,a).addScaledVector(perp,h);const Hp=Sp.clone().addScaledVector(v,d);
  let dU=E.clone().sub(Sp).normalize();
  { /* o braço não sobe mais que ~40° acima da horizontal: acima disso a malha do ombro abre (o cotovelo dobra mais no lugar) */
    const up=new THREE.Vector3(0,1,0).applyQuaternion(mc.Rf),el=dU.dot(up),MAX=0.64;
    if(el>MAX){const hz=dU.clone().addScaledVector(up,-el);if(hz.lengthSq()<1e-6)hz.copy(perp);hz.normalize();dU=hz.multiplyScalar(Math.sqrt(1-MAX*MAX)).addScaledVector(up,MAX).normalize();E=Sp.clone().addScaledVector(dU,L1)}}
  const dF=Hp.clone().sub(E).normalize();
  const QU=new THREE.Quaternion().setFromUnitVectors(mc.rest['upperarm'+sd],dU).multiply(mc.bindW['upperarm'+sd]);
  const QF=new THREE.Quaternion().setFromUnitVectors(mc.rest['forearm'+sd],dF).multiply(mc.bindW['forearm'+sd]);
  const QH=mc.rest['hand'+sd]?new THREE.Quaternion().setFromUnitVectors(mc.rest['hand'+sd],dF).multiply(mc.bindW['hand'+sd]):QF;
  U.quaternion.copy(relQ(m,U.parent,new Map()).clone().invert().multiply(QU));
  F.quaternion.copy(relQ(m,F.parent,new Map([[U,QU]])).clone().invert().multiply(QF));
  Hd.quaternion.copy(relQ(m,Hd.parent,new Map([[U,QU],[F,QF]])).clone().invert().multiply(QH));
  mc.cur['upperarm'+sd]=QU.clone();mc.cur['forearm'+sd]=QF.clone();mc.cur['hand'+sd]=QH.clone()}
/* Inspeção do taco (estilo inspect de FPS): IK de duas mãos para os espectadores
   e viewmodel separado para a primeira pessoa. A aparência vem do taco cosmético equipado. */
let cueInspectVM=null;
const _ciY=new THREE.Vector3(0,1,0),_ciZ=new THREE.Vector3(0,0,-1);
function beginCueInspect(id,duration){
  if(!S||!S.players[id]||!S.players[id].alive)return false;
  let av=avatars[id];if(!av)av=ensureAvatar(id);if(!av)return false;
  const d=Number.isFinite(+duration)?Math.max(1.6,Math.min(4.5,+duration)):2.8;
  const now=performance.now();av.cueInspectStart=now;av.cueInspectDur=d;av.cueInspectEnd=now+d*1000;
  av.emote=null;av.emoteT=0;av.onePending=false;av.oneT=0;av.mcFast=true;
  if(id===myId)cueInspectUpdateVM(now);
  return true;
}
function cueInspectProgress(av,now){return av.cueInspectEnd>now?clamp((now-av.cueInspectStart)/(av.cueInspectDur*1000),0,1):1}
function cueInspectEnsureWorldItem(av,m){
  const key=av.cueKey||JSON.stringify((typeof cosOf==='function'?cosOf(av.id):{}));
  if(av.cueInspectItem&&av.cueInspectItem.parent===m&&av.cueInspectItem.userData.inspectKey===key)return av.cueInspectItem;
  if(av.cueInspectItem&&av.cueInspectItem.parent)av.cueInspectItem.parent.remove(av.cueInspectItem);
  const src=av.cue||makeCueMesh(0),item=src.clone(true);item.position.set(0,0,0);item.rotation.set(0,0,0);item.quaternion.identity();item.scale.set(1,1,1);
  item.userData.inspectKey=key;item.traverse(o=>{if(o.isMesh){o.castShadow=true;o.frustumCulled=false}});
  m.add(item);av.cueInspectItem=item;return item;
}
function cueInspectIK(av,mc,m,now){
  const t=cueInspectProgress(av,now),sc=mc.hipH||1;
  if(t>=1){if(av.cueInspectItem&&av.cueInspectItem.parent)av.cueInspectItem.parent.remove(av.cueInspectItem);av.cueInspectItem=null;av.cueInspectEnd=0;return}
  const rise=Math.min(1,t/0.2,(1-t)/0.16),wave=Math.sin(t*Math.PI*2),roll=0.42*wave+0.12*Math.sin(t*Math.PI*4);
  m.updateMatrixWorld(true);
  const inv=new THREE.Matrix4().copy(m.matrixWorld).invert();
  const chest=(mc.slot.chest||mc.slot.spine).getWorldPosition(new THREE.Vector3()).applyMatrix4(inv);
  const right=new THREE.Vector3(1,0,0).applyQuaternion(mc.Rf).normalize();
  const up=new THREE.Vector3(0,1,0).applyQuaternion(mc.Rf).normalize();
  const fwd=new THREE.Vector3(0,0,1).applyQuaternion(mc.Rf).normalize();
  const center=chest.clone().addScaledVector(up,-0.12*sc+0.05*rise*sc).addScaledVector(fwd,0.19*sc+0.07*rise*sc);
  const gripAxis=right.clone().multiplyScalar(Math.cos(roll)).addScaledVector(up,Math.sin(roll)*0.34).normalize();
  const left=center.clone().addScaledVector(gripAxis,0.28*sc).addScaledVector(up,0.035*sc).addScaledVector(fwd,0.02*sc);
  const rightHand=center.clone().addScaledVector(gripAxis,-0.28*sc).addScaledVector(up,-0.045*sc).addScaledVector(fwd,-0.025*sc);
  armIK(mc,m,'P',left,new THREE.Vector3(0.8,-0.65,-0.2));
  m.updateMatrixWorld(true);
  armIK(mc,m,'N',rightHand,new THREE.Vector3(-0.8,-0.65,-0.2));
  m.updateMatrixWorld(true);
  const item=cueInspectEnsureWorldItem(av,m);
  const lp=mc.slot.handP.getWorldPosition(new THREE.Vector3()).applyMatrix4(inv);
  const rp=mc.slot.handN.getWorldPosition(new THREE.Vector3()).applyMatrix4(inv);
  const axis=rp.sub(lp);if(axis.lengthSq()<1e-5)axis.copy(right);axis.normalize();
  const tip=lp.clone().addScaledVector(axis,-0.17*sc);
  item.position.copy(tip);
  item.quaternion.setFromUnitVectors(_ciZ,axis);
  item.quaternion.premultiply(new THREE.Quaternion().setFromAxisAngle(axis,roll));
  item.visible=true;
  // pequena inclinação do tronco/cabeça para acompanhar o taco sem quebrar o retargeting
  if(mc.slot.chest){const q=new THREE.Quaternion().setFromAxisAngle(right,-0.035*rise);mc.slot.chest.quaternion.premultiply(q)}
  if(mc.slot.head){const q=new THREE.Quaternion().setFromAxisAngle(right,0.06*rise);mc.slot.head.quaternion.premultiply(q)}
}
function cueInspectVMInit(){
  if(cueInspectVM)return cueInspectVM;
  const root=new THREE.Group();root.name='cue-inspect-first-person';
  const shirt=new THREE.MeshStandardMaterial({color:0xe8e4dc,roughness:0.92});
  const handMat=new THREE.MeshStandardMaterial({color:0x6a4330,roughness:0.88});
  const makeSleeve=()=>{const m=new THREE.Mesh(new THREE.CylinderGeometry(0.055,0.075,1,12,1),shirt);m.frustumCulled=false;root.add(m);return m};
  const makeHand=()=>{const m=new THREE.Mesh(new THREE.SphereGeometry(0.065,14,10),handMat);m.frustumCulled=false;root.add(m);return m};
  const leftSleeve=makeSleeve(),rightSleeve=makeSleeve(),leftHand=makeHand(),rightHand=makeHand();
  const item=makeCueMesh(0);item.scale.setScalar(0.66);item.traverse(o=>{if(o.isMesh){o.frustumCulled=false;o.castShadow=false}});root.add(item);
  root.visible=false;root.renderOrder=20;camera.add(root);
  cueInspectVM={root,leftSleeve,rightSleeve,leftHand,rightHand,item,shirtMat:shirt,shirtPatternKey:'',key:''};return cueInspectVM;
}
function cueInspectSetSegment(mesh,a,b){const d=b.clone().sub(a),len=d.length();mesh.position.copy(a).add(b).multiplyScalar(0.5);mesh.quaternion.setFromUnitVectors(_ciY,d.normalize());mesh.scale.y=Math.max(0.001,len)}
function cueInspectUpdateVMItem(vm,av){
  const key=av.cueKey||'default';if(vm.key===key)return;
  const src=av.cue||makeCueMesh(0),next=src.clone(true);next.position.set(0,0,0);next.rotation.set(0,0,0);next.quaternion.identity();next.scale.setScalar(0.66);
  next.traverse(o=>{if(o.isMesh){o.frustumCulled=false;o.castShadow=false}});
  vm.root.remove(vm.item);vm.item=next;vm.root.add(next);vm.key=key;
}
function cueInspectVMStyle(vm,av){
  const cos=typeof cosOf==='function'?cosOf(myId):{},pattern=(cos.shirt||'').startsWith('s:')?cos.shirt:'';
  const player=S&&S.players[myId],shirtColor=av.shirt||(player?PCOL[player.color%PCOL.length]:0xe8e4dc);
  if(pattern&&typeof EST!=='undefined'&&EST[pattern]&&typeof estLoad==='function'){
    if(vm.shirtPatternKey!==pattern){vm.shirtPatternKey=pattern;vm.shirtMat.map=null;vm.shirtMat.color.set(0xffffff);vm.shirtMat.needsUpdate=true;
      estLoad(pattern).then(img=>{if(img&&cueInspectVM===vm&&vm.shirtPatternKey===pattern){const tex=new THREE.Texture(img);tex.colorSpace=THREE.SRGBColorSpace;tex.wrapS=THREE.RepeatWrapping;tex.wrapT=THREE.RepeatWrapping;tex.repeat.set(1,2);tex.needsUpdate=true;vm.shirtMat.map=tex;vm.shirtMat.needsUpdate=true}})}
  }else{if(vm.shirtPatternKey){vm.shirtPatternKey='';if(vm.shirtMat.map){vm.shirtMat.map.dispose();vm.shirtMat.map=null}vm.shirtMat.needsUpdate=true}vm.shirtMat.color.set(shirtColor)}
}
function cueInspectUpdateVM(now){
  const av=avatars[myId],active=!!(av&&av.cueInspectEnd>now&&inGame&&!thirdPerson&&mode==='walk');
  if(!active){if(cueInspectVM)cueInspectVM.root.visible=false;return}
  const vm=cueInspectVMInit();cueInspectUpdateVMItem(vm,av);cueInspectVMStyle(vm,av);vm.root.visible=true;
  const t=cueInspectProgress(av,now),rise=Math.min(1,t/0.2,(1-t)/0.16),wave=Math.sin(t*Math.PI*2),twist=0.28*wave;
  const tip=new THREE.Vector3(-0.19+0.035*wave,0.12+0.10*rise+0.035*Math.sin(t*Math.PI*4),-0.91);
  const axis=new THREE.Vector3(0.82,-0.31,0.18).normalize().applyAxisAngle(new THREE.Vector3(0,0,1),twist);
  const leftGrip=tip.clone().addScaledVector(axis,0.22),rightGrip=tip.clone().addScaledVector(axis,0.68);
  const ls=new THREE.Vector3(-0.52,-0.56,-0.70),rs=new THREE.Vector3(0.52,-0.56,-0.70);
  cueInspectSetSegment(vm.leftSleeve,ls,leftGrip);cueInspectSetSegment(vm.rightSleeve,rs,rightGrip);
  vm.leftHand.position.copy(leftGrip);vm.rightHand.position.copy(rightGrip);
  vm.item.position.copy(tip);vm.item.quaternion.setFromUnitVectors(_ciZ,axis);
  vm.item.quaternion.premultiply(new THREE.Quaternion().setFromAxisAngle(axis,twist));
}

function stanceIK(av,mc,m){ // mãos no taco: a da frente apoiada no pano, a de trás na ponta do taco
  const c=C.getBall(0);if(!c||c.in)return;const w=t2w(c.x,c.y),dx=Math.cos(av.aim||0),dz=Math.sin(av.aim||0),back=BR+0.012+(av.pull||0)*0.25;
  m.updateMatrixWorld(true);const inv=new THREE.Matrix4().copy(m.matrixWorld).invert();
  armIK(mc,m,'P',new THREE.Vector3(w.x-dx*(back+0.24),TOP+0.035,w.z-dz*(back+0.24)).applyMatrix4(inv),new THREE.Vector3(0.7,-1,-0.3));
  armIK(mc,m,'N',new THREE.Vector3(w.x-dx*(back+1.0),BALLY+0.004+0.08,w.z-dz*(back+1.0)).applyMatrix4(inv),new THREE.Vector3(-0.7,-1,-0.3))}
function gunIK(av,mc,m){ // revólver apontado à frente, na altura dos olhos, com as duas mãos
  if(!mc.slot.head)return;m.updateMatrixWorld(true);const inv=new THREE.Matrix4().copy(m.matrixWorld).invert();
  const hd=mc.slot.head.getWorldPosition(new THREE.Vector3()).applyMatrix4(inv),sc=mc.hipH||1,pit=Math.max(-0.6,Math.min(0.6,av.pitch||0));
  const f=new THREE.Vector3(-0.04*sc,(-0.16+Math.sin(pit)*0.45)*sc,Math.cos(pit)*0.52*sc).applyQuaternion(mc.Rf),T=hd.clone().add(f);
  const tt=av.anim==='shoot'&&av.animT>0?0.45-av.animT:-1,r=tt<0?0:tt<0.05?tt/0.05:Math.exp(-(tt-0.05)*11); // recuo: sobe rápido, volta suave
  if(r>0.01){T.add(new THREE.Vector3(0,0.11*r*sc,-0.12*r*sc).applyQuaternion(mc.Rf));av.mcFast=true} // mãos sobem e voltam: quem olha de fora vê o coice
  armIK(mc,m,'N',T,new THREE.Vector3(-1,-0.6,0));armIK(mc,m,'P',T.clone().add(new THREE.Vector3(0.05*sc,-0.05*sc,-0.04*sc).applyQuaternion(mc.Rf)),new THREE.Vector3(1,-0.6,0));
  gunAim(av,mc,m,hd.clone().add(new THREE.Vector3(0,(Math.sin(pit)*8+1.7*r)*sc,Math.cos(pit)*8*sc).applyQuaternion(mc.Rf)).applyMatrix4(m.matrixWorld))} // 1,7 em 8 m = cano 12° pra cima no tiro
/* arma na têmpora (roleta / Q): mão do lado da cabeça e cano apontando para ela */
function selfIK(av,mc,m){if(!mc.slot.head)return;m.updateMatrixWorld(true);const inv=new THREE.Matrix4().copy(m.matrixWorld).invert();
  const hw=mc.slot.head.getWorldPosition(new THREE.Vector3()),hd=hw.clone().applyMatrix4(inv),sc=mc.hipH||1;
  const T=hd.clone().add(new THREE.Vector3(-0.15*sc,0.03*sc,0.0).applyQuaternion(mc.Rf));armIK(mc,m,'N',T,new THREE.Vector3(-1,-0.8,-0.2));gunAim(av,mc,m,hw)}
/* aponta o revólver da mão para um ponto do mundo */
const _ga=new THREE.Vector3();
function gunAim(av,mc,m,target){const rig=m.userData.rig;if(!rig||!rig.gun)return;rig.gun.updateMatrixWorld(true);rig.gun.lookAt(target)}
const SK_CHAINS=[['upperarmL','forearmL'],['forearmL','handL'],['upperarmR','forearmR'],['forearmR','handR'],['thighL','shinL'],['shinL','footL'],['thighR','shinR'],['shinR','footR']];
function buildSkinned(tpl,color,norm){
  const m=SkeletonUtils.clone(tpl);m.position.set(0,0,0);m.rotation.set(0,0,0);m.updateMatrixWorld(true);
  if(norm){const bx=new THREE.Box3().setFromObject(m,true),sz=bx.getSize(new THREE.Vector3());if(sz.y>0){m.scale.setScalar(norm/sz.y);m.updateMatrixWorld(true);bx.setFromObject(m,true);m.position.y=-bx.min.y;m.updateMatrixWorld(true)}}const B={};m.traverse(o=>{if(o.isBone)B[o.name]=o;if(o.isMesh){o.castShadow=Q.shadow>0;o.frustumCulled=false;if(color&&/body.?upper|shirt|camisa/i.test((o.name||'')+' '+(o.material&&o.material.name||''))){const t=shirtTex(o.material.map,color);if(t){o.material=o.material.clone();o.material.map=t}}}});
  const pos=n=>B[n].getWorldPosition(new THREE.Vector3());const rest={};for(const [a,b] of SK_CHAINS)if(B[a]&&B[b])rest[a]=pos(b).sub(pos(a)).normalize();
  const mc=ANIMS?mcMap(m):null;let hand=B.handR||m,handL=B.handL||m,fdir=rest.forearmR||new THREE.Vector3(0,0,1);
  {const mm=mc||mcMap(m);if(mm&&mm.slot.handN){hand=mm.slot.handN;handL=mm.slot.handP||handL;fdir=mm.rest.forearmN||fdir}}
  const qf=new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,0,1),fdir);
  const skin=mat(0x6a4330,0.65); // cor da pele do CJ
  const gun=new THREE.Group();box(0.03,0.05,0.16,mat(0x222222,0.3,{metalness:0.6}),0,0,0.06,gun,false);cyl(0.025,0.025,0.04,mat(0x333333,0.3,{metalness:0.6}),0,0.01,0.0,gun);
  box(0.03,0.09,0.035,mat(0x5a3418,0.6),0,-0.05,-0.03,gun,false);gun.quaternion.copy(qf);gun.visible=false;hand.add(gun);
  const finger=new THREE.Group();box(0.02,0.02,0.11,skin,0,0,0.06,finger,false);finger.quaternion.copy(qf);finger.visible=false;hand.add(finger);
  const thumb=box(0.022,0.08,0.022,skin,0,0.05,0,hand,false);thumb.visible=false;
  const mug=itemTpl.caneca?itemTpl.caneca.clone():cyl(0.04,0.035,0.1,mat(0xb8862b,0.2,{transparent:true,opacity:0.85}),0,0,0,null);mug.position.set(0,0.03,0.03);mug.visible=false;handL.add(mug);
  for(const h of new Set([hand,handL])){h.updateMatrixWorld(true);const ws=h.getWorldScale(new THREE.Vector3()).x||1;if(Math.abs(ws-1)>0.01)for(const c of h.children)if(!c.isBone){c.scale.multiplyScalar(1/ws);c.position.multiplyScalar(1/ws)}}
  m.userData.skel={B,rest,cur:{}};m.userData.mc=mc;m.userData.rig={legs:[],arms:[],torso:B.chest||new THREE.Group(),head:new THREE.Group(),finger,thumb,gun,mug};return m;
}
const _v3=(x,y,z)=>new THREE.Vector3(x,y,z);
function skelTargets(av,now){
  const spd=Math.min(1,(av.spd||0)/2),s=Math.sin(av.ph||0)*spd;
  const T={upperarmL:_v3(-0.25,-1,0.08-0.4*s),forearmL:_v3(-0.05,-1,0.45-0.3*s),upperarmR:_v3(0.25,-1,0.08+0.4*s),forearmR:_v3(0.05,-1,0.45+0.3*s),
    thighL:_v3(0,-1,0.09*s),shinL:_v3(0,-1,0.09*s-0.06*Math.max(0,-s)),thighR:_v3(0,-1,-0.09*s),shinR:_v3(0,-1,-0.09*s-0.06*Math.max(0,s))};
  let chest=0,sway=0;
  if(av.mode==='stance'){T.upperarmL.set(-0.2,-0.4,0.9);T.forearmL.set(0.05,-0.2,1);T.upperarmR.set(0.3,-0.9,-0.3);T.forearmR.set(0,-0.5,0.8)}
  if(av.darts){T.upperarmR.set(0.15,0.3,1);T.forearmR.set(0,1,0.2)}
  if(av.gun==='aim'){T.upperarmR.set(0.1,0.05,1);T.forearmR.set(0,0.05,1)}else if(av.gun==='self'){T.upperarmR.set(1,0.25,0.2);T.forearmR.set(-0.6,0.5,0.1)}
  const em=av.emoteT>0?av.emote:null;
  if(em==='aplaudir'){const w=Math.sin((now-(av.emoteStart||now))/65)*0.3;T.upperarmL.set(-0.35,-0.5,0.8);T.forearmL.set(0.7+w,0.1,0.7);T.upperarmR.set(0.35,-0.5,0.8);T.forearmR.set(-0.7-w,0.1,0.7)}
  else if(em==='mao'){T.upperarmR.set(1,0.35,0);T.forearmR.set(0.15+0.5*Math.sin((now-(av.emoteStart||now))/150),1,0.1)}
  else if(em==='beber'){T.upperarmR.set(0.4,-0.7,0.6);T.forearmR.set(-0.45,1,0.25)}
  else if(em==='dedo'){T.upperarmR.set(0.15,-0.1,1);T.forearmR.set(0,0.7,1)}
  else if(em==='joinha'){T.upperarmR.set(0.25,-0.6,0.8);T.forearmR.set(0,0.1,1)}
  else if(em==='rir'){T.upperarmL.set(-0.3,-1,0.3);T.forearmL.set(0.6,-0.2,0.6);T.upperarmR.set(0.3,-1,0.3);T.forearmR.set(-0.6,-0.2,0.6);chest=-0.15+Math.sin((now-(av.emoteStart||now))/70)*0.08}
  else if(em==='dancar'||em==='dancar2'){const d=Math.sin((now-(av.emoteStart||now))/180)*(em==='dancar2'?-1:1);T.upperarmL.set(-0.6,0.8+0.2*d,0);T.forearmL.set(-0.2+0.4*d,1,0);T.upperarmR.set(0.6,0.8-0.2*d,0);T.forearmR.set(0.2-0.4*d,1,0);
    T.thighL.set(0,-1,0.07*Math.max(0,d));T.thighR.set(0,-1,0.07*Math.max(0,-d));sway=d*0.25}
  else if(em==='vitoria'){const d=Math.sin((now-(av.emoteStart||now))/130)*0.12;T.upperarmL.set(-0.8,0.45+d,0);T.forearmL.set(0.1,1,0);T.upperarmR.set(0.8,0.45-d,0);T.forearmR.set(-0.1,1,0);chest=-0.08}
  else if(em==='provocar'){const d=Math.sin((now-(av.emoteStart||now))/190)*0.18;T.upperarmR.set(0.35,-0.1,0.95);T.forearmR.set(0.1,0.75+d,0.7);chest=-0.06}
  else if(em==='conversar'){const d=Math.sin((now-(av.emoteStart||now))/260);T.upperarmR.set(0.25,-0.55,0.65);T.forearmR.set(-0.1,0.5+0.25*d,0.8);T.upperarmL.set(-0.2,-0.8,0.25);T.forearmL.set(0.2,-0.4,0.55)}
  else if(em==='pose'){T.upperarmL.set(-0.35,-0.45,0.8);T.forearmL.set(0.55,-0.05,0.8);T.upperarmR.set(0.35,-0.45,0.8);T.forearmR.set(-0.55,-0.05,0.8);chest=-0.04}
  else if(em==='pose2'){T.upperarmL.set(-0.65,-0.65,0.2);T.forearmL.set(0.1,-0.2,0.9);T.upperarmR.set(0.65,-0.65,0.2);T.forearmR.set(-0.1,-0.2,0.9);sway=0.08}
  if(av.animT>0){const q=1-av.animT/0.45;if(av.anim==='throw'||av.anim==='dart'){T.upperarmR.set(0.3,0.9,-0.6).lerp(_v3(0.1,-0.3,1),q);T.forearmR.set(0,1,-0.3).lerp(_v3(0,-0.2,1),q)}
    else if(av.anim==='shoot'){T.forearmR.y+=0.6*Math.sin(q*Math.PI)}}
  return {T,chest,sway,em};
}
const _qa=new THREE.Quaternion(),_qb=new THREE.Quaternion(),_qc=new THREE.Quaternion();
function animSkel(av,dt,now){
  const m=av.suit,S=m.userData.skel,rig=m.userData.rig;if(!S)return;
  const k=1-Math.exp(-dt*12);av.ph=(av.ph||0)+dt*(av.spd||0)*4.5;
  const {T,chest,sway,em}=skelTargets(av,now);if(av.emoteT>0)av.emoteT-=dt;if(av.animT>0)av.animT-=dt;
  if(av.gun&&rig.gun&&!rig.gun.userData.rev)gunSwap(rig.gun);rig.gun.visible=!!av.gun;rig.finger.visible=em==='dedo';rig.thumb.visible=em==='joinha';rig.mug.visible=em==='beber';
  for(const n in T){T[n].normalize();if(!S.cur[n])S.cur[n]=T[n].clone();else S.cur[n].lerp(T[n],k).normalize()}
  const B=S.B;
  if(B.chest){_qc.setFromEuler(new THREE.Euler(chest,0,0));B.chest.quaternion.copy(_qc)}else _qc.identity();
  const walkBob=Math.sin((av.ph||0)*2)*0.012*Math.min(1,(av.spd||0)/2);if(B.hips){B.hips.quaternion.setFromEuler(new THREE.Euler(0,sway,Math.sin(av.ph||0)*0.04*Math.min(1,(av.spd||0)/2)));B.hips.position.y=(S.hipY??(S.hipY=B.hips.position.y))+walkBob}
  const apply=(a,parentQ)=>{if(!B[a]||!S.rest[a])return parentQ;const Rw=new THREE.Quaternion().setFromUnitVectors(S.rest[a],S.cur[a]);B[a].quaternion.copy(parentQ.clone().invert().multiply(Rw));return Rw};
  const hq=new THREE.Quaternion().setFromEuler(new THREE.Euler(0,sway,0)),cq=hq.clone().multiply(_qc);
  apply('forearmL',apply('upperarmL',cq));apply('forearmR',apply('upperarmR',cq));
  apply('shinL',apply('thighL',hq));apply('shinR',apply('thighR',hq));
}
function buildRigged(tpl,color){
  const m=tpl.clone(true);const get=n=>m.getObjectByName(n)||new THREE.Group();
  const armL=get('armL'),armR=get('armR'),legL=get('legL'),legR=get('legR'),torso=get('torso');
  armL.userData.baseZ=1.25;armR.userData.baseZ=-1.25;
  const skin=mat(0x6a4330,0.65); // cor da pele do CJconst H=new THREE.Vector3(-0.08,0.02,0.2);
  const finger=box(0.022,0.11,0.022,skin,H.x,H.y+0.06,H.z,armR,false);finger.visible=false;
  const thumb=box(0.022,0.07,0.022,skin,H.x,H.y+0.05,H.z-0.02,armR,false);thumb.visible=false;
  const gun=new THREE.Group();box(0.03,0.05,0.16,mat(0x222222,0.3,{metalness:0.6}),0,0,0.08,gun,false);cyl(0.025,0.025,0.04,mat(0x333333,0.3,{metalness:0.6}),0,0.01,0.03,gun);
  box(0.03,0.09,0.035,mat(0x5a3418,0.6),0,-0.05,-0.01,gun,false);gun.position.copy(H);gun.visible=false;armR.add(gun);
  const mug=itemTpl.caneca?itemTpl.caneca.clone():cyl(0.04,0.035,0.1,mat(0xb8862b,0.2,{transparent:true,opacity:0.85}),0,0,0,null);mug.position.copy(H);mug.visible=false;armR.add(mug);
  // marca de cor do jogador (pulseira)
  for(const a of [armL,armR]){const r=new THREE.Mesh(new THREE.TorusGeometry(0.035,0.008,6,14),mat(new THREE.Color(color),0.5));r.position.set(a===armL?0.08:-0.08,0.02,0.14);a.add(r)}
  m.userData.rig={legs:[legL,legR],arms:[armL,armR],torso,head:new THREE.Group(),finger,thumb,gun,mug};m.userData.arms=[armL,armR];
  m.traverse(o=>{if(o.isMesh)o.castShadow=Q.shadow>0});return m;
}
function makeLabel(){const c=document.createElement('canvas');c.width=512;c.height=160;const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;
  const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:t,depthTest:true,depthWrite:false,transparent:true}));sp.scale.set(0.8,0.25,1);sp.position.y=2.12;sp.renderOrder=999;sp.layers.set(1);sp.userData={c,t};
  /* nome some de longe (e não aparece mais através das paredes) */
  sp.onBeforeRender=function(r,sc,cam){const d=cam.position.distanceTo(this.getWorldPosition(_lblV));this.material.opacity=d>8?0:d>5.5?(8-d)/2.5:1};return sp}
const _lblV=new THREE.Vector3();
function drawDrum(g,cx,cy,r,pulls,col){g.save();g.strokeStyle=col;g.fillStyle=col;g.lineWidth=r*0.16;g.beginPath();g.arc(cx,cy,r,0,7);g.stroke();
  for(let i=0;i<6;i++){const a=i/6*Math.PI*2-Math.PI/2;g.globalAlpha=i<pulls?0.25:1;g.beginPath();g.arc(cx+Math.cos(a)*r*0.58,cy+Math.sin(a)*r*0.58,r*0.2,0,7);g.fill()}
  g.globalAlpha=1;g.beginPath();g.arc(cx,cy,r*0.14,0,7);g.fill();g.restore()}
function drawLabel(av,p,extra){const {c,t}=av.label.userData,g=c.getContext('2d');g.clearRect(0,0,c.width,c.height);
  g.font='bold 54px system-ui,Arial';g.textAlign='center';g.textBaseline='middle';g.lineWidth=8;g.strokeStyle='rgba(0,0,0,.75)';
  const col=p.alive?PCOL[p.color%PCOL.length]:'#888';g.strokeText(p.name,256,44);g.fillStyle=col;g.fillText(p.name,256,44);
  g.font='bold 44px system-ui,Arial';const txt=extra||(p.alive?p.pulls+'/6':'ELIMINADO');const tw=g.measureText(txt).width;
  if(!extra&&p.alive)drawDrum(g,256-tw/2-30,112,20,p.pulls,'#eee');
  g.strokeText(txt,256+(extra||!p.alive?0:16),112);g.fillStyle='#eee';g.fillText(txt,256+(extra||!p.alive?0:16),112);t.needsUpdate=true}
const avatars={};
function ensureAvatar(id){
  if(avatars[id])return avatars[id];const p=S.players[id];
  const root=new THREE.Group(),body=new THREE.Group();root.add(body);
  const suit=makeSuit(PCOL[p.color%PCOL.length]);body.add(suit);
  const label=makeLabel();root.add(label);
  const cue=makeCueMesh(p.color);scene.add(cue);
  const av={id,root,body,suit,label,cue,x:0,z:0,tx:0,tz:0,yaw:0,tyaw:0,pitch:0,mode:'walk',aim:0,pull:0,held:null,emote:null,emoteT:0,hitT:0,model:null,cueInspectStart:0,cueInspectDur:0,cueInspectEnd:0,cueInspectItem:null};
  scene.add(root);avatars[id]=av;
  let skin=id===myId&&mySkinLocal?mySkinLocal:p.skin;if(!SKINS[skin]||skin==='personagem')skin='cj';
  loadSkin(skin).then(tpl=>{if(!tpl||!avatars[id])return;try{const sk=SKINS[skin]||{};const m=sk.rigged?buildSkinned(tpl,PCOL[p.color%PCOL.length],sk.norm):SkeletonUtils.clone(tpl);if(sk.rigged){m.visible=false;m.userData.born=performance.now()} /* jogador: escondido até a primeira pose (nada de boneco em T) */body.remove(av.suit);body.add(m);av.model=m;if(sk.rigged)av.suit=m;av.layer=-1}catch(e){console.warn(e)}});
  drawLabel(av,p);return av;
}
function removeAvatars(){for(const id in avatars){scene.remove(avatars[id].root);scene.remove(avatars[id].cue);delete avatars[id]}}

