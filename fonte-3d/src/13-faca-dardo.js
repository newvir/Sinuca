/* ================= FACA NOS DEDOS (minigame de ritmo) ================= */
const FF={x:3.9,z:0.9,h:0.78};
{ // mesa quadrada com vela e faca
  const g=new THREE.Group();g.position.set(FF.x,0,FF.z);scene.add(g);const wood=mat(0x5a3520,0.75),dark=mat(0x2a180c,0.8);
  box(0.8,0.05,0.8,wood,0,FF.h-0.025,0,g);for(const [x,z] of [[-0.34,-0.34],[0.34,-0.34],[-0.34,0.34],[0.34,0.34]])box(0.05,FF.h-0.05,0.05,dark,x,(FF.h-0.05)/2,z,g);
  cyl(0.035,0.04,0.012,mat(0x8a7a60,0.4,{metalness:0.5}),0.27,FF.h+0.006,-0.27,g);cyl(0.016,0.016,0.09,mat(0xf3ead0,0.6),0.27,FF.h+0.055,-0.27,g);
  const fl=new THREE.Mesh(new THREE.SphereGeometry(0.012,8,6),new THREE.MeshBasicMaterial({color:0xffc060}));fl.scale.y=1.8;fl.position.set(0.27,FF.h+0.115,-0.27);g.add(fl);
  const kn=new THREE.Group();box(0.012,0.004,0.16,mat(0xd8dde2,0.2,{metalness:0.9}),0,0,0.08,kn,false);box(0.02,0.016,0.09,mat(0x3a2414,0.7),0,0.004,-0.045,kn,false);
  kn.position.set(-0.05,FF.h+0.008,0.05);kn.rotation.y=0.6;g.add(kn);
  // cadeira
  const ch=new THREE.Group();ch.position.set(0,0,0.62);g.add(ch);box(0.42,0.04,0.42,wood,0,0.46,0,ch);for(const [x,z] of [[-0.18,-0.18],[0.18,-0.18],[-0.18,0.18],[0.18,0.18]])box(0.035,0.46,0.035,dark,x,0.23,z,ch);
  box(0.42,0.45,0.035,wood,0,0.7,0.19,ch);
  collider(FF.x-0.42,FF.x+0.42,0,FF.h,FF.z-0.42,FF.z+0.42);
}
let ffOn=false;
const ffImg={hand:new Image(),knife:new Image()};setTimeout(()=>{ffImg.hand.src='modelos/ff_mao.png';ffImg.knife.src='modelos/ff_faca.png'},8000);
const FF_GAPS=[[48,412],[140,308],[248,198],[346,198],[437,228],[553,250]],FF_FING=[[62,326],[190,140],[300,100],[405,140],[505,200]];
function mulb(a){a=a|0;return()=>{a=(a+0x6D2B79F5)|0;let t=Math.imul(a^(a>>>15),1|a);t=(t+Math.imul(t^(t>>>7),61|t))^t;return((t^(t>>>14))>>>0)/4294967296}}
function nearFF(){return Math.hypot(me.x-FF.x,me.z-FF.z)<1.3}
const ffG={st:'menu',seq:[],i:0,ivl:700,next:0,score:0,best:+(localStorage.getItem('s3d_ffbest')||0),t0:0,fail:null,trick:null,flash:0,knife:{g:0,y:1,from:0,t:0},combo:0,miss:''};
function ffPattern(i){const P=[0,1,0,2,0,3,0,4,0,5,0,4,0,3,0,2,0,1];return P[i%P.length]}
function openFF(){if(ffOn||!inGame)return;ffOn=true;dartMode=false;myGun.has=false;if(me.held)dropHeld();
  me.x=FF.x;me.z=FF.z+0.62;me.vx=me.vz=0;me.yaw=0;me.pitch=-0.9;camTrans=0.45;mode='walk';document.exitPointerLock&&document.exitPointerLock();
  $('ff').classList.remove('hidden');ffG.st='menu';ffDraw();if(online)netSend({t:'cards',text:myName+' sentou para jogar faca nos dedos.'})}
