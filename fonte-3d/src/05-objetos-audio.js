/* ================= OBJETOS (itens) ================= */
const ITEM_TYPES={
  garrafa:{rad:0.06,breaks:true,make(){const g=new THREE.Group(),m=mat(0x1f5a2a,0.15,{transparent:true,opacity:0.85});cyl(0.035,0.035,0.18,m,0,-0.03,0,g,12);cyl(0.012,0.022,0.08,m,0,0.1,0,g,10);return g}},
  caneca:{rad:0.065,breaks:true,make(){const g=new THREE.Group(),m=mat(0xb8862b,0.2,{transparent:true,opacity:0.8});cyl(0.045,0.04,0.12,m,0,0,0,g,14);
    const h=new THREE.Mesh(new THREE.TorusGeometry(0.03,0.008,6,12),m);h.position.set(0.055,0,0);g.add(h);return g}},
  banqueta:{rad:0.3,breaks:false,make(){const g=new THREE.Group(),w=mat(0x5a3418,0.5),k=mat(0x1a1a1a,0.4);cyl(0.18,0.18,0.05,mat(0x7a1f1f,0.6),0,0.27,0,g);
    for(let i=0;i<3;i++){const a=i/3*Math.PI*2;const l=cyl(0.015,0.015,0.6,k,Math.cos(a)*0.12,-0.02,Math.sin(a)*0.12,g,6);l.rotation.z=Math.cos(a)*0.12;l.rotation.x=-Math.sin(a)*0.12}return g}},
  pato:{rad:0.07,make(){const g=new THREE.Group(),y=mat(0xffd21f,0.4);const b=new THREE.Mesh(new THREE.SphereGeometry(0.06,14,10),y);b.scale.set(1.2,0.9,1);g.add(b);
    const h=new THREE.Mesh(new THREE.SphereGeometry(0.035,12,8),y);h.position.set(0.04,0.06,0);g.add(h);const bk=new THREE.Mesh(new THREE.ConeGeometry(0.015,0.035,8),mat(0xff7a00,0.5));bk.rotation.z=-Math.PI/2;bk.position.set(0.085,0.055,0);g.add(bk);return g}},
  chinelo:{rad:0.08,make(){const g=new THREE.Group();box(0.1,0.02,0.26,mat(0x1d5ad6,0.7),0,0,0,g);box(0.1,0.02,0.03,mat(0xffffff,0.6),0,0.02,0.04,g);return g}},
  vassoura:{rad:0.14,make(){const g=new THREE.Group();const s=cyl(0.012,0.012,1.1,mat(0x8a5a2a,0.6),0,0,0,g,8);s.rotation.z=Math.PI/2;box(0.06,0.12,0.25,mat(0xd9b24a,0.9),-0.58,0,0,g);return g}},
  cofrinho:{rad:0.1,make(){const g=new THREE.Group(),p=mat(0xf28ab2,0.4);const b=new THREE.Mesh(new THREE.SphereGeometry(0.08,14,10),p);b.scale.set(1.25,1,1);g.add(b);
    const s=cyl(0.03,0.03,0.03,p,0.1,0,0,g,10);s.rotation.z=Math.PI/2;for(const z of [-0.035,0.035]){const e=new THREE.Mesh(new THREE.ConeGeometry(0.02,0.03,6),p);e.position.set(0.05,0.07,z);g.add(e)}return g}},
  detergente:{rad:0.09,make(){const g=new THREE.Group();box(0.07,0.2,0.05,mat(0x2bb84a,0.3),0,0,0,g);cyl(0.012,0.012,0.04,mat(0xffffff,0.4),0,0.12,0,g,8);return g}},
  chocolate:{rad:0.06,make(){const g=new THREE.Group();box(0.15,0.015,0.07,mat(0x4a2a14,0.5),0,0,0,g);box(0.152,0.017,0.03,mat(0xc0392b,0.5),0.02,0,0,g);return g}},
  narguile:{rad:0.12,make(){const g=new THREE.Group(),gl=mat(0x2a6fb0,0.2,{transparent:true,opacity:0.85});const v=new THREE.Mesh(new THREE.SphereGeometry(0.07,14,10),gl);v.position.y=-0.08;g.add(v);
    cyl(0.01,0.01,0.25,mat(0xaaaaaa,0.3),0,0.08,0,g,8);cyl(0.035,0.02,0.04,mat(0x6a3a1a,0.5),0,0.22,0,g,10);return g}}
};
const RANDOM_ITEMS=['pato','chinelo','vassoura','cofrinho','detergente','chocolate','narguile'];
const ITEM_NAMES={garrafa:'uma garrafa',caneca:'uma caneca',banqueta:'uma banqueta',pato:'um pato de borracha',chinelo:'um chinelo',vassoura:'uma vassoura',cofrinho:'um cofrinho',detergente:'um detergente',chocolate:'um chocolate',narguile:'um narguilé'};
const props={};
function addProp(id,type,x,y,z,temp){
  const T=ITEM_TYPES[type];const mesh=itemTpl[type]?itemTpl[type].clone():T.make();mesh.traverse(o=>{if(o.isMesh)o.castShadow=true});mesh.position.set(x,y,z);scene.add(mesh);
  const pr={id,type,mesh,rad:T.rad,p:new THREE.Vector3(x,y,z),v:new THREE.Vector3(),spin:new THREE.Vector3(),holder:null,home:temp?null:{x,y,z},resting:true,broken:false,by:null,temp:!!temp,born:performance.now(),hit:{}};
  props[id]=pr;return pr;
}
const ITEM_MODELS={garrafa:0.25,caneca:0.14,banqueta:0.78,pato:0.13,chinelo:0.26,vassoura:1.15,cofrinho:0.2,detergente:0.24,chocolate:0.16,narguile:0.55};
const itemTpl={};let dartTpl=null;
function normModel(root,size,byHeight){root.updateMatrixWorld(true);const bx=new THREE.Box3().setFromObject(root),sz=bx.getSize(new THREE.Vector3()),c=bx.getCenter(new THREE.Vector3());
  const s=size/(byHeight?sz.y:Math.max(sz.x,sz.y,sz.z));const inner=new THREE.Group();inner.add(root);root.position.sub(c);inner.scale.setScalar(s);
  const g=new THREE.Group();g.add(inner);g.traverse(o=>{if(o.isMesh){o.castShadow=Q.shadow>0;o.receiveShadow=Q.shadow>0;if(o.material&&o.material.map)o.material.map.anisotropy=4}});return g}
