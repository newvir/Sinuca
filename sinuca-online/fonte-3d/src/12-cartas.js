/* ================= MESA DE CARTAS: POKER E 21 ================= */
// Mesa alta redonda ao lado da sinuca. O jogo de cartas é local (você contra os bots / o dealer),
// então dá pra jogar no intervalo sem atrapalhar a sinuca; os outros veem você na mesa e as vitórias grandes no log.
const K=window.CARTAS;
const CT={x:1.75,z:3.35,r:0.62,h:1.02};
const CT_SEATS=[Math.PI/2,Math.PI,-Math.PI/2,0].map(a=>({a,dx:Math.cos(a),dz:Math.sin(a),x:CT.x+Math.cos(a)*0.95,z:CT.z+Math.sin(a)*0.95}));
const ctGroup=new THREE.Group();scene.add(ctGroup);const ctDyn=new THREE.Group();ctGroup.add(ctDyn);
{
  const ft=feltTex.clone();ft.needsUpdate=true;ft.repeat.set(3,3);
  const felt=new THREE.MeshPhysicalMaterial({color:0x0f5a34,roughness:0.92,map:ft,sheen:0.7,sheenRoughness:0.55,sheenColor:new THREE.Color(0x5fae80)});
  const top=cyl(CT.r,CT.r,0.035,felt,CT.x,CT.h-0.0175,CT.z,ctGroup,56);top.castShadow=false;
  const rim=new THREE.Mesh(new THREE.TorusGeometry(CT.r+0.012,0.034,12,56),mat(0x2a120a,0.42));rim.rotation.x=Math.PI/2;rim.position.set(CT.x,CT.h,CT.z);rim.castShadow=true;rim.receiveShadow=true;ctGroup.add(rim);
  cyl(CT.r+0.03,CT.r-0.04,0.08,mat(0x3a1d0c,0.45),CT.x,CT.h-0.075,CT.z,ctGroup,48);
  const metal=mat(0x161210,0.35,{metalness:0.4});
  cyl(0.055,0.075,CT.h-0.11,metal,CT.x,(CT.h-0.11)/2,CT.z,ctGroup,16);cyl(0.3,0.33,0.03,metal,CT.x,0.015,CT.z,ctGroup,32);
  const deco=canvasTex(1024,1024,(g,w,h)=>{g.clearRect(0,0,w,h);g.strokeStyle='rgba(235,215,160,.5)';g.lineWidth=5;g.beginPath();g.arc(w/2,h/2,w*0.44,0,7);g.stroke();
    g.lineWidth=3;g.beginPath();g.arc(w/2,h/2,w*0.25,0,7);g.stroke();
    g.fillStyle='rgba(235,215,160,.55)';g.font='bold 38px Georgia,serif';g.textAlign='center';g.textBaseline='middle';
    const txt='BAR DO DERIVAN  ·  POKER  ·  21  ·  BLACKJACK PAGA 3 PARA 2  ·  DEALER PARA EM 17  ·  ';
    g.save();g.translate(w/2,h/2);for(let i=0;i<txt.length;i++){g.save();g.rotate(i/txt.length*Math.PI*2);g.fillText(txt[i],0,-w*0.385);g.restore()}g.restore()});
  const dm=new THREE.Mesh(new THREE.CircleGeometry(CT.r*0.98,64),new THREE.MeshStandardMaterial({map:deco,transparent:true,roughness:0.9,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1}));
  dm.rotation.x=-Math.PI/2;dm.position.set(CT.x,CT.h+0.0006,CT.z);ctGroup.add(dm);
  // luminária própria da mesa
  const sh=new THREE.Mesh(new THREE.ConeGeometry(0.26,0.2,32,1,true),mat(0x6a1a14,0.5,{side:THREE.DoubleSide}));sh.position.set(CT.x,CT.h+1.02,CT.z);ctGroup.add(sh);
  const bl=new THREE.Mesh(new THREE.SphereGeometry(0.045,12,8),new THREE.MeshBasicMaterial({color:new THREE.Color(0xffe0b0).multiplyScalar(5)}));bl.position.set(CT.x,CT.h+0.96,CT.z);ctGroup.add(bl);
  cyl(0.004,0.004,ROOM.h-(CT.h+1.12),mat(0x111111),CT.x,(ROOM.h+CT.h+1.12)/2,CT.z,ctGroup);
  if(QUAL!=='baixa'){const sp=new THREE.SpotLight(0xffd8a8,9,3.2,0.8,0.6,1.6);sp.position.set(CT.x,CT.h+0.95,CT.z);sp.target.position.set(CT.x,CT.h,CT.z);ctGroup.add(sp,sp.target)}
  collider(CT.x-CT.r-0.05,CT.x+CT.r+0.05,0,CT.h+0.03,CT.z-CT.r-0.05,CT.z+CT.r+0.05);
}
function makeTag(){const c=document.createElement('canvas');c.width=512;c.height=160;const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;
  const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:t,depthTest:false,transparent:true}));sp.scale.set(0.7,0.22,1);sp.renderOrder=998;sp.userData={c,t,key:''};return sp}
