/* ================= MESA ================= */
const tableGroup=new THREE.Group();scene.add(tableGroup);
const feltTex=canvasTex(512,512,(g,w,h)=>{const id=g.createImageData(w,h),d=id.data;for(let i=0;i<d.length;i+=4){const v=168+Math.random()*26|0;d[i]=d[i+1]=d[i+2]=v;d[i+3]=255}g.putImageData(id,0,0);
  g.globalAlpha=0.05;for(let k=0;k<900;k++){g.strokeStyle=Math.random()<0.5?'#000':'#fff';const x=Math.random()*w,y=Math.random()*h;g.beginPath();g.moveTo(x,y);g.lineTo(x+6+Math.random()*10,y+Math.random()*2);g.stroke()}g.globalAlpha=1},[6,3]);
const WHITE=new THREE.Color(0xffffff);
const feltMat=new THREE.MeshPhysicalMaterial({color:FELTS.cinza,roughness:0.93,metalness:0,map:feltTex,sheen:0.12,sheenRoughness:0.6,sheenColor:new THREE.Color(FELTS.cinza).multiplyScalar(0.6)}),cushMat=mat(FELTS.cinza,0.9),woodMat=mat(0x4a2210,0.4),blackMat=new THREE.MeshBasicMaterial({color:0x020202});
function pocketW(p){const w=t2w(p.x,p.y),side=Math.abs(w.x)<0.2;return side?{x:w.x,z:w.z+Math.sign(w.z)*0.02}:{x:w.x+Math.sign(w.x)*0.023,z:w.z+Math.sign(w.z)*0.023}}
function setFelt(name){const c=FELTS[name]||FELTS.azul;feltMat.color.setHex(c);feltMat.sheenColor.setHex(c).multiplyScalar(0.6);cushMat.color.setHex(c).multiplyScalar(0.82)}
{ // pano por cima do modelo, cobrindo marcas e vãos, com recorte nas caçapas
  const A=TW/2+0.022,B=TD/2+0.022,pk=C.POCKETS.map((p,i)=>{const w=pocketW(p);return {x:w.x,z:w.z,r:0.07}});
  const sh=new THREE.Shape();const pts=[];
  // contorno: cada canto e cada meio de lado vira um arco "mordido" pela caçapa
  const arc=(c,from,to)=>{let a0=Math.atan2(from[1]-c.z,from[0]-c.x),a1=Math.atan2(to[1]-c.z,to[0]-c.x);while(a1<a0)a1+=Math.PI*2;
    if(a1-a0>Math.PI){[a0,a1]=[a1,a0+Math.PI*2]}for(let k=0;k<=12;k++){const a=a0+(a1-a0)*k/12;pts.push([c.x+Math.cos(a)*c.r,c.z+Math.sin(a)*c.r])}};
  const ex=(c,edgeZ)=>Math.sqrt(Math.max(0,c.r*c.r-(edgeZ-c.z)**2)),ez=(c,edgeX)=>Math.sqrt(Math.max(0,c.r*c.r-(edgeX-c.x)**2));
  const [TL,TM,TR,BL,BM,BRk]=[pk[0],pk[1],pk[2],pk[3],pk[4],pk[5]];
  arc(TL,[-A,TL.z+ez(TL,-A)],[TL.x+ex(TL,-B),-B]);
  arc(TM,[TM.x-ex(TM,-B),-B],[TM.x+ex(TM,-B),-B]);
  arc(TR,[TR.x-ex(TR,-B),-B],[A,TR.z+ez(TR,A)]);
  arc(BRk,[A,BRk.z-ez(BRk,A)],[BRk.x-ex(BRk,B),B]);
  arc(BM,[BM.x+ex(BM,B),B],[BM.x-ex(BM,B),B]);
  arc(BL,[BL.x+ex(BL,B),B],[-A,BL.z-ez(BL,-A)]);
  sh.moveTo(pts[0][0],-pts[0][1]);for(const q of pts.slice(1))sh.lineTo(q[0],-q[1]);sh.closePath();
  const g=new THREE.ShapeGeometry(sh,4);const uv=g.attributes.uv,ps=g.attributes.position;for(let i=0;i<uv.count;i++)uv.setXY(i,(ps.getX(i)+A)/(2*A),(ps.getY(i)+B)/(2*B));
  /* fundo de pano por baixo das tabelas: tapa as frestinhas do modelo da mesa (aparecia a madeira vermelha como uma barrinha perto das bolas) */
  {const bk=new THREE.Mesh(new THREE.PlaneGeometry(TW+2*CUSH+0.01,TD+2*CUSH+0.01),feltMat);bk.rotation.x=-Math.PI/2;bk.position.y=TOP-0.0015;scene.add(bk);}
  const felt=new THREE.Mesh(g,feltMat);felt.rotation.x=-Math.PI/2;felt.position.y=TOP+0.0035;felt.receiveShadow=true;scene.add(felt);
  // boca das caçapas: tubo escuro + fundo, esconde as frestas do modelo
  const linerM=new THREE.MeshBasicMaterial({color:0x0a0806,side:THREE.DoubleSide});
  for(const c of pk){const tube=new THREE.Mesh(new THREE.CylinderGeometry(c.r,c.r*0.92,0.05,20,1,true),linerM);tube.position.set(c.x,TOP-0.024,c.z);scene.add(tube);
    const bot=new THREE.Mesh(new THREE.CircleGeometry(c.r*0.93,20),linerM);bot.rotation.x=-Math.PI/2;bot.position.set(c.x,TOP-0.048,c.z);scene.add(bot);
}
}
box(TW+2*CUSH+0.02,0.03,TD+2*CUSH+0.02,feltMat,0,TOP-0.015,0,tableGroup).castShadow=false;
// tabelas (borrachas) seguindo os segmentos da física
for(const s of [[34,0,450-22,0,0,-1],[450+22,0,900-34,0,0,-1],[34,450,450-22,450,0,1],[450+22,450,900-34,450,0,1],[0,34,0,450-34,-1,0],[900,34,900,450-34,1,0]]){
  const a=t2w(s[0],s[1]),b=t2w(s[2],s[3]),len=Math.hypot(b.x-a.x,b.z-a.z);
  const m=box(s[4]?CUSH:len,0.04,s[4]?len:CUSH,cushMat,(a.x+b.x)/2+s[4]*CUSH/2,TOP+0.02,(a.z+b.z)/2+s[5]*CUSH/2,tableGroup)}