for(const type in ITEM_MODELS){gltfLoader.load('modelos/'+(type==='banqueta'?'banqueta':'itens_'+type)+'.glb',g=>{itemTpl[type]=normModel(g.scene,ITEM_MODELS[type],type==='banqueta'||type==='garrafa'||type==='detergente');
    for(const id in props){const pr=props[id];if(pr.type!==type)continue;const m=itemTpl[type].clone();m.position.copy(pr.mesh.position);m.quaternion.copy(pr.mesh.quaternion);m.visible=pr.mesh.visible;scene.remove(pr.mesh);scene.add(m);pr.mesh=m}
    if(type==='caneca')for(const id in avatars){const r=avatars[id].suit.userData.rig;if(r){const m=itemTpl.caneca.clone();m.position.copy(r.mug.position);m.visible=false;r.mug.parent.add(m);r.mug.parent.remove(r.mug);r.mug=m}}
  },undefined,()=>{})}
gltfLoader.load('modelos/itens_dardo.glb',g=>{const root=g.scene;root.updateMatrixWorld(true);
  // o arquivo tem 2 dardos lado a lado: fica só com o da esquerda
  const kill=[];root.traverse(o=>{if(o.isMesh){const b=new THREE.Box3().setFromObject(o);if(b.getCenter(new THREE.Vector3()).x>-1.2)kill.push(o)}});for(const o of kill)o.parent.remove(o);
  root.updateMatrixWorld(true);const bx=new THREE.Box3().setFromObject(root),sz=bx.getSize(new THREE.Vector3()),c=bx.getCenter(new THREE.Vector3());
  const s=0.16/sz.y;root.position.set(-c.x,-bx.max.y,-c.z);const inner=new THREE.Group();inner.add(root);inner.scale.setScalar(s);inner.rotation.x=Math.PI/2;
  dartTpl=new THREE.Group();dartTpl.add(inner)},undefined,()=>{});