function drawTag(sp,l1,l2,col){const key=l1+'|'+l2+'|'+col;if(sp.userData.key===key)return;sp.userData.key=key;const {c,t}=sp.userData,g=c.getContext('2d');g.clearRect(0,0,512,160);
  g.textAlign='center';g.textBaseline='middle';g.lineWidth=8;g.strokeStyle='rgba(0,0,0,.75)';g.font='bold 50px system-ui,Arial';g.strokeText(l1,256,46);g.fillStyle=col||'#fff';g.fillText(l1,256,46);
  if(l2){g.font='bold 38px system-ui,Arial';g.strokeText(l2,256,114);g.fillStyle='#f3e2c0';g.fillText(l2,256,114)}t.needsUpdate=true}
// jogadores da casa (os bots), em pé ao redor da mesa
const CT_BOTS=[];
['#c0392b','#2e86de','#27ae60'].forEach((col,k)=>{const st=CT_SEATS[k+1];let fig=null;
  // sem bonecos em volta: a mesa fica livre (os adversários aparecem só pelo nome quando você senta)
  const tag=makeTag();tag.position.set(st.x,1.45,st.z);tag.visible=false;ctGroup.add(tag);CT_BOTS.push({fig,tag})});
// cartas 3D
const cardGeo=new THREE.PlaneGeometry(0.064,0.089);cardGeo.rotateX(-Math.PI/2);
const cardMats={};
function rrect(g,x,y,w,h,r){g.beginPath();g.moveTo(x+r,y);g.arcTo(x+w,y,x+w,y+h,r);g.arcTo(x+w,y+h,x,y+h,r);g.arcTo(x,y+h,x,y,r);g.arcTo(x,y,x+w,y,r);g.closePath()}
function drawCardFace(g,w,h,c){g.clearRect(0,0,w,h);
  if(c<0){rrect(g,2,2,w-4,h-4,22);g.fillStyle='#f6f1e6';g.fill();rrect(g,14,14,w-28,h-28,14);g.fillStyle='#7a1420';g.fill();
    g.save();g.clip();g.strokeStyle='rgba(255,220,180,.25)';g.lineWidth=3;for(let k=-h;k<w+h;k+=18){g.beginPath();g.moveTo(k,0);g.lineTo(k+h,h);g.stroke();g.beginPath();g.moveTo(k+h,0);g.lineTo(k,h);g.stroke()}g.restore();
    g.strokeStyle='#e8c98a';g.lineWidth=4;rrect(g,26,26,w-52,h-52,10);g.stroke();return}
  const r=K.rankOf(c),su=K.SUITS[K.suitOf(c)],rk=K.RANKS[r],col=K.isRed(c)?'#c0272d':'#151515';
  rrect(g,2,2,w-4,h-4,22);g.fillStyle='#fbf8f1';g.fill();g.strokeStyle='#bdb4a4';g.lineWidth=3;g.stroke();
  g.fillStyle=col;g.textAlign='center';g.textBaseline='middle';
  g.font='bold 60px Georgia,serif';g.fillText(rk,42,48);g.font='50px serif';g.fillText(su,42,102);
  g.save();g.translate(w-42,h-48);g.rotate(Math.PI);g.font='bold 60px Georgia,serif';g.fillText(rk,0,0);g.font='50px serif';g.fillText(su,0,54);g.restore();
  if(r>=9&&r<=11){g.strokeStyle=col;g.lineWidth=3;rrect(g,62,70,w-124,h-140,10);g.stroke();g.font='bold 120px Georgia,serif';g.fillText(rk,w/2,h/2-18);g.font='64px serif';g.fillText(su,w/2,h/2+70)}
  else{g.font=(r===12?'170px':'140px')+' serif';g.fillText(su,w/2,h/2+8)}}
