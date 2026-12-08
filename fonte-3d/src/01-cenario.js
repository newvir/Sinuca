/* ================= SALA ================= */
const woodTex=canvasTex(1024,1024,(g,w,h)=>{ // tábuas com veios, nós e frestas
  const rows=8,ph=h/rows;g.fillStyle='#24150b';g.fillRect(0,0,w,h);
  const plank=(x,y,len,i)=>{const L=13+Math.random()*7,hue=20+Math.random()*7;
    const gr=g.createLinearGradient(0,y,0,y+ph);gr.addColorStop(0,'hsl('+hue+',46%,'+(L+2)+'%)');gr.addColorStop(1,'hsl('+hue+',46%,'+(L-2)+'%)');
    g.save();g.beginPath();g.rect(x,y+1,len-2,ph-3);g.clip();g.fillStyle=gr;g.fillRect(x,y,len,ph);
    for(let k=0;k<55;k++){const yy=y+Math.random()*ph,amp=1+Math.random()*4,f=0.004+Math.random()*0.01,ph0=Math.random()*9;
      g.strokeStyle=Math.random()<0.75?'rgba(15,7,2,'+(0.06+Math.random()*0.14)+')':'rgba(255,210,160,'+(0.03+Math.random()*0.05)+')';g.lineWidth=0.6+Math.random()*1.6;
      g.beginPath();for(let xx=x;xx<=x+len;xx+=12){const yv=yy+Math.sin(xx*f+ph0)*amp;xx===x?g.moveTo(xx,yv):g.lineTo(xx,yv)}g.stroke()}
    if(Math.random()<0.35){const kx=x+Math.random()*len,ky=y+ph*(0.3+Math.random()*0.4),r=4+Math.random()*7;
      const kg=g.createRadialGradient(kx,ky,0,kx,ky,r*2.2);kg.addColorStop(0,'rgba(10,4,1,.75)');kg.addColorStop(0.4,'rgba(30,14,5,.35)');kg.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=kg;g.beginPath();g.ellipse(kx,ky,r*2.6,r*1.3,0,0,7);g.fill()}
    g.restore()};
  for(let i=0;i<rows;i++){const y=i*ph;let x=-Math.random()*w*0.6;
    while(x<w){const len=w*(0.32+Math.random()*0.4);plank(x,y,len,i);if(x+len>w)plank(x-w,y,len,i);if(x<0)plank(x+w,y,len,i);x+=len}}
},[5,4]);
const floor=new THREE.Mesh(new THREE.PlaneGeometry(ROOM.x*2,ROOM.z*2),mat(0xffffff,0.62,{map:woodTex}));floor.rotation.x=-Math.PI/2;floor.receiveShadow=true;scene.add(floor);
const wallTex=canvasTex(512,512,(g,w,h)=>{ // papel de parede listrado com arabescos
  g.fillStyle='#3a1511';g.fillRect(0,0,w,h);
  for(let x=0;x<w;x+=64){g.fillStyle='rgba(95,32,24,.55)';g.fillRect(x,0,26,h);g.fillStyle='rgba(200,150,90,.08)';g.fillRect(x+30,0,2,h);g.fillRect(x+60,0,2,h)}
  g.strokeStyle='rgba(205,150,95,.13)';g.lineWidth=2;
  for(let y=0;y<h+64;y+=64)for(let x=45;x<w;x+=64){const yy=y+((x/64|0)%2)*32;g.beginPath();g.moveTo(x,yy-14);g.quadraticCurveTo(x+9,yy,x,yy+14);g.quadraticCurveTo(x-9,yy,x,yy-14);g.stroke();
    g.beginPath();g.arc(x,yy-18,2.2,0,7);g.arc(x,yy+18,2.2,0,7);g.stroke()}
  for(let i=0;i<1400;i++){g.fillStyle='rgba(0,0,0,'+Math.random()*0.07+')';g.fillRect(Math.random()*w,Math.random()*h,2,2)}
  const vg=g.createLinearGradient(0,0,0,h);vg.addColorStop(0,'rgba(0,0,0,.25)');vg.addColorStop(0.15,'rgba(0,0,0,0)');g.fillStyle=vg;g.fillRect(0,0,w,h)},[10,3]);
const wallMat=mat(0xffffff,0.9,{map:wallTex}),wainMat=mat(0x2a170c,0.6);
/* parede esquerda tem a porta da academia (ringue de boxe) entre z=0.25 e z=1.65 */
const WDOOR={z0:0.25,z1:1.65,h:2.3};
function wallPiece(w,h,x,y,z,ry,full){const ge=new THREE.PlaneGeometry(w,h);const uv=ge.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*w/full,(uv.getY(i)*h+(y-h/2))/ROOM.h);
  const wl=new THREE.Mesh(ge,wallMat);wl.position.set(x,y,z);wl.rotation.y=ry;wl.receiveShadow=true;scene.add(wl)}