box(TW+2*(CUSH+RAILW),0.05,RAILW,woodMat,0,TOP+0.02,-(TD/2+CUSH+RAILW/2),tableGroup);
box(TW+2*(CUSH+RAILW),0.05,RAILW,woodMat,0,TOP+0.02,(TD/2+CUSH+RAILW/2),tableGroup);
box(RAILW,0.05,TD+2*CUSH,woodMat,-(TW/2+CUSH+RAILW/2),TOP+0.02,0,tableGroup);
box(RAILW,0.05,TD+2*CUSH,woodMat,(TW/2+CUSH+RAILW/2),TOP+0.02,0,tableGroup);
box(TW+2*(CUSH+RAILW),0.22,TD+2*(CUSH+RAILW),woodMat,0,TOP-0.13,0,tableGroup);
for(const sx of [-1,1])for(const sz of [-1,1])box(0.16,TOP-0.24,0.16,woodMat,sx*(TW/2-0.05),(TOP-0.24)/2,sz*(TD/2-0.02),tableGroup);
collider(-TW/2-CUSH,TW/2+CUSH,0,TOP,-TD/2-CUSH,TD/2+CUSH);
collider(-OUT_L,OUT_L,0,TOP+0.045,-OUT_W,-TD/2-CUSH);collider(-OUT_L,OUT_L,0,TOP+0.045,TD/2+CUSH,OUT_W);
collider(-OUT_L,-TW/2-CUSH,0,TOP+0.045,-OUT_W,OUT_W);collider(TW/2+CUSH,OUT_L,0,TOP+0.045,-OUT_W,OUT_W);
C.POCKETS.forEach((p,i)=>{const w=t2w(p.x,p.y),side=i===1||i===4;
  const pk=new THREE.Mesh(new THREE.CylinderGeometry(side?0.058:0.066,side?0.055:0.062,0.2,24),blackMat);pk.position.set(w.x,TOP-0.055,w.z);tableGroup.add(pk)});