function cardMat(c){const k=c==null||c<0?'b':String(c);if(cardMats[k])return cardMats[k];
  const t=canvasTex(256,356,(g,w,h)=>drawCardFace(g,w,h,k==='b'?-1:c));
  return cardMats[k]=new THREE.MeshStandardMaterial({map:t,roughness:0.45,metalness:0,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2})}
const chipGeo=new THREE.CylinderGeometry(0.019,0.019,0.0036,18);
const CHIP_DEN=[[500,0x6a2a8a],[100,0x151515],[25,0x1d8a4a],[5,0xc0272d],[1,0xeeeeee]];
const chipMats=CHIP_DEN.map(d=>mat(d[1],0.45));
const dealerBtn=new THREE.Mesh(new THREE.CylinderGeometry(0.022,0.022,0.006,24),mat(0xf4f0e6,0.4));
function chipStack(x,z,amount,parent,dirx,dirz){let a=Math.round(amount);if(a<=0)return;let col=0;dirx=dirx==null?1:dirx;dirz=dirz||0;
  for(let d=0;d<CHIP_DEN.length&&col<5;d++){let cnt=Math.floor(a/CHIP_DEN[d][0]);a-=cnt*CHIP_DEN[d][0];cnt=Math.min(cnt,14);if(!cnt)continue;
    for(let k=0;k<cnt;k++){const m=new THREE.Mesh(chipGeo,chipMats[d]);m.position.set(x+dirx*col*0.041,CT.h+0.0019+k*0.0037,z+dirz*col*0.041);m.rotation.y=k*1.7;m.castShadow=Q.shadow>0;parent.add(m);ctDynN++}col++}}
function placeCard(c,x,z,rot,lift){const m=new THREE.Mesh(cardGeo,cardMat(c));m.position.set(x,CT.h+0.0012+(lift||0),z);m.rotation.y=rot||0;m.receiveShadow=true;ctDyn.add(m);ctDynN++;return m}
let ctDynN=0;
function rebuildCards(){
  ctDyn.clear();ctDynN=0;
  if(cardGame==='poker'&&pk&&pk.handNo>0){const v=pk.view();
    v.board.forEach((c,k)=>placeCard(c,CT.x-0.152+k*0.076,CT.z-0.03,0));
    const bets=v.seats.reduce((a,s)=>a+s.bet,0),pot=v.pot-bets;if(pot>0)chipStack(CT.x-0.04,CT.z+0.1,pot,ctDyn);
    v.seats.forEach((s,i)=>{const st=CT_SEATS[i],rot=Math.atan2(st.dx,st.dz),px=st.dz,pz=-st.dx;
      if(s.cards.length&&!s.folded)s.cards.forEach((c,k)=>placeCard(c,CT.x+st.dx*0.38+px*(k-0.5)*0.07,CT.z+st.dz*0.38+pz*(k-0.5)*0.07,rot+(k-0.5)*0.12,k*0.0004));
      chipStack(CT.x+st.dx*0.5+px*0.13,CT.z+st.dz*0.5+pz*0.13,s.stack,ctDyn,px,pz);
      if(s.bet>0)chipStack(CT.x+st.dx*0.26,CT.z+st.dz*0.26,s.bet,ctDyn,px,pz);
      if(v.dealer===i){const b=dealerBtn.clone();b.position.set(CT.x+st.dx*0.44-px*0.14,CT.h+0.003,CT.z+st.dz*0.44-pz*0.14);ctDyn.add(b)}});
  }
  if(cardGame==='bj'&&bj&&bj.hands.length){const v=bj.view(),n=v.dealer.length;
    v.dealer.forEach((c,k)=>placeCard(c,CT.x-0.04*(n-1)+k*0.08,CT.z-0.28,0));
    v.hands.forEach((hd,j)=>{const hx=CT.x+(j-(v.hands.length-1)/2)*0.24;hd.cards.forEach((c,k)=>placeCard(c,hx-0.02+k*0.022,CT.z+0.26-k*0.014,0,k*0.0004));chipStack(hx-0.02,CT.z+0.43,hd.bet,ctDyn)});
  }
}
// estado