// estante atrás do balcão
gltfLoader.load('modelos/estante_bar.glb',g=>{const m=normModel(g.scene,3.1,true);m.position.set(0,1.55,-ROOM.z+0.32);scene.add(m);for(const o of procShelf)o.visible=false;
  collider(-3.07,3.07,0,3.1,-ROOM.z,-ROOM.z+0.62)},undefined,()=>{});
// mesas e cabines: o arquivo tem 3 conjuntos, separo e espalho pelo bar
gltfLoader.load('modelos/mesas_bar.glb',g=>{const root=g.scene;root.updateMatrixWorld(true);const groups={A:[],B:[],C:[]};
  root.traverse(o=>{if(!o.isMesh)return;const c=new THREE.Box3().setFromObject(o).getCenter(new THREE.Vector3());groups[c.x<5?'A':c.z<-75?'B':'C'].push(o)});
  const place={A:{x:-4.45,z:3.15,ry:0},B:{x:-4.75,z:-1.4,ry:Math.PI/2},C:{x:4.35,z:2.9,ry:0}};
  for(const k of ['A','B','C']){if(!groups[k].length)continue;const grp=new THREE.Group();scene.add(grp);
    for(const o of groups[k])grp.attach(o);grp.updateMatrixWorld(true);const bx=new THREE.Box3().setFromObject(grp),c=bx.getCenter(new THREE.Vector3());
    const inner=new THREE.Group();scene.remove(grp);inner.add(grp);grp.position.set(-c.x,-bx.min.y,-c.z);const outer=new THREE.Group();outer.add(inner);inner.scale.setScalar(0.03);
    outer.position.set(place[k].x,0,place[k].z);outer.rotation.y=place[k].ry;outer.traverse(o=>{if(o.isMesh){o.castShadow=Q.shadow>0;o.receiveShadow=Q.shadow>0}});scene.add(outer);
    outer.updateMatrixWorld(true);const wb=new THREE.Box3().setFromObject(outer);collider(wb.min.x,wb.max.x,0,Math.min(wb.max.y,0.8),wb.min.z,wb.max.z);mergeStatic(outer)}
  for(const o of procSide)o.visible=false;for(let i=COLLIDERS.length-1;i>=0;i--)if(COLLIDERS[i].side)COLLIDERS.splice(i,1);
},undefined,()=>{});
function resetProps(){for(const id in props){scene.remove(props[id].mesh);delete props[id]}
  let i=0;const P=(t,x,y,z)=>addProp('b'+(i++),t,x,y,z,false);
  for(let k=0;k<6;k++)P('garrafa',-2.2+k*0.85,1.1+0.13,-3.6);
  for(let k=0;k<5;k++)P('caneca',-1.8+k*0.85,1.1+0.08,-3.85);
  for(const x of [-1.8,-0.6,0.6,1.8])P('banqueta',x,0.39,-3.0);
}
const shards=[];
function breakProp(pr){if(pr.broken)return;pr.broken=true;pr.holder=null;pr.mesh.visible=false;sfx('vidro',8);
  const col=pr.type==='garrafa'?0x1f5a2a:0xb8862b;
  for(let i=0;i<10;i++){const s=new THREE.Mesh(new THREE.BoxGeometry(0.02,0.004,0.015),mat(col,0.2,{transparent:true,opacity:0.9}));s.position.copy(pr.p);scene.add(s);
    shards.push({m:s,v:new THREE.Vector3((Math.random()-.5)*3,Math.random()*2.5,(Math.random()-.5)*3),t:0})}
  if(pr.home)setTimeout(()=>{if(!props[pr.id])return;pr.broken=false;pr.p.set(pr.home.x,pr.home.y,pr.home.z);pr.v.set(0,0,0);pr.resting=true;pr.mesh.visible=true;pr.mesh.position.copy(pr.p);pr.mesh.rotation.set(0,0,0)},12000);
  else setTimeout(()=>{scene.remove(pr.mesh);delete props[pr.id]},100);
}
function sphereBox(pr,b){const cx=clamp(pr.p.x,b.minx,b.maxx),cy=clamp(pr.p.y,b.miny,b.maxy),cz=clamp(pr.p.z,b.minz,b.maxz);
  let dx=pr.p.x-cx,dy=pr.p.y-cy,dz=pr.p.z-cz,d=Math.hypot(dx,dy,dz);if(d>=pr.rad)return 0;
  if(d<1e-6){dx=0;dy=1;dz=0;d=1;pr.p.y=b.maxy+pr.rad;}else{pr.p.x=cx+dx/d*pr.rad;pr.p.y=cy+dy/d*pr.rad;pr.p.z=cz+dz/d*pr.rad}
  const nx=dx/d,ny=dy/d,nz=dz/d,vn=pr.v.x*nx+pr.v.y*ny+pr.v.z*nz;
  if(vn<0){pr.v.x-=1.4*vn*nx;pr.v.y-=1.4*vn*ny;pr.v.z-=1.4*vn*nz;if(ny>0.7){pr.v.x*=0.75;pr.v.z*=0.75;pr.spin.multiplyScalar(0.6)}return -vn}return 0}