const diaMat=new THREE.MeshBasicMaterial({color:0xe8dcc0});
for(let i=1;i<8;i++){if(i===4)continue;for(const sz of [-1,1]){const d=new THREE.Mesh(new THREE.BoxGeometry(0.012,0.002,0.012),diaMat);d.position.set(-TW/2+TW*i/8,TOP+0.046,sz*(TD/2+CUSH+RAILW/2));d.rotation.y=Math.PI/4;tableGroup.add(d)}}
for(let i=1;i<4;i++)for(const sx of [-1,1]){const d=new THREE.Mesh(new THREE.BoxGeometry(0.012,0.002,0.012),diaMat);d.position.set(sx*(TW/2+CUSH+RAILW/2),TOP+0.046,-TD/2+TD*i/4);d.rotation.y=Math.PI/4;tableGroup.add(d)}
{const hl=new THREE.Mesh(new THREE.PlaneGeometry(0.004,TD),new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:0.35}));hl.rotation.x=-Math.PI/2;const h=t2w(C.HEAD_X,225);hl.position.set(h.x,TOP+0.0008,0);tableGroup.add(hl)}

/* ================= BOLAS ================= */
const ballGeo=new THREE.SphereGeometry(BR,Q.seg[0],Q.seg[1]);
const ballMeshes={},ballBlobs={};
// sombra de contato (funciona até no Baixa, onde não há mapa de sombras)
const blobTex=canvasTex(128,128,(g,w,h)=>{const gr=g.createRadialGradient(64,64,0,64,64,64);gr.addColorStop(0,'rgba(0,0,0,.9)');gr.addColorStop(0.3,'rgba(0,0,0,.55)');gr.addColorStop(0.65,'rgba(0,0,0,.15)');gr.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=gr;g.fillRect(0,0,w,h)});
const blobGeo=new THREE.PlaneGeometry(BR*3.3,BR*3.3);blobGeo.rotateX(-Math.PI/2);
const blobMat=new THREE.MeshBasicMaterial({map:blobTex,transparent:true,depthWrite:false,opacity:Q.shadow?0.28:0.6,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2});
for(let n=0;n<=15;n++){
  const tex=canvasTex(QUAL==='baixa'?512:1024,QUAL==='baixa'?256:512,(g,w,h)=>{const col=BALLCOL[n<=8?n:n-8];
    g.fillStyle=(n===0||n>8)?BALLCOL[0]:col;g.fillRect(0,0,w,h);
    if(n>8){g.fillStyle=col;g.fillRect(0,h*0.28,w,h*0.44)}
    const K=w/1024;if(n>0)for(const cx of [w*0.25,w*0.75]){g.fillStyle='#fbfaf5';g.beginPath();g.ellipse(cx,h/2,80*K,76*K,0,0,7);g.fill();g.fillStyle='#111';g.font='bold '+Math.round((n>9?80:92)*K)+'px Arial';g.textAlign='center';g.textBaseline='middle';g.fillText(String(n),cx,h/2+5*K);
      if(n===6||n===9){g.fillRect(cx-26*K,h/2+50*K,52*K,7*K)}}
    if(n===0)for(const cx of [w*0.25,w*0.75]){g.fillStyle='#c8262b';g.beginPath();g.arc(cx,h/2,14*w/1024,0,7);g.fill()}});
  const m=new THREE.Mesh(ballGeo,new THREE.MeshPhysicalMaterial({map:tex,roughness:0.18,clearcoat:1,clearcoatRoughness:0.06}));
  m.castShadow=Q.shadow>0;m.visible=false;m.userData.last=null;scene.add(m);ballMeshes[n]=m;
  const sh=new THREE.Mesh(blobGeo,blobMat);sh.visible=false;sh.renderOrder=1;scene.add(sh);ballBlobs[n]=sh;
}
/* bolas da sinuca brasileira (21..27): lisas, sem listra, número pequeno com o valor */
const BRCOL={21:'#c3141c',22:'#f2c512',23:'#11804a',24:'#6a3a1c',25:'#1b4fc6',26:'#f07ca8',27:'#121212'};
for(let n=21;n<=27;n++){
  const tex=canvasTex(QUAL==='baixa'?512:1024,QUAL==='baixa'?256:512,(g,w,h)=>{g.fillStyle=BRCOL[n];g.fillRect(0,0,w,h);const K=w/1024;
    for(const cx of [w*0.25,w*0.75]){g.fillStyle='rgba(255,255,255,.9)';g.beginPath();g.ellipse(cx,h/2,34*K,32*K,0,0,7);g.fill();g.fillStyle='#111';g.font='bold '+Math.round(44*K)+'px Arial';g.textAlign='center';g.textBaseline='middle';g.fillText(String(n-20),cx,h/2+3*K)}});
  const m=new THREE.Mesh(ballGeo,new THREE.MeshPhysicalMaterial({map:tex,roughness:0.16,clearcoat:1,clearcoatRoughness:0.05}));
  m.castShadow=Q.shadow>0;m.visible=false;m.userData.last=null;scene.add(m);ballMeshes[n]=m;
  const sh=new THREE.Mesh(blobGeo,blobMat);sh.visible=false;sh.renderOrder=1;scene.add(sh);ballBlobs[n]=sh;
}
const drops={};
const _ax=new THREE.Vector3(),_q=new THREE.Quaternion();
const ballPrev={};
function updateBalls(now){
  for(const k in ballMeshes)ballMeshes[k].userData.seen=false;
  if(!S){for(const k in ballBlobs)ballBlobs[k].visible=false;return}
  for(const b of (RP.play&&RP.view.length?RP.view:S.balls)){const m=ballMeshes[b.n];if(!m)continue;m.userData.seen=true;
    const d=drops[b.n];
    if(d){const k=(now-d.t0)/480;if(k>=1){delete drops[b.n];m.visible=false;m.userData.last=null;continue}
      const e=Math.min(1,k*1.8),x=d.fx+(d.tx-d.fx)*e,z=d.fz+(d.tz-d.fz)*e,y=BALLY-Math.max(0,k-0.25)*0.25;m.position.set(x,y,z);m.visible=true;continue}
    if(b.in){m.visible=false;m.userData.last=null;continue}
    /* desenha entre o passo anterior e o atual da física (60 Hz): liso em monitor de 120/144 Hz */
    const pv=ballPrev[b.n],al=moving&&pv?Math.min(1,acc/STEP):1;const w=t2w(pv?pv[0]+(b.x-pv[0])*al:b.x,pv?pv[1]+(b.y-pv[1])*al:b.y);m.visible=true;
    const last=m.userData.last;
    if(last){const dx=w.x-last.x,dz=w.z-last.z,dist=Math.hypot(dx,dz);
      if(dist>1e-6&&dist<0.3){_ax.set(dz,0,-dx).normalize();_q.setFromAxisAngle(_ax,dist/BR);m.quaternion.premultiply(_q)}}
    m.position.set(w.x,BALLY,w.z);m.userData.last={x:w.x,z:w.z};
  }
  for(const k in ballMeshes)if(!ballMeshes[k].userData.seen)ballMeshes[k].visible=false;
  for(const k in ballMeshes){const m=ballMeshes[k],sh=ballBlobs[k];sh.visible=m.visible&&!drops[k];if(sh.visible)sh.position.set(m.position.x,TOP+0.0015,m.position.z)}
}