for(const [w,x,z,ry] of [[ROOM.x*2,0,-ROOM.z,0],[ROOM.x*2,0,ROOM.z,Math.PI],[ROOM.z*2,-ROOM.x,0,Math.PI/2],[ROOM.z*2,ROOM.x,0,-Math.PI/2]]){
  const left=x<0&&Math.abs(ry-Math.PI/2)<0.01;
  if(!left){const wl=new THREE.Mesh(new THREE.PlaneGeometry(w,ROOM.h),wallMat);wl.position.set(x,ROOM.h/2,z);wl.rotation.y=ry;wl.receiveShadow=true;scene.add(wl);
    const wn=box(w,1.0,0.04,wainMat,0,0.5,0,null);wn.position.set(x+Math.sin(ry)*0.02,0.5,z+Math.cos(ry)*0.02);wn.rotation.y=ry;scene.add(wn);continue}
  const a=WDOOR.z0+ROOM.z,b=ROOM.z-WDOOR.z1; // pedaços: antes da porta, depois da porta e em cima dela
  wallPiece(a,ROOM.h,x,ROOM.h/2,-ROOM.z+a/2,ry,w);wallPiece(b,ROOM.h,x,ROOM.h/2,WDOOR.z1+b/2,ry,w);wallPiece(WDOOR.z1-WDOOR.z0,ROOM.h-WDOOR.h,x,(ROOM.h+WDOOR.h)/2,(WDOOR.z0+WDOOR.z1)/2,ry,w);
  for(const [L,zc] of [[a,-ROOM.z+a/2],[b,WDOOR.z1+b/2]]){const wn=box(L,1.0,0.04,wainMat,0,0.5,0,null);wn.position.set(x+0.02,0.5,zc);wn.rotation.y=ry;scene.add(wn)}
}
const ceil=new THREE.Mesh(new THREE.PlaneGeometry(ROOM.x*2,ROOM.z*2),mat(0x140c08,1));ceil.rotation.x=Math.PI/2;ceil.position.y=ROOM.h;scene.add(ceil);
// balcão do bar
const COLLIDERS=[],procShelf=[],procSide=[]; // caixas para jogador e objetos
function collider(minx,maxx,miny,maxy,minz,maxz){COLLIDERS.push({minx,maxx,miny,maxy,minz,maxz})}
{const barMat=mat(0x4a2a16,0.45),topMat=mat(0x24130a,0.3);
  box(5,1.05,0.6,barMat,0,0.525,-3.75,scene);box(5.1,0.05,0.7,topMat,0,1.075,-3.75,scene);collider(-2.55,2.55,0,1.1,-4.1,-3.4);
  for(let s=0;s<3;s++)procShelf.push(box(4.6,0.03,0.25,topMat,0,1.35+s*0.45,-4.45,scene));
  const bc=[0x2f6b2f,0x6b3b1f,0x8a8a2a,0x2a2a6b,0x7a1f1f,0xdddddd];
  {const im=new THREE.InstancedMesh(new THREE.CylinderGeometry(0.03,0.03,1,10),mat(0xffffff,0.2,{transparent:true,opacity:0.88}),42),M4=new THREE.Matrix4(),col=new THREE.Color();let k=0;
    for(let s=0;s<3;s++)for(let i=0;i<14;i++){M4.makeScale(1,0.2+((i+s)%3)*0.04,1);M4.setPosition(-2.1+i*0.32,1.47+s*0.45,-4.45);im.setMatrixAt(k,M4);im.setColorAt(k,col.setHex(bc[(i*7+s*3)%bc.length]));k++}
    im.receiveShadow=true;scene.add(im);procShelf.push(im)}
}
// dardos e quadros
{
  const pics=[[-3.5,1.9,-ROOM.z+0.03,0],[-ROOM.x+0.03,1.9,-2.7,Math.PI/2],[ROOM.x-0.03,1.9,-1,-Math.PI/2],[1.5,1.9,ROOM.z-0.03,Math.PI]];
  pics.forEach(([x,y,z,ry],i)=>{const f=box(0.9,0.65,0.04,mat(0x2a1708,0.5),x,y,z,scene,false);f.rotation.y=ry;
    const art=new THREE.Mesh(new THREE.PlaneGeometry(0.78,0.53),new THREE.MeshStandardMaterial({roughness:0.9,map:canvasTex(256,180,(g,w,h)=>{const hue=[20,200,90,330][i];
      const gr=g.createLinearGradient(0,0,w,h);gr.addColorStop(0,'hsl('+hue+',35%,30%)');gr.addColorStop(1,'hsl('+(hue+40)+',30%,12%)');g.fillStyle=gr;g.fillRect(0,0,w,h);
      for(let k=0;k<6;k++){g.fillStyle='hsla('+(hue+k*25)+',45%,'+(25+k*6)+'%,.6)';g.beginPath();g.arc(Math.random()*w,Math.random()*h,15+Math.random()*40,0,7);g.fill()}})}));
    art.position.set(x+Math.sin(ry)*0.025,y,z+Math.cos(ry)*0.025);art.rotation.y=ry;scene.add(art)});
  // suporte de tacos
  const rk=box(0.6,1.2,0.06,mat(0x3a2010,0.6),-1.2,1.3,ROOM.z-0.05,scene);
  for(let i=0;i<5;i++){const c=makeCueMesh(i);c.position.set(-1.45+i*0.12,1.55,ROOM.z-0.1);c.lookAt(-1.45+i*0.12,3,ROOM.z-0.1);scene.add(c)}
}
// mesas redondas com cadeiras
const SIDE_TABLES=[[-4.2,2.9],[4.2,2.9],[-4.3,-1.5],[4.4,0.6]];
for(const [x,z] of SIDE_TABLES){const wm=mat(0x5a3418,0.45);procSide.push(cyl(0.45,0.45,0.04,wm,x,0.76,z,scene,32),cyl(0.04,0.05,0.72,mat(0x1a1a1a,0.4),x,0.38,z,scene),cyl(0.28,0.3,0.03,mat(0x1a1a1a,0.4),x,0.015,z,scene));
  collider(x-0.45,x+0.45,0,0.78,z-0.45,z+0.45);COLLIDERS[COLLIDERS.length-1].side=true;
  for(const a of [0.5,2.4,4.2]){const cx=x+Math.cos(a)*0.78,cz=z+Math.sin(a)*0.78;const ch=new THREE.Group();
    box(0.42,0.04,0.42,wm,0,0.46,0,ch);for(const [lx,lz] of [[-.18,-.18],[.18,-.18],[-.18,.18],[.18,.18]])box(0.03,0.46,0.03,mat(0x1a1a1a,0.5),lx,0.23,lz,ch);
    box(0.42,0.45,0.03,wm,0,0.7,0.2,ch);ch.position.set(cx,0,cz);ch.rotation.y=-a+Math.PI/2+Math.PI;scene.add(ch);procSide.push(ch)}}