function closeFF(lock){if(!ffOn)return;ffOn=false;$('ff').classList.add('hidden');me.z=FF.z+0.95;me.pitch=-0.15;camTrans=0.35;if(lock)requestLock()}
function ffStart(){if(Carteira.get()<5){toast('A rodada custa 5 fichas.');return}Carteira.add(-5,'faca'); /* entrada: sem fichas de graça infinitas */
  Object.assign(ffG,{st:'play',i:0,ivl:720,score:0,t0:performance.now(),fail:null,trick:null,combo:0,miss:''});ffG.next=performance.now()+1200;ffG.knife={g:0,y:1,from:0,t:0}}
const FF_KEYS=['KeyA','KeyS','KeyD','KeyF'];
function ffInput(code){if(ffG.st!=='play'){if(code==='Space'||code==='Click')ffStart();return}
  const now=performance.now(),dtm=now-ffG.next,win=Math.max(55,ffG.ivl*0.24);
  if(Math.abs(dtm)>win){ffFail(dtm<0?'Cedo demais!':'Atrasou!');return}
  if(ffG.trick&&code!==ffG.trick){ffFail('Truque errado!');return}
  if(!ffG.trick&&code!=='Space'&&code!=='Click')return;
  const gap=ffPattern(ffG.i);ffG.knife={g:gap,y:0,from:ffG.knife.g,t:now};ffG.score++;ffG.combo++;ffG.i++;sfx('dardo',6+Math.min(8,ffG.combo/4));
  ffG.ivl=Math.max(165,ffG.ivl*0.972);ffG.next=now+ffG.ivl;ffG.trick=null;ffG.flash=1}
function ffFail(why){const now=performance.now();ffG.st='fail';ffG.miss=why;const gap=ffPattern(ffG.i);const finger=Math.max(0,Math.min(4,gap>0?gap-1+(Math.random()<0.5?0:1):0));
  ffG.fail={finger,t:now};ffG.knife={g:gap,y:0,from:ffG.knife.g,t:now,onFinger:finger};sfx('impacto',14);me.shake=Math.max(me.shake,0.5);
  const secs=((now-ffG.t0)/1000).toFixed(1);let rec='';if(ffG.score>ffG.best){ffG.best=ffG.score;localStorage.setItem('s3d_ffbest',ffG.score);rec=' Novo recorde!'}
  const ffPrize=Math.min(60,ffG.score*2);if(ffPrize>0)Carteira.add(ffPrize); // prêmio limitado a 60 por rodada
  log(esc(myName)+' fez '+ffG.score+' facadas na faca nos dedos ('+secs+' s). +'+ffPrize+' fichas (entrada 5).'+rec);if(online)netSend({t:'cards',text:myName+' fez '+ffG.score+' facadas na faca nos dedos.'+rec})}