/* ================= TACO ================= */
function makeCueMesh(style){
  const g=new THREE.Group();
  if(cueTpl){const m=cueTpl.clone();m.traverse(o=>{if(o.isMesh)o.castShadow=Q.shadow>0});
    const inner=new THREE.Group();inner.add(m);inner.rotation.y=-Math.PI/2;inner.scale.setScalar(0.97);inner.position.z=-0.754*0.97;g.add(inner);return g}
  const shaft=new THREE.CylinderGeometry(0.011,0.0065,1.0,12);shaft.rotateX(-Math.PI/2);shaft.translate(0,0,-0.512);
  const butt=new THREE.CylinderGeometry(0.0155,0.011,0.45,12);butt.rotateX(-Math.PI/2);butt.translate(0,0,-1.237);
  const tip=new THREE.CylinderGeometry(0.0066,0.0066,0.012,10);tip.rotateX(-Math.PI/2);tip.translate(0,0,-0.006);
  const fer=new THREE.CylinderGeometry(0.0068,0.0068,0.02,10);fer.rotateX(-Math.PI/2);fer.translate(0,0,-0.022);
  const buttCols=[0x2a1206,0x5b1010,0x10203a,0x1a3a1a,0x111111,0x4a3a10];
  [[shaft,mat(0xe6c38a,0.4)],[butt,mat(buttCols[(style||0)%buttCols.length],0.35)],[tip,mat(0x3d7be0,0.8)],[fer,mat(0xf4f0e6,0.4)]].forEach(([geo,m])=>{const o=new THREE.Mesh(geo,m);o.castShadow=true;g.add(o)});
  return g;
}
let myCue=makeCueMesh(0);myCue.visible=false;scene.add(myCue);
// guia
const guideMat=new THREE.LineBasicMaterial({color:0xffffff,transparent:true,opacity:0.7});
const guideGeo=new THREE.BufferGeometry();guideGeo.setAttribute('position',new THREE.BufferAttribute(new Float32Array(18),3));const guideArr=new Float32Array(18);
const guideLine=new THREE.LineSegments(guideGeo,guideMat);guideLine.visible=false;guideLine.frustumCulled=false;scene.add(guideLine);
const ghost=new THREE.Mesh(new THREE.RingGeometry(BR*0.8,BR,28),new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:0.85,side:THREE.DoubleSide}));
ghost.rotation.x=-Math.PI/2;ghost.visible=false;scene.add(ghost);
const placeRing=new THREE.Mesh(new THREE.RingGeometry(BR*1.3,BR*1.55,28),new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:0.8,side:THREE.DoubleSide}));
placeRing.rotation.x=-Math.PI/2;placeRing.visible=false;scene.add(placeRing);
const ghostBall=new THREE.Mesh(new THREE.SphereGeometry(BR,20,14),new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:0.16,depthWrite:false}));ghostBall.visible=false;scene.add(ghostBall);
/* linha guia como faixa fina na altura das bolas (geometria comum): a linha "grossa" de tela fazia faixas cinzas e cunhas escuras */
const ribGeo=new THREE.BufferGeometry(),ribPos=new Float32Array(36),ribCol=new Float32Array(36);
ribGeo.setAttribute('position',new THREE.BufferAttribute(ribPos,3));ribGeo.setAttribute('color',new THREE.BufferAttribute(ribCol,3));
ribGeo.setIndex([0,1,2,2,1,3, 4,5,6,6,5,7, 8,9,10,10,9,11]);
for(let k=0;k<12;k++){const c=k<8?1:0.6;ribCol.set([c,c,c],k*3)}
const guideRib=new THREE.Mesh(ribGeo,new THREE.MeshBasicMaterial({vertexColors:true,transparent:true,opacity:0.8,depthWrite:false,side:THREE.DoubleSide}));
guideRib.frustumCulled=false;guideRib.visible=false;guideRib.renderOrder=2;scene.add(guideRib);
function setGuide(arr,vis){ribPos.fill(0);
  for(let k=0;k<3;k++){const o=k*6,ax=arr[o],ay=arr[o+1],az=arr[o+2],bx=arr[o+3],bz=arr[o+5],dx=bx-ax,dz=bz-az,l=Math.hypot(dx,dz);
    if(ay===-5||l<1e-4)continue;if(k>0&&arr[7]===-5)continue;
    // faixa na altura do centro das bolas, sempre virada para a câmera (lado = direção da linha × direção da câmera)
    const hw=(k===0?0.0028:0.002),mx=(ax+bx)/2,mz=(az+bz)/2,cx=camera.position.x-mx,cy=camera.position.y-ay,cz=camera.position.z-mz,ux=dx/l,uz=dz/l;
    let sx=-uz*cy,sy=uz*cx-ux*cz,sz=ux*cy;const sl=Math.hypot(sx,sy,sz)||1;sx*=hw/sl;sy*=hw/sl;sz*=hw/sl;
    ribPos.set([ax+sx,ay+sy,az+sz, ax-sx,ay-sy,az-sz, bx+sx,ay+sy,bz+sz, bx-sx,ay-sy,bz-sz],k*12)}
  ribGeo.attributes.position.needsUpdate=true;guideRib.visible=vis;guideLine.visible=false}
function setGuideOld(arr,vis){if(false){}
  else{guideGeo.attributes.position.array.set(arr);guideGeo.attributes.position.needsUpdate=true;guideLine.visible=vis}}