/* ================= ALVO DE DARDOS ================= */
const BOARD={x:4.45,y:1.73,z:-ROOM.z+0.045,r:0.225},OCHE_Z=BOARD.z+2.37;
const DART_ORDER=[20,1,18,4,13,6,10,15,2,17,3,19,7,16,8,11,14,9,12,5];
function drawBoard(g,S){const c=S/2,k=(S/2)/225,rad=d=>d*Math.PI/180;
  const ring=(r1,r2,a1,a2,col)=>{g.beginPath();g.arc(c,c,r2*k,a1,a2);g.arc(c,c,r1*k,a2,a1,true);g.closePath();g.fillStyle=col;g.fill()};
  g.fillStyle='#111';g.beginPath();g.arc(c,c,225*k,0,7);g.fill();
  for(let i=0;i<20;i++){const a0=rad(-90+i*18-9),a1=rad(-90+i*18+9),dark=i%2===0;
    ring(15.9,99,a0,a1,dark?'#151515':'#efe3c3');ring(107,162,a0,a1,dark?'#151515':'#efe3c3');
    ring(99,107,a0,a1,dark?'#c8202a':'#1d8a3e');ring(162,170,a0,a1,dark?'#c8202a':'#1d8a3e');
    const am=rad(-90+i*18);g.fillStyle='#f2f2f2';g.font='bold '+Math.round(28*k)+'px Arial';g.textAlign='center';g.textBaseline='middle';g.fillText(String(DART_ORDER[i]),c+Math.cos(am)*197*k,c+Math.sin(am)*197*k)}
  ring(6.35,15.9,0,Math.PI*2,'#1d8a3e');g.fillStyle='#c8202a';g.beginPath();g.arc(c,c,6.35*k,0,7);g.fill();
  g.strokeStyle='rgba(210,210,210,.7)';g.lineWidth=Math.max(1,1.2*k);
  for(const r of [6.35,15.9,99,107,162,170]){g.beginPath();g.arc(c,c,r*k,0,7);g.stroke()}
  for(let i=0;i<20;i++){const a=rad(-90+i*18-9);g.beginPath();g.moveTo(c+Math.cos(a)*15.9*k,c+Math.sin(a)*15.9*k);g.lineTo(c+Math.cos(a)*170*k,c+Math.sin(a)*170*k);g.stroke()}
}
const boardCanvas=document.createElement('canvas');boardCanvas.width=boardCanvas.height=Q.seg[0]>=24?1024:512;drawBoard(boardCanvas.getContext('2d'),boardCanvas.width);
{const t=new THREE.CanvasTexture(boardCanvas);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;
  const bm=new THREE.Mesh(new THREE.CircleGeometry(BOARD.r,64),mat(0xffffff,0.85,{map:t}));bm.position.set(BOARD.x,BOARD.y,BOARD.z);scene.add(bm);
  box(0.62,0.62,0.04,mat(0x2a1708,0.5),BOARD.x,BOARD.y,BOARD.z-0.025,scene,false);
  box(0.6,0.006,0.04,mat(0xb0b0b0,0.3,{metalness:0.6}),BOARD.x,0.003,OCHE_Z,scene,false);
  const bl=new THREE.SpotLight(0xffe8c8,5,5,0.95,0.8,1.6);bl.position.set(BOARD.x,BOARD.y+0.9,BOARD.z+1.1);bl.target.position.set(BOARD.x,BOARD.y,BOARD.z);scene.add(bl,bl.target);}