function stepProps(dt,now){
  for(const id in props){const pr=props[id];if(pr.broken)continue;
    if(pr.holder){placeHeld(pr);continue}
    if(pr.temp&&now-pr.born>30000){scene.remove(pr.mesh);delete props[id];continue}
    if(pr.resting)continue;
    pr.v.y-=9.8*dt;pr.p.addScaledVector(pr.v,dt);
    pr.mesh.rotation.x+=pr.spin.x*dt;pr.mesh.rotation.y+=pr.spin.y*dt;pr.mesh.rotation.z+=pr.spin.z*dt;
    let impact=0,onTop=false;
    if(pr.p.y<pr.rad){pr.p.y=pr.rad;if(pr.v.y<0){impact=Math.max(impact,-pr.v.y);pr.v.y=-pr.v.y*0.35;pr.v.x*=0.75;pr.v.z*=0.75;pr.spin.multiplyScalar(0.6)}onTop=true}
    if(Math.abs(pr.p.x)>ROOM.x-pr.rad){pr.p.x=Math.sign(pr.p.x)*(ROOM.x-pr.rad);impact=Math.max(impact,Math.abs(pr.v.x));pr.v.x*=-0.4}
    if(Math.abs(pr.p.z)>ROOM.z-pr.rad){pr.p.z=Math.sign(pr.p.z)*(ROOM.z-pr.rad);impact=Math.max(impact,Math.abs(pr.v.z));pr.v.z*=-0.4}
    if(pr.p.y>ROOM.h-pr.rad){pr.p.y=ROOM.h-pr.rad;pr.v.y*=-0.3}
    for(const b of COLLIDERS){const h=sphereBox(pr,b);if(h){impact=Math.max(impact,h);if(pr.p.y>=b.maxy)onTop=true}}
    // acerta jogadores (quem arremessou é quem decide)
    const sp=pr.v.length();
    if(pr.by===myId&&sp>2.2){for(const pid in avatars){if(pid===pr.by||pr.hit[pid])continue;const av=avatars[pid];const pl=S&&S.players[pid];if(!pl)continue;
      const dx=pr.p.x-av.x,dz=pr.p.z-av.z;if(pr.p.y<1.95&&Math.hypot(dx,dz)<0.3+pr.rad){pr.hit[pid]=1;const l=Math.hypot(dx,dz)||1;
        netSend({t:'hit',victim:pid,by:myId,item:pr.type,dx:-dx/l,dz:-dz/l});onHit(pid,myId,pr.type,-dx/l,-dz/l);
        pr.v.x*=-0.3;pr.v.z*=-0.3;impact=Math.max(impact,sp)}}}
    if(impact>0.6)sfx('impacto',impact*1.5);
    if(impact>4.5&&ITEM_TYPES[pr.type].breaks&&pr.by===myId){netSend({t:'break',id:pr.id});breakProp(pr);continue}
    if(onTop&&pr.v.length()<0.12){pr.v.set(0,0,0);pr.resting=true;if(pr.by===myId)netSend({t:'rest',id:pr.id,p:[pr.p.x,pr.p.y,pr.p.z]})}
    pr.mesh.position.copy(pr.p);
  }
  for(let i=sparkL.length-1;i>=0;i--){const s=sparkL[i];s.t+=dt;s.v.y-=9.8*dt;s.m.position.addScaledVector(s.v,dt);if(s.t>0.4){scene.remove(s.m);sparkL.splice(i,1)}}
  for(let i=shards.length-1;i>=0;i--){const s=shards[i];s.t+=dt;s.v.y-=9.8*dt;s.m.position.addScaledVector(s.v,dt);if(s.m.position.y<0.003){s.m.position.y=0.003;s.v.set(0,0,0)}
    s.m.rotation.x+=dt*8;if(s.t>2){scene.remove(s.m);shards.splice(i,1)}else if(s.t>1.4)s.m.material.opacity=0.9*(2-s.t)/0.6}
}
const _v=new THREE.Vector3();
function placeHeld(pr){
  if(pr.holder===myId){_v.set(0.22,-0.22,-0.5);camera.localToWorld(_v);pr.p.copy(_v);pr.mesh.position.copy(_v);pr.mesh.quaternion.copy(camera.quaternion);return}
  const av=avatars[pr.holder];if(!av){pr.holder=null;pr.resting=false;return}
  const r=av.yaw+Math.PI;pr.p.set(av.x+Math.cos(r)*0.3+Math.sin(r)*0.25,1.05,av.z-Math.sin(r)*0.3+Math.cos(r)*0.25);pr.mesh.position.copy(pr.p);
}