function ffTick(now){if(!ffOn)return;if(ffG.st==='play'&&now>ffG.next+Math.max(55,ffG.ivl*0.24))ffFail('Atrasou!');ffDraw(now)}
function ffDraw(now){now=now||performance.now();const cv=$('ffCanvas'),g=cv.getContext('2d'),W=cv.width,H=cv.height;
  // mesa
  g.fillStyle='#4a2c18';g.fillRect(0,0,W,H);for(let i=0;i<12;i++){g.fillStyle=i%2?'rgba(0,0,0,.08)':'rgba(255,220,180,.04)';g.fillRect(0,i*H/12,W,H/12)}
  g.strokeStyle='rgba(0,0,0,.18)';for(let i=0;i<40;i++){g.beginPath();const y=(i*37)%H;g.moveTo(0,y);g.bezierCurveTo(W*.3,y+6,W*.6,y-6,W,y+3);g.stroke()}
  // marcas de faca
  // mão
  let gx=[],gy=[];
  if(ffImg.hand.complete&&ffImg.hand.naturalWidth){const sc=0.82,iw=ffImg.hand.naturalWidth*sc,ih=ffImg.hand.naturalHeight*sc,ox=W/2-iw/2+10,oy=H-ih+12;
    g.save();g.shadowColor='rgba(0,0,0,.45)';g.shadowBlur=18;g.shadowOffsetY=8;g.drawImage(ffImg.hand,ox,oy,iw,ih);g.restore();
    gx=FF_GAPS.map(p=>ox+p[0]*sc);gy=FF_GAPS.map(p=>oy+p[1]*sc);
    if(ffG.fail){const f=FF_FING[ffG.fail.finger],x=ox+f[0]*sc,y=oy+f[1]*sc;g.fillStyle='rgba(170,0,0,.85)';g.beginPath();g.arc(x,y,15,0,7);g.fill();
      const rnd=mulb(ffG.fail.t);for(let j=0;j<7;j++){g.beginPath();g.arc(x+(rnd()-.5)*60,y+(rnd()-.5)*60,3+rnd()*6,0,7);g.fill()}}}
  else{  const cx=W/2+10,base=H*0.66,fingers=[{x:-150,len:125,w:36,a:-0.95},{x:-82,len:200,w:31,a:-0.24},{x:-12,len:225,w:31,a:-0.04},{x:56,len:210,w:30,a:0.15},{x:118,len:165,w:27,a:0.36}];
    const fp=(k,t)=>{const f=fingers[k],r={x:cx+f.x,y:base-50};return {x:r.x+Math.sin(f.a)*t,y:r.y-Math.cos(f.a)*t}};
    const gx=[],gy=[];{const p0=fp(0,80);gx.push(p0.x-44);gy.push(p0.y-10);
      for(let k=0;k<4;k++){const t=Math.min(fingers[k].len,fingers[k+1].len)*0.6,a=fp(k,t),b=fp(k+1,t);gx.push((a.x+b.x)/2);gy.push((a.y+b.y)/2)}
      const p5=fp(4,100);gx.push(p5.x+40);gy.push(p5.y+4)}
    g.fillStyle='#e9b894';g.strokeStyle='#8c5a3c';g.lineWidth=3;
    g.beginPath();g.ellipse(cx-8,base+55,150,115,0,0,Math.PI*2);g.fill();g.stroke();
    g.fillStyle='#e9b894';g.fillRect(cx-120,base+120,210,H);g.strokeStyle='#8c5a3c';g.beginPath();g.moveTo(cx-120,base+150);g.lineTo(cx-120,H);g.moveTo(cx+90,base+150);g.lineTo(cx+90,H);g.stroke();
    fingers.forEach((f,k)=>{g.save();g.translate(cx+f.x,base-50);g.rotate(f.a);const hurt=ffG.fail&&ffG.fail.finger===k;
      g.fillStyle=hurt?'#e08a7a':'#e9b894';g.beginPath();g.roundRect?g.roundRect(-f.w/2,-f.len,f.w,f.len+40,f.w/2):g.rect(-f.w/2,-f.len,f.w,f.len+40);g.fill();g.stroke();
      g.fillStyle='rgba(255,240,230,.7)';g.beginPath();g.ellipse(0,-f.len+16,f.w*0.32,12,0,0,Math.PI*2);g.fill();
      if(hurt){g.fillStyle='rgba(170,0,0,.85)';g.beginPath();g.arc(0,-f.len*0.55,16,0,7);g.fill();for(let j=0;j<6;j++){g.beginPath();g.arc((Math.random()-.5)*60,-f.len*0.55+(Math.random()-.5)*60,3+Math.random()*6,0,7);g.fill()}}
      g.restore()});
  }
  // alvo da próxima facada
  if(ffG.st==='play'){const gap=ffPattern(ffG.i),x=gx[gap],y=gy[gap],k=Math.max(0,Math.min(1,(ffG.next-now)/ffG.ivl));
    g.strokeStyle='rgba(255,215,90,.95)';g.lineWidth=4;g.beginPath();g.arc(x,y,16,0,7);g.stroke();
    g.strokeStyle='rgba(255,255,255,'+(0.35+0.6*(1-k))+')';g.lineWidth=3;g.beginPath();g.arc(x,y,16+k*70,0,7);g.stroke();
    if(ffG.trick){g.fillStyle='#ffd54a';g.font='bold 34px system-ui,Arial';g.textAlign='center';g.fillText('TRUQUE: '+ffG.trick.slice(3),x,y-42)}}
  // faca
  const kn=ffG.knife,kt=Math.min(1,(now-kn.t)/90),kx=gx[kn.from]+(gx[kn.g]-gx[kn.from])*kt,ky=gy[kn.from]+(gy[kn.g]-gy[kn.from])*kt;
  const lift=ffG.st==='play'?Math.max(0,1-Math.abs(now-ffG.next)/ (ffG.ivl*0.5))*0+Math.min(1,Math.max(0,(now-kn.t-60)/ (ffG.ivl*0.6)))*40:0;
  g.save();g.translate(kx,ky-lift);g.rotate(-0.25);g.fillStyle='rgba(0,0,0,.35)';g.fillRect(-4+lift*0.6,0,8,8);
  if(ffImg.knife.complete&&ffImg.knife.naturalWidth){const kw=ffImg.knife.naturalWidth*0.8,kh=ffImg.knife.naturalHeight*0.8;g.drawImage(ffImg.knife,-kw/2,-kh+6,kw,kh)}
  else{g.fillStyle='#d8dde2';g.beginPath();g.moveTo(0,4);g.lineTo(-9,-110);g.lineTo(9,-110);g.closePath();g.fill();g.fillStyle='#3a2414';g.fillRect(-11,-200,22,92);g.fillStyle='#c9a24a';g.fillRect(-16,-114,32,8)}g.restore();
  // HUD
  g.fillStyle='rgba(0,0,0,.55)';g.fillRect(0,0,W,52);g.fillStyle='#fff';g.font='bold 22px system-ui,Arial';g.textAlign='left';
  g.fillText('Facadas: '+ffG.score+'   Velocidade: '+(1000/ffG.ivl).toFixed(1)+'/s   Recorde: '+ffG.best,16,34);
  g.textAlign='center';
  if(ffG.st==='menu'){g.fillStyle='rgba(0,0,0,.6)';g.fillRect(W/2-330,H/2-95,660,170);g.fillStyle='#ffd54a';g.font='bold 34px system-ui,Arial';g.fillText('Faca nos dedos',W/2,H/2-45);
    g.fillStyle='#fff';g.font='18px system-ui,Arial';g.fillText('Bata no ritmo: aperte Espaço (ou clique) quando o anel branco encostar no amarelo.',W/2,H/2-8);
    g.fillText('Fica cada vez mais rápido. Errar o ritmo é facada no dedo.',W/2,H/2+20);g.fillText('Espaço: começar  ·  E ou Esc: levantar',W/2,H/2+52)}
  if(ffG.st==='fail'){g.fillStyle='rgba(60,0,0,.6)';g.fillRect(W/2-300,H/2-80,600,140);g.fillStyle='#ff6b5a';g.font='bold 36px system-ui,Arial';g.fillText('AI! '+ffG.miss,W/2,H/2-30);
    g.fillStyle='#fff';g.font='20px system-ui,Arial';g.fillText(ffG.score+' facadas. Espaço para tentar de novo · E para levantar',W/2,H/2+12)}
}
$('ffCanvas').addEventListener('mousedown',e=>{if(e.button===0)ffInput('Click')});
/* ================= ZOOM NO DARDO ================= */
let dartCam=null;
function dartCamTick(now){
  if(dartCam&&dartCam.d.stuck&&!dartCam.hitT)dartCam.hitT=now;
  if(dartCam&&(now-(dartCam.hitT||now)>1300||!darts[dartCam.d.id])){dartCam=null;camTrans=0.4}
  if(!dartCam&&!cardsOn&&!ffOn)for(const id in darts){const d=darts[id];if(d.stuck||(d.by!==myId&&!dartMode))continue;
    if(Math.hypot(d.p.x-BOARD.x,d.p.y-BOARD.y,d.p.z-BOARD.z)<1.5&&d.p.z>BOARD.z){dartCam={d,t0:now};camTrans=0.25;break}}
  return !!dartCam}