function dartScore(dx,dy){const r=Math.hypot(dx,dy)*1000;
  if(r<=6.35)return {pts:50,label:'Mosca (50)'};if(r<=15.9)return {pts:25,label:'Bull (25)'};if(r>170)return {pts:0,label:'Fora'};
  const deg=(Math.atan2(dx,dy)*180/Math.PI+360+9)%360,n=DART_ORDER[Math.floor(deg/18)%20];
  if(r>=99&&r<=107)return {pts:n*3,label:'T'+n+' ('+n*3+')'};if(r>=162)return {pts:n*2,label:'D'+n+' ('+n*2+')'};return {pts:n,label:String(n)}}

/* ================= ESPELHO ================= */
const MIRROR={x:ROOM.x-0.035,y:1.62,z:0.75,w:1.8,h:1.25};let mirror=null;
const mirrorBack=new THREE.Mesh(new THREE.PlaneGeometry(MIRROR.w,MIRROR.h),mat(0x1e262c,0.12,{metalness:0.7}));mirrorBack.position.set(MIRROR.x,MIRROR.y,MIRROR.z);mirrorBack.rotation.y=-Math.PI/2;scene.add(mirrorBack);
{const fm=mat(0x3a2010,0.45),t=0.07;
  box(0.05,t,MIRROR.w+2*t,fm,MIRROR.x+0.01,MIRROR.y+MIRROR.h/2+t/2,MIRROR.z,scene,false);box(0.05,t,MIRROR.w+2*t,fm,MIRROR.x+0.01,MIRROR.y-MIRROR.h/2-t/2,MIRROR.z,scene,false);
  box(0.05,MIRROR.h,t,fm,MIRROR.x+0.01,MIRROR.y,MIRROR.z-MIRROR.w/2-t/2,scene,false);box(0.05,MIRROR.h,t,fm,MIRROR.x+0.01,MIRROR.y,MIRROR.z+MIRROR.w/2+t/2,scene,false)}
function setMirror(on){cfg.mirror=!!on;localStorage.setItem('s3d_mirror',on?'1':'0');
  if(on&&!mirror){try{const sc=QUAL==='alta'?0.6:0.4;mirror=new Reflector(new THREE.PlaneGeometry(MIRROR.w,MIRROR.h),{textureWidth:Math.round(window.innerWidth*Q.pr*sc),textureHeight:Math.round(window.innerHeight*Q.pr*sc),color:0xb0b4b8,clipBias:0.003});
    /* nomes flutuantes não aparecem no espelho (ficavam ao contrário e enormes) */
    {const ob=mirror.onBeforeRender;mirror.onBeforeRender=function(...a){const h=[];scene.traverse(o=>{if(o.isSprite&&o.visible){o.visible=false;h.push(o)}});try{ob.apply(this,a)}finally{for(const o of h)o.visible=true}}}
    mirror.position.set(MIRROR.x-0.002,MIRROR.y,MIRROR.z);mirror.rotation.y=-Math.PI/2;if(mirror.camera&&mirror.camera.layers)mirror.camera.layers.enable(1);scene.add(mirror)}catch(e){console.warn('espelho',e);mirror=null}}
  if(mirror)mirror.visible=cfg.mirror;mirrorBack.visible=!(cfg.mirror&&mirror)}