/* ================= ÁUDIO ================= */
let actx=null,noiseBuf=null,soundsLoaded=false,sfxN=0;const sndBuf={};
const SND={dardo:'dardo',queda:'queda',passo:'passo',abertura:'abertura',cue:'tacada',ball:'bola',rail:'tabela',pocket:'cacapa',click:'clique',bang:'tiro',impacto:'impacto',vidro:'vidro',aplauso:'aplauso',tambor:'tambor',miau:'gato_miado',ronrom:'gato_ronrom',bravo:'gato_bravo',ronco:'gato_ronco',bocejo:'gato_bocejo',oiia:'gato_oiia'};
function initAudio(){if(!actx){try{actx=new (window.AudioContext||window.webkitAudioContext)()}catch(e){return}
    noiseBuf=actx.createBuffer(1,actx.sampleRate,actx.sampleRate);const d=noiseBuf.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1}
  if(actx.state==='suspended')actx.resume();
  if(!soundsLoaded){soundsLoaded=true;for(const base of Object.values(SND))loadSnd(base);
    getBuf('sons/ambiente.mp3').then(b=>{const src=actx.createBufferSource();src.buffer=b;src.loop=true;ambG=actx.createGain();ambG.gain.value=0.22;src.connect(ambG).connect(master());src.start()}).catch(()=>{})}}
let ambG=null;
function getBuf(url){return fetch(url).then(r=>r.ok?r.arrayBuffer():Promise.reject()).then(ab=>new Promise((a,b)=>actx.decodeAudioData(ab,a,b)))}
/* só os arquivos que existem na pasta sons (antes ele tentava 15 nomes que não existem e enchia o console de erro 404) */
const SND_FILES={abertura:1,tacada:1,bola:4,tabela:2,cacapa:3,clique:1,dardo:3,passo:3,queda:1,tambor:1,tiro:1,vidro:2,aplauso:1,gato_miado:14,gato_ronrom:3,gato_bravo:6,gato_ronco:2,gato_bocejo:1,gato_oiia:2};
function loadSnd(base){const n=SND_FILES[base];if(!n)return;sndBuf[base]=[];for(let i=1;i<=n;i++)getBuf('sons/'+base+(i>1?i:'')+'.mp3').then(b=>sndBuf[base].push(b)).catch(()=>{})}
function env(g,t,v,a,d){g.gain.setValueAtTime(0.0001,t);g.gain.exponentialRampToValueAtTime(Math.max(0.0002,v),t+a);g.gain.exponentialRampToValueAtTime(0.0001,t+d)}
function noise(t,v,type,f,q,d){const s=actx.createBufferSource();s.buffer=noiseBuf;const fl=actx.createBiquadFilter();fl.type=type;fl.frequency.value=f;fl.Q.value=q;const g=actx.createGain();env(g,t,v,0.002,d);s.connect(fl).connect(g).connect(master());s.start(t,Math.random()*0.5);s.stop(t+d+0.05)}
function tone(t,v,f1,f2,d,type){const o=actx.createOscillator();o.type=type||'sine';o.frequency.setValueAtTime(f1,t);if(f2)o.frequency.exponentialRampToValueAtTime(f2,t+d);const g=actx.createGain();env(g,t,v,0.002,d);o.connect(g).connect(master());o.start(t);o.stop(t+d+0.05)}
let masterG=null;function master(){if(!masterG){masterG=actx.createGain();masterG.connect(actx.destination)}masterG.gain.value=cfg.vol;return masterG}
function sfx(type,v){
  if(!actx||sfxN>8)return;const k=Math.min(1,(v||8)/16);if(k<0.02)return;sfxN++;
  const t=actx.currentTime+(type==='pocket'?0.09:0);const list=sndBuf[SND[type]];const buf=list&&list.length?list[Math.floor(Math.random()*list.length)]:null;
  if(buf){const s=actx.createBufferSource();s.buffer=buf;s.playbackRate.value=0.94+Math.random()*0.12;const g=actx.createGain();g.gain.value=0.3+0.7*k;s.connect(g).connect(master());s.start(t);return}
  switch(type){
    case 'ball':noise(t,0.55*k,'bandpass',3200,1.2,0.035);tone(t,0.35*k,2600+Math.random()*300,2400,0.05);break;
    case 'rail':noise(t,0.35*k,'lowpass',500,0.7,0.09);tone(t,0.25*k,140,90,0.1);break;
    case 'pocket':tone(t,0.5,170,55,0.16);noise(t,0.25,'lowpass',380,0.8,0.14);tone(t+0.13,0.3,120,50,0.12);break;
    case 'cue':noise(t,0.5*k+0.1,'bandpass',1700,1.5,0.03);tone(t,0.2*k+0.05,700,500,0.04,'triangle');break;
    case 'click':noise(t,0.5,'highpass',3500,1,0.03);tone(t,0.3,1800,1200,0.04,'square');break;
    case 'tambor':for(let i=0;i<6;i++){noise(t+i*0.09,0.2,'highpass',4000,1,0.02)}break;
    case 'bang':noise(t,1,'lowpass',1400,0.6,0.6);tone(t,0.8,120,35,0.5);noise(t,0.6,'highpass',2000,0.5,0.15);break;
    case 'impacto':noise(t,0.5*k,'lowpass',900,0.8,0.12);tone(t,0.3*k,220,90,0.1);break;
    case 'vidro':for(let i=0;i<5;i++){tone(t+i*0.03,0.15,3000+Math.random()*3000,2000,0.12,'triangle')}noise(t,0.4,'highpass',3000,0.7,0.25);break;
    case 'dardo':noise(t,0.35*k,'bandpass',2200,2,0.05);break;
    case 'queda':noise(t,0.6,'lowpass',300,0.7,0.25);tone(t,0.5,90,40,0.25);break;
    case 'beber':noise(t,0.25,'lowpass',500,0.5,0.25);tone(t+0.25,0.15,300,200,0.08);break;
    case 'lata':tone(t,0.5,2400,1800,0.08,'triangle');noise(t,0.6,'highpass',3000,0.8,0.12);tone(t+0.05,0.3,900,600,0.1,'square');break;
    case 'sino':for(let i=0;i<3;i++){tone(t+i*0.32,0.35,1320,1300,1.1,'triangle');tone(t+i*0.32,0.2,2650,2600,0.8)}break;
    case 'soco':noise(t,0.7*k+0.2,'lowpass',700,0.9,0.09);tone(t,0.35,160,70,0.09);break;
    case 'soco_forte':noise(t,1,'lowpass',550,0.8,0.16);tone(t,0.6,130,45,0.16);noise(t,0.3,'highpass',2500,0.6,0.05);break;
    case 'soco_ar':noise(t,0.18,'bandpass',900,0.7,0.12);break;
    case 'bloqueio':noise(t,0.45,'bandpass',420,1.2,0.07);tone(t,0.2,240,180,0.06);break;
    case 'passo':noise(t,0.12*k,'lowpass',600,0.7,0.06);break;
    case 'carta':noise(t,0.22,'highpass',2600,0.8,0.045);noise(t+0.02,0.12,'bandpass',1800,1,0.03);break;
    case 'fichas':for(let i=0;i<4;i++)tone(t+i*0.035+Math.random()*0.01,0.1,2600+Math.random()*900,1900,0.03,'triangle');break;
    case 'aplauso':for(let i=0;i<14;i++)noise(t+i*0.07+Math.random()*0.03,0.25,'bandpass',1500+Math.random()*800,1,0.04);break;
  }
}

