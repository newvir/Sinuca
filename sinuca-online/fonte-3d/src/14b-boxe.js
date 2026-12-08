/* ================= BOXE: SALA DOS FUNDOS COM RINGUE =================
   Porta na parede esquerda do bar leva para a academia. No ringue: luta contra robô ou contra quem estiver na sala.
   Quem abre o ringue é o "dono" da luta: controla o relógio, os rounds e o robô. Cada lutador humano controla o próprio boneco;
   quem leva o soco é quem decide se pegou, bloqueou ou esquivou (assim a esquiva vale na tela de quem esquivou). */
const DOOR={x:-ROOM.x,z0:0.25,z1:1.65,h:2.3};
const GYM={x0:-ROOM.x-6.6,x1:-ROOM.x,z0:-3.3,z1:3.3,h:3.0};
const RING={x:(GYM.x0+GYM.x1)/2,z:0,s:5.2,y:0.732,in:1.62,edge:2.18};
const bxGroup=new THREE.Group();scene.add(bxGroup);
{ // sala: piso emborrachado, paredes de tijolo pintado, teto, luzes
  const fl=canvasTex(256,256,(g,w,h)=>{g.fillStyle='#24262a';g.fillRect(0,0,w,h);for(let i=0;i<2600;i++){g.fillStyle='rgba(255,255,255,'+Math.random()*0.05+')';g.fillRect(Math.random()*w,Math.random()*h,2,2)}
    g.strokeStyle='rgba(0,0,0,.5)';g.lineWidth=3;for(let x=0;x<=w;x+=128){g.beginPath();g.moveTo(x,0);g.lineTo(x,h);g.stroke();g.beginPath();g.moveTo(0,x);g.lineTo(w,x);g.stroke()}},[4,4]);
  const W=GYM.x1-GYM.x0,D=GYM.z1-GYM.z0,cx=(GYM.x0+GYM.x1)/2,cz=(GYM.z0+GYM.z1)/2;
  const floorG=new THREE.Mesh(new THREE.PlaneGeometry(W,D),mat(0xffffff,0.85,{map:fl}));floorG.rotation.x=-Math.PI/2;floorG.position.set(cx,0.001,cz);floorG.receiveShadow=true;bxGroup.add(floorG);
  const ceilG=new THREE.Mesh(new THREE.PlaneGeometry(W,D),mat(0x101114,1));ceilG.rotation.x=Math.PI/2;ceilG.position.set(cx,GYM.h,cz);bxGroup.add(ceilG);
  const brick=canvasTex(256,256,(g,w,h)=>{g.fillStyle='#5c6068';g.fillRect(0,0,w,h);g.fillStyle='#6b7079';
    for(let y=0;y<h;y+=32)for(let x=(y/32%2)*32;x<w+64;x+=64){g.fillRect(x-62,y+2,60,28)}
    for(let i=0;i<1500;i++){g.fillStyle='rgba(0,0,0,'+Math.random()*0.08+')';g.fillRect(Math.random()*w,Math.random()*h,2,2)}},[6,3]);
  const bm=mat(0xffffff,0.95,{map:brick});
  const wall=(w,h,x,y,z,ry)=>{const ge=new THREE.PlaneGeometry(w,h);const uv=ge.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*w/6.6,uv.getY(i)*h/3);
    const m=new THREE.Mesh(ge,bm);m.position.set(x,y,z);m.rotation.y=ry;m.receiveShadow=true;bxGroup.add(m)};
  wall(D,GYM.h,GYM.x0,GYM.h/2,cz,Math.PI/2);wall(W,GYM.h,cx,GYM.h/2,GYM.z0,0);wall(W,GYM.h,cx,GYM.h/2,GYM.z1,Math.PI);
  // parede da porta, vista de dentro da academia
  wall(DOOR.z0-GYM.z0,GYM.h,GYM.x1,GYM.h/2,(GYM.z0+DOOR.z0)/2,-Math.PI/2);wall(GYM.z1-DOOR.z1,GYM.h,GYM.x1,GYM.h/2,(DOOR.z1+GYM.z1)/2,-Math.PI/2);
  wall(DOOR.z1-DOOR.z0,GYM.h-DOOR.h,GYM.x1,(GYM.h+DOOR.h)/2,(DOOR.z0+DOOR.z1)/2,-Math.PI/2);
  // batente da porta (dos dois lados)
  const fm=mat(0x2a170c,0.6);for(const z of [DOOR.z0,DOOR.z1])box(0.1,DOOR.h,0.08,fm,DOOR.x,DOOR.h/2,z,bxGroup,false);box(0.1,0.08,DOOR.z1-DOOR.z0+0.16,fm,DOOR.x,DOOR.h,(DOOR.z0+DOOR.z1)/2,bxGroup,false);
  // placa em cima da porta (lado do bar)
  const sign=canvasTex(512,128,(g,w,h)=>{g.fillStyle='#120806';g.fillRect(0,0,w,h);g.strokeStyle='#e9b84a';g.lineWidth=6;g.strokeRect(6,6,w-12,h-12);g.fillStyle='#ffd27a';g.font='bold 58px Georgia';g.textAlign='center';g.textBaseline='middle';g.fillText('RINGUE',w/2,h/2+3)});
  const sg=new THREE.Mesh(new THREE.PlaneGeometry(1.1,0.28),new THREE.MeshBasicMaterial({map:sign}));sg.position.set(DOOR.x+0.03,DOOR.h+0.3,(DOOR.z0+DOOR.z1)/2);sg.rotation.y=Math.PI/2;bxGroup.add(sg);
  // cartaz dentro da academia
  const pst=canvasTex(256,384,(g,w,h)=>{g.fillStyle='#e8dcc0';g.fillRect(0,0,w,h);g.fillStyle='#b3201a';g.fillRect(0,0,w,90);g.fillStyle='#fff';g.font='bold 44px Impact,Arial';g.textAlign='center';g.fillText('LUTA',w/2,62);
    g.fillStyle='#1a1a1a';g.font='bold 30px Impact,Arial';g.fillText('SEXTA NO BAR',w/2,140);g.font='22px Arial';g.fillText('3 rounds · 1 minuto',w/2,190);g.fillText('robôs e amigos',w/2,222);g.font='bold 64px Impact,Arial';g.fillStyle='#b3201a';g.fillText('VS',w/2,320)});
  const ps=new THREE.Mesh(new THREE.PlaneGeometry(0.7,1.05),mat(0xffffff,0.8,{map:pst}));ps.position.set(GYM.x0+0.02,1.7,-1.6);ps.rotation.y=Math.PI/2;bxGroup.add(ps);
  // saco de pancada e banco
  const bag=cyl(0.17,0.17,0.95,mat(0x7a1f18,0.6),GYM.x0+0.9,1.35,2.45,bxGroup,18);cyl(0.01,0.01,GYM.h-1.82,mat(0x222222,0.4),GYM.x0+0.9,(GYM.h+1.82)/2,2.45,bxGroup,6);
  box(1.4,0.08,0.4,mat(0x2a2a2a,0.6),GYM.x0+0.35,0.45,-2.4,bxGroup);box(1.4,0.45,0.06,mat(0x111111,0.6),GYM.x0+0.35,0.22,-2.4,bxGroup);
  collider(GYM.x0+0.73,GYM.x0+1.07,0,1.9,2.28,2.62);
  // luzes: dois spots sobre o ringue e uma luz geral fraca
  for(const dx of [-0.9,0.9]){const sp=new THREE.SpotLight(0xfff1dc,16,7,0.75,0.6,1.4);sp.position.set(RING.x+dx,GYM.h-0.1,RING.z);sp.target.position.set(RING.x+dx*0.4,RING.y,RING.z);bxGroup.add(sp,sp.target);
    if(Q.fx>0){sp.castShadow=true;sp.shadow.mapSize.set(Q.fx>1?2048:1024,Q.fx>1?2048:1024);sp.shadow.bias=-0.0004;sp.shadow.normalBias=0.02;sp.shadow.camera.near=0.5;sp.shadow.camera.far=4}
    lightBeam(RING.x+dx,GYM.h-0.22,RING.z,0.2,1.15,GYM.h-0.25-RING.y,0xfff1dc,Q.fx>1?0.07:0.045,bxGroup);
    const lamp=new THREE.Mesh(new THREE.CylinderGeometry(0.22,0.32,0.18,16,1,true),mat(0x111111,0.5,{side:THREE.DoubleSide}));lamp.position.set(RING.x+dx,GYM.h-0.15,RING.z);bxGroup.add(lamp)}
  const gl=new THREE.PointLight(0xffd0a0,12,9,1.6);gl.position.set(cx,GYM.h-0.3,cz+2);bxGroup.add(gl);
  // ringue: plataforma bloqueia quem anda em volta
  collider(RING.x-RING.edge,RING.x+RING.edge,0,RING.y+0.05,RING.z-RING.edge,RING.z+RING.edge);
}
// ringue feito aqui mesmo (o modelo baixado ficava com a textura manchada depois de reduzido)
const bxProc=[];{const g=new THREE.Group();g.position.set(RING.x,0,RING.z);bxGroup.add(g);const H=RING.y,S=2.12,P=2.02;
  const lona=canvasTex(512,512,(c,w,h)=>{c.fillStyle='#e9e1cf';c.fillRect(0,0,w,h);for(let i=0;i<9000;i++){c.fillStyle='rgba(120,100,70,'+Math.random()*0.06+')';c.fillRect(Math.random()*w,Math.random()*h,2,2)}
    c.strokeStyle='rgba(90,70,50,.18)';c.lineWidth=3;for(let i=0;i<6;i++){c.beginPath();c.arc(w/2+(Math.random()-.5)*200,h/2+(Math.random()-.5)*200,30+Math.random()*80,0,Math.PI*2);c.stroke()}
    c.fillStyle='rgba(179,32,26,.85)';c.beginPath();c.arc(w/2,h/2,92,0,Math.PI*2);c.fill();c.fillStyle='#f5efe0';c.font='bold 46px Impact,Arial Black';c.textAlign='center';c.textBaseline='middle';c.fillText('BAR',w/2,h/2-16);c.font='bold 26px Impact,Arial Black';c.fillText('DO DERIVAN',w/2,h/2+24)});
  const saia=canvasTex(1024,128,(c,w,h)=>{const gr=c.createLinearGradient(0,0,0,h);gr.addColorStop(0,'#173a8c');gr.addColorStop(1,'#0c1f4d');c.fillStyle=gr;c.fillRect(0,0,w,h);
    c.fillStyle='#f5efe0';c.fillRect(0,8,w,6);c.fillStyle='#b3201a';c.fillRect(0,16,w,5);c.fillStyle='#f5efe0';c.font='bold 64px Impact,Arial Black';c.textAlign='center';c.textBaseline='middle';c.fillText('RINGUE DO BAR',w/2,h/2+14)});
  const lm=mat(0xffffff,0.92,{map:lona}),sm=mat(0xffffff,0.8,{map:saia}),dark=mat(0x15171c,0.6),metal=mat(0x9aa0a8,0.35,{metalness:0.6});
  const top=new THREE.Mesh(new THREE.BoxGeometry(S*2,0.06,S*2),[dark,dark,lm,dark,dark,dark]);top.position.y=H-0.03;top.receiveShadow=true;g.add(top);
  for(let k=0;k<4;k++){const a=k*Math.PI/2,pl=new THREE.Mesh(new THREE.PlaneGeometry(S*2,H-0.06),sm);pl.position.set(Math.sin(a)*(S+0.005),(H-0.06)/2,Math.cos(a)*(S+0.005));pl.rotation.y=a;g.add(pl)}
  box(S*2-0.02,H-0.06,S*2-0.02,dark,0,(H-0.06)/2,0,g,false);
  // postes, protetores e cordas (vermelho no canto do lutador A, azul no B, branco nos neutros)
  const pad={'-1,-1':0xc0201a,'1,1':0x1d4fd0,'-1,1':0xf0f0f0,'1,-1':0xf0f0f0};
  for(const [sx,sz] of [[-1,-1],[1,-1],[1,1],[-1,1]]){cyl(0.045,0.045,1.15,metal,sx*P,H+0.55,sz*P,g,12);
    const pd=cyl(0.085,0.085,0.98,mat(pad[sx+','+sz],0.55),sx*P,H+0.56,sz*P,g,16);pd.castShadow=true}
  const ropeC=[0xc0201a,0xf2f2f2,0x1d4fd0];const ropeM=ropeC.map(c=>mat(c,0.45));
  for(let i=0;i<3;i++){const y=H+0.38+i*0.33;for(let k=0;k<4;k++){const a=k*Math.PI/2;const r=cyl(0.017,0.017,P*2-0.17,ropeM[i],0,y,0,g,8);r.rotation.z=Math.PI/2;r.rotation.y=a;r.position.set(Math.sin(a)*P,y,Math.cos(a)*P);r.castShadow=true}}
  bxProc.push(g)}
/* ---------- passar pela porta ---------- */
function worldClamp(px,pr){ // px: x antes de mexer (diz de que lado da parede o jogador estava)
  const door=me.z>DOOR.z0+pr&&me.z<DOOR.z1-pr;
  if(px>=DOOR.x){ // bar
    if(me.x<DOOR.x+pr){if(door){me.z=clamp(me.z,DOOR.z0+pr,DOOR.z1-pr)}else me.x=DOOR.x+pr}
    me.x=Math.min(me.x,ROOM.x-pr);if(me.x>=DOOR.x+pr)me.z=clamp(me.z,-ROOM.z+pr,ROOM.z-pr)}
  else{ // academia
    if(me.x>GYM.x1-pr){if(door){me.z=clamp(me.z,DOOR.z0+pr,DOOR.z1-pr)}else me.x=GYM.x1-pr}
    me.x=Math.max(me.x,GYM.x0+pr);if(me.x<=GYM.x1-pr)me.z=clamp(me.z,GYM.z0+pr,GYM.z1-pr)}}
function inGym(x){return x<DOOR.x}

/* ---------- golpes ---------- */
const BXMV={
  jab:{clip:'bx_jab',s0:0.1,rate:1.6,end:0.95,hits:[0.40],dmg:5,st:6,reach:0.92,nome:'jab'},
  cross:{clip:'bx_cross',s0:0.78,rate:1.35,end:1.6,hits:[1.12],dmg:9,st:10,reach:0.96,nome:'direto'},
  hook:{clip:'bx_hook',s0:0.74,rate:1.25,end:1.65,hits:[1.12],dmg:12,st:13,reach:0.82,nome:'gancho'},
  upper:{clip:'bx_upper',s0:0.12,rate:1.15,end:0.95,hits:[0.48],dmg:14,st:14,reach:0.72,nome:'uppercut',breaks:true},
  body:{clip:'bx_body',s0:0.1,rate:1.3,end:0.95,hits:[0.44,0.64],dmg:6,st:12,reach:0.86,nome:'no corpo',body:true},
  combo:{clip:'bx_combo',s0:0.1,rate:1.3,end:1.9,hits:[0.36,0.64,1.24,1.64],dmg:6,st:30,reach:0.92,nome:'combo'}};
const BXLV={facil:{nome:'Fácil',react:0.5,def:0.15,agg:0.35,acc:0.55,spd:1.15,prize:40,up:[6,9]},
  medio:{nome:'Médio',react:0.33,def:0.38,agg:0.5,acc:0.72,spd:1.35,prize:80,up:[5,8]},
  dificil:{nome:'Difícil',react:0.22,def:0.58,agg:0.66,acc:0.86,spd:1.55,prize:160,up:[4,7]},
  impossivel:{nome:'Impossível',react:0.12,def:0.82,agg:0.8,acc:0.96,spd:1.7,prize:320,up:[3,5]}};
const BX_BOTN=['Mão de Pilão','Zé Marreta','Tião Bigorna','Baiano Trovão','Kid Paçoca'];
const BX_ROUNDS=3,BX_RT=60,BX_REST=6;

/* ---------- estado ---------- */
let RG={owner:null,a:null,b:null,phase:'idle',round:1,t:0,winner:null,why:'',seq:0};
const BXF={};    // lutadores que este aparelho controla (eu e o robô, se eu for o dono)
const BXR={};    // estado recebido dos outros lutadores
const BXAV={};   // bonecos dos robôs de boxe
let bxLastRing=0,bxKdMash=0,bxQuit=0,bxPaid='';
function bxIn(){return mode==='ring'}
function bxOpp(id){return RG.a&&RG.a.id===id?RG.b:RG.a}
function bxCorner(id){return RG.a&&RG.a.id===id?-1:1}
function bxNewF(info){return {id:info.id,name:info.name,color:info.color||0,bot:info.bot||null,x:RING.x+bxCorner(info.id)*1.1,z:RING.z,yaw:0,vx:0,vz:0,hp:100,st:100,
  act:null,actT:0,mv:null,hitIdx:0,seq:0,stun:0,block:false,dodgeT:0,down:false,downT:0,kd:0,upT:0,score:0,counterT:0,cool:0,ai:{t:0,seenSeq:-1,next:0,strafe:1}}}
function bxState(id){return BXF[id]||BXR[id]||null}
function bxSendRing(){RG.seq++;bxLastRing=performance.now();netSend({t:'bxRing',r:RG})}
function bxSetPhase(ph,t){if(ph==='idle')bxRefundMine();RG.phase=ph;RG.t=t||0;if(ph==='fight'&&RG.round===1&&!RG.betUntil)RG.betUntil=Date.now()+20000;bxSendRing();bxOnPhase()}

/* ---------- entrar / sair ---------- */
function nearRing(){if(!inGym(me.x))return false;return Math.max(Math.abs(me.x-RING.x),Math.abs(me.z-RING.z))<RING.edge+0.9}
function bxMenu(){if(document.pointerLockElement)document.exitPointerLock();const busy=RG.phase!=='idle'&&RG.phase!=='wait';
  const waitOther=RG.phase==='wait'&&RG.a&&RG.a.id!==myId;
  let h='<h3>Ringue</h3>';
  if(busy){h+='<p>Tem uma luta rolando agora. Assista daqui e entre quando acabar.</p>'+(RG.stake?'<p>Luta valendo <b>'+RG.stake+'</b> fichas de cada lado.</p>':'');
    const meF=(RG.a&&RG.a.id===myId)||(RG.b&&RG.b.id===myId),mb=(RG.bets||[]).find(b=>b.id===myId);
    if(mb)h+='<p>Sua aposta: '+mb.amt+' em <b>'+esc(mb.on===RG.a.id?RG.a.name:RG.b.name)+'</b> (paga '+mb.amt*2+').</p>';
    else if(!meF&&RG.a&&RG.b&&bxBetOpen())h+='<p>Apostar em quem ganha (acertou, recebe o dobro):</p>'+[RG.a,RG.b].map(f=>'<div class="bxRow"><b style="flex:1;align-self:center">'+esc(f.name)+'</b>'+[20,50,100].map(a=>`<button data-bx="bet:${f.id}:${a}">${a}</button>`).join('')+'</div>').join('');
    else if(!meF)h+='<p class="mute">As apostas fecham no meio do 1º round.</p>'}
  else if(waitOther)h+=`<p><b>${esc(RG.a.name)}</b> está esperando um adversário${RG.stake?', valendo <b>'+RG.stake+'</b> fichas de cada lado (quem ganha leva '+RG.stake*2+')':''}.</p><button data-bx="join" class="gold">Entrar na luta contra ${esc(RG.a.name)}${RG.stake?' (paga '+RG.stake+')':''}</button>`;
  else{h+='<p>Lutar contra um robô:</p><div class="bxRow">'+Object.entries(BXLV).map(([k,v])=>`<button data-bx="bot:${k}">${v.nome}<small>+${v.prize} fichas</small></button>`).join('')+'</div>';
    h+='<button data-bx="watch">Assistir: robô contra robô (Impossível)</button>';
    if(online)h+=RG.phase==='wait'&&RG.a&&RG.a.id===myId?'<p class="mute">Você já está esperando no ringue. Escolha um robô ou espere alguém entrar.</p>':'<p>Subir e esperar um amigo, valendo:</p><div class="bxRow">'+[0,50,100,250].map(a=>`<button data-bx="wait:${a}">${a?a+' fichas':'Sem aposta'}<small>${a?'quem ganha leva '+a*2:'+30 pra quem ganhar'}</small></button>`).join('')+'</div>';}
  h+='<p class="mute">Contra robô, perder custa 40 fichas. Comandos: clique esquerdo jab, direito direto, Q gancho, F uppercut, Shift+clique no corpo, R combo, espaço defende, C esquiva, Z provoca.</p><button data-bx="x">Fechar</button>';
  const el=$('bxMenu');el.innerHTML=h;el.classList.remove('hidden');
  el.querySelectorAll('[data-bx]').forEach(b=>b.onclick=()=>{const v=b.dataset.bx;el.classList.add('hidden');
    if(v==='x'){requestLock();return}
    if(v==='join'){const st=RG.stake|0;if(st&&!Carteira.pay(st,'aposta do boxe')){toast('Você precisa de '+st+' fichas para essa luta.');requestLock();return}
      const jm={t:'bxJoin',id:myId,name:myName,color:myColorIdx(),paid:st};if(RG.owner===myId)bxNet(jm);else netSend(jm);toast('Entrando no ringue...');requestLock();return}
    if(v.startsWith('wait')){const st=+(v.split(':')[1]||0);if(st&&Carteira.get()<st){toast('Fichas insuficientes.');requestLock();return}bxOpen(null,null,st);requestLock();return}
    if(v.startsWith('bet:')){const [,id,a]=v.split(':');bxBet(id,+a);requestLock();return}
    if(v==='watch'){bxOpen('impossivel','impossivel');requestLock();return}
    if(v.startsWith('bot:')){bxOpen(v.slice(4));requestLock()}})}
function myColorIdx(){const p=S&&S.players[myId];return p?p.color:0}
function bxOpen(botLv,watchLv,stake){if(miniBusy()&&!(RG.phase==="wait"&&RG.a&&RG.a.id===myId)){toast("Termine o que está fazendo antes.");return} // eu viro o dono do ringue; watchLv: robô contra robô, eu só assisto
  if(RG.phase!=='idle'&&!(RG.phase==='wait'&&RG.a&&RG.a.id===myId))return;
  for(const k in BXF)delete BXF[k];
  if(watchLv){const id='BX2_'+myId,nm=BX_BOTN[Math.floor(Math.random()*BX_BOTN.length)];
    RG={owner:myId,a:{id,name:nm+' ('+BXLV[watchLv].nome+')',color:2,bot:watchLv},b:null,phase:'wait',round:1,t:0,winner:null,why:'',seq:RG.seq,stake:0,bets:[]};BXF[id]=bxNewF(RG.a)}
  else{stake=botLv?0:(stake|0);if(stake&&!Carteira.pay(stake,'aposta do boxe')){toast('Fichas insuficientes.');return}
    RG={owner:myId,a:{id:myId,name:myName,color:myColorIdx()},b:null,phase:'wait',round:1,t:0,winner:null,why:'',seq:RG.seq,stake,bets:[]};
    BXF[myId]=bxNewF(RG.a);bxEnterRing()}
  if(botLv){const id='BX_'+myId;let nm;do{nm=BX_BOTN[Math.floor(Math.random()*BX_BOTN.length)]}while(RG.a.name.startsWith(nm));nm+=' ('+BXLV[botLv].nome+')';RG.b={id,name:nm,color:watchLv?3:(myColorIdx()+1)%PCOL.length,bot:botLv};BXF[id]=bxNewF(RG.b);
    bxSetPhase('intro',3)}else{bxSendRing();toast('Você subiu no ringue. Esperando alguém apertar E no ringue para lutar.')}}
function bxEnterRing(){const f=BXF[myId];if(!f)return;bxCam.p=null;mode='ring';document.body.classList.add('atRing');dartMode=false;myGun.has=false;if(me.held)dropHeld();me.vx=me.vz=0;f.x=RING.x+bxCorner(myId)*1.1;f.z=RING.z;camTrans=0.5;$('bxHud').classList.remove('hidden')}
function bxLeaveRing(){document.body.classList.remove('atRing');if(mode==='ring'){mode='walk';me.x=RING.x+RING.edge+0.6;me.z=Math.min(RING.z,DOOR.z1-0.4);me.yaw=-Math.PI/2;me.pitch=-0.1;camTrans=0.5}
  delete BXF[myId];const av=avatars[myId];if(av)av.bx=null}
function bxReset(){for(const k in BXF)delete BXF[k];for(const k in BXR)delete BXR[k];for(const k in BXAV){bxGroup.remove(BXAV[k].root);if(BXAV[k].gloves)BXAV[k].gloves.forEach(g=>{bxGroup.remove(g);g.material.dispose()});delete BXAV[k]}
  for(const id in avatars){avatars[id].bx=null;if(avatars[id].gloves)avatars[id].gloves.forEach(g=>g.visible=false)}if(mode==='ring')bxLeaveRing();RG={owner:null,a:null,b:null,phase:'idle',round:1,t:0,winner:null,why:'',seq:RG.seq};$('bxHud').classList.add('hidden');$('bxMsg').textContent=''}
function bxGiveUp(){const now=performance.now();if(now-bxQuit>2000){bxQuit=now;toast('Aperte E de novo para desistir da luta.');return}
  if(RG.owner===myId){if(RG.phase==='wait'||!RG.b){bxSetPhase('idle');bxReset();return}bxEnd(RG.b.id===myId?RG.a.id:RG.b.id,'desistência')}
  else netSend({t:'bxLeave',id:myId})}

/* ---------- rede ---------- */
function bxNet(m){const now=performance.now();
  switch(m.t){
    case 'bxRing':{const old=RG.phase,wasMine=bxIn();if(m.r.phase==='idle')bxRefundMine();RG=m.r;bxLastRing=now;
      if(RG.phase==='idle'){if(old!=='idle')bxReset();return}
      const meFighter=(RG.a&&RG.a.id===myId)||(RG.b&&RG.b.id===myId);
      if(meFighter&&!BXF[myId]){BXF[myId]=bxNewF(RG.a.id===myId?RG.a:RG.b);bxEnterRing()}
      if(old!==RG.phase)bxOnPhase();break}
    case 'bxF':{const f=m.f;if(BXF[f.id])return;const prev=BXR[f.id];f.at=now;if(prev&&prev.seq===f.seq)f.actT=Math.max(f.actT,prev.actT);BXR[f.id]=f;break}
    case 'bxJoin':{if(RG.owner!==myId)return;const ref=why=>{const r={t:'bxNo',id:m.id,amt:m.paid|0,why};if(m.id===myId)bxNet(r);else netSend(r)};
      if(RG.phase!=='wait'||RG.b||(m.paid|0)!==(RG.stake|0)){if(m.paid)ref('a luta já começou ou mudou');return}
      RG.b={id:m.id,name:m.name,color:m.color||1};bxSetPhase('intro',3);break}
    case 'bxNo':{if(m.id===myId&&m.amt>0){Carteira.add(m.amt,'aposta devolvida');toast('Fichas devolvidas: '+m.amt+' ('+(m.why||'recusado')+').')}break}
    case 'bxBet':{if(RG.owner!==myId)return;const no=why=>{const r={t:'bxNo',id:m.id,amt:m.amt|0,why};if(m.id===myId)bxNet(r);else netSend(r)};
      const fi=(RG.a&&RG.a.id===m.id)||(RG.b&&RG.b.id===m.id);RG.bets=RG.bets||[];
      if(fi||!RG.a||!RG.b||!bxBetOpen()||RG.bets.some(b=>b.id===m.id)||![RG.a.id,RG.b.id].includes(m.on)||!(m.amt>=10&&m.amt<=100))return no('apostas fechadas');
      RG.bets.push({id:m.id,on:m.on,amt:m.amt|0});bxSendRing();break}
    case 'bxLeave':{if(RG.owner!==myId)return;const id=m.id||m.from;if(RG.phase==='wait'&&!RG.b&&RG.a&&RG.a.id===id){bxSetPhase('idle');bxReset();return}
      if((RG.a&&RG.a.id===id)||(RG.b&&RG.b.id===id)){if(['intro','fight','rest','kd'].includes(RG.phase))bxEnd(RG.a.id===id?RG.b.id:RG.a.id,'o outro saiu');else if(RG.b&&RG.b.id===id){RG.b=null;bxSetPhase('wait')}}break}
    case 'bxAtk':{const v=BXF[m.to];if(v)bxReceive(v,m);break}
    case 'bxRes':bxShowRes(m);break}}
function bxOnLeave(id){bxNet({t:'bxLeave',id,from:id})}

/* ---------- fases (só o dono mexe) ---------- */
function bxOnPhase(){const msg=$('bxMsg');
  if(RG.phase==='intro'){for(const id in BXF){const f=BXF[id];f.x=RING.x+bxCorner(id)*1.1;f.z=RING.z;f.act=null;f.stun=0;f.block=false;f.down=false;f.upT=0}
    msg.textContent='ROUND '+RG.round;sfx('sino',12)}
  else if(RG.phase==='fight'){msg.textContent='LUTEM!';setTimeout(()=>{if(RG.phase==='fight'&&msg.textContent==='LUTEM!')msg.textContent=''},900)}
  else if(RG.phase==='rest'){msg.textContent='Fim do round '+(RG.round-1);sfx('sino',12);for(const id in BXF){const f=BXF[id];f.hp=Math.min(100,f.hp+12);f.st=100}}
  else if(RG.phase==='over'){const w=RG.winner;const wn=w&&(RG.a.id===w?RG.a.name:RG.b.name);msg.textContent=w?wn+' VENCEU'+(RG.why?' ('+RG.why+')':''):'EMPATE';sfx('sino',14);
    for(const id in BXF){const f=BXF[id];if(id===w&&!f.down){f.act='bx_win';f.mv=null;f.actT=0;f.seq++}}
    const key=RG.seq+'|'+w;if(bxPaid!==key&&((RG.a&&RG.a.id===myId)||(RG.b&&RG.b.id===myId))){bxPaid=key;const opp=bxOpp(myId);
      const st=RG.stake|0;
      if(opp&&opp.bot){const prize=BXLV[opp.bot].prize;if(!w){}else if(w===myId){Carteira.add(prize,'boxe');toast('Você venceu! +'+prize+' fichas.')}else{Carteira.add(-40,'boxe');toast('Você perdeu. -40 fichas.')}}
      else if(st){if(!w){Carteira.add(st,'boxe');toast('Empate: suas '+st+' fichas voltaram.')}else if(w===myId){Carteira.add(st*2,'boxe');toast('Você venceu e levou o pote: +'+st*2+' fichas!')}else toast('Você perdeu a luta e as '+st+' fichas apostadas.')}
      else if(w===myId){Carteira.add(30,'boxe');toast('Você venceu! +30 fichas.')}
      if(online)netSend({t:'chat',text:w===myId?'venceu a luta no ringue! ':'perdeu a luta no ringue.'})}
    else bxBetSettle()}}
/* luta cancelada antes do fim: devolve aposta de fora e o pote de quem esperava */
function bxRefundMine(){if(RG.phase==='over'||RG.phase==='idle'||RG.refunded)return;RG.refunded=true;const b=(RG.bets||[]).find(x=>x.id===myId);if(b){Carteira.add(b.amt,'aposta devolvida');toast('Luta cancelada: sua aposta voltou.')}
  const st=RG.stake|0;if(st&&((RG.a&&RG.a.id===myId)||(RG.b&&RG.b.id===myId))){Carteira.add(st,'aposta devolvida');toast('Luta cancelada: suas '+st+' fichas voltaram.')}}
function bxBetOpen(){return RG.phase==='intro'||(RG.phase==='fight'&&RG.round===1&&Date.now()<(RG.betUntil||0))}
function bxBet(on,amt){if(!Carteira.pay(amt,'aposta no boxe')){toast('Fichas insuficientes.');return}const m={t:'bxBet',id:myId,on,amt};if(RG.owner===myId)bxNet(m);else netSend(m);toast('Apostou '+amt+' fichas. Acertou, recebe '+amt*2+'.')}
/* quem apostou de fora recebe no fim (cada um acerta o seu) */
function bxBetSettle(){const b=(RG.bets||[]).find(x=>x.id===myId);const key='bet'+RG.seq;if(!b||bxPaid===key)return;bxPaid=key;
  if(!RG.winner){Carteira.add(b.amt,'aposta devolvida');toast('Empate: sua aposta voltou.')}else if(b.on===RG.winner){Carteira.add(b.amt*2,'aposta no boxe');toast('Acertou a aposta! +'+b.amt*2+' fichas.')}else toast('Errou a aposta no boxe.')}
function bxEnd(winner,why){RG.winner=winner;RG.why=why||'';bxSetPhase('over',6)}
function bxOwnerTick(dt){if(RG.owner!==myId||RG.phase==='idle'||RG.phase==='wait')return;
  RG.t-=dt;const A=bxState(RG.a.id),B=bxState(RG.b.id);
  if(RG.phase==='intro'&&RG.t<=0)bxSetPhase('fight',BX_RT);
  else if(RG.phase==='fight'){
    for(const [F,O] of [[A,B],[B,A]])if(F&&F.down){RG.kdId=F.id;bxSetPhase('kd',10);return}
    if(RG.t<=0){if(RG.round>=BX_ROUNDS){const sa=A?A.score:0,sb=B?B.score:0;bxEnd(Math.abs(sa-sb)<3?null:(sa>sb?RG.a.id:RG.b.id),'pontos');}else{RG.round++;bxSetPhase('rest',BX_REST)}}}
  else if(RG.phase==='rest'&&RG.t<=0)bxSetPhase('intro',2.5);
  else if(RG.phase==='kd'){const F=bxState(RG.kdId);if(F&&F.upT>0)RG.t+=dt; /* levantando: a contagem para */
    if(F&&!F.down&&F.upT<=0){bxSetPhase('fight',RG.tFight||30);return}
    if(F&&F.kd>=3){bxEnd(bxOpp(F.id).id,'3 quedas');return}
    if(RG.t<=0){bxEnd(bxOpp(RG.kdId).id,'nocaute');return}}
  else if(RG.phase==='over'&&RG.t<=0){bxSetPhase('idle');bxReset();return}
  if(RG.phase==='fight')RG.tFight=RG.t;
  if(performance.now()-bxLastRing>500)bxSendRing()}

/* ---------- golpear / apanhar ---------- */
function bxCanAct(f){return RG.phase==='fight'&&!f.down&&f.stun<=0&&!f.act&&f.upT<=0}
function bxStart(f,key){const mv=BXMV[key];if(!mv||!bxCanAct(f))return false;
  if(f.st<mv.st*0.5){if(f.id===myId)toast('Sem fôlego! Recue e defenda um pouco.');return false}
  f.act=mv.clip;f.mv=key;f.actT=mv.s0;f.hitIdx=0;f.seq++;f.st=Math.max(0,f.st-mv.st);f.block=false;f.counter=f.counterT>0;f.counterT=0;sfx('soco_ar',6);return true}
function bxDodge(f,back){if(!bxCanAct(f)||f.st<10)return;f.act=back?'bx_dodgeB':'bx_dodge';f.mv=null;f.actT=back?0.15:0.1;f.seq++;f.dodgeT=0.42;f.st-=10;f.block=false}
function bxTaunt(f){if(!bxCanAct(f))return;f.act='bx_taunt';f.mv=null;f.actT=0.1;f.seq++;f.st=Math.min(100,f.st+8)}
function bxHitCheck(f){ // na hora do soco, manda para quem controla o adversário
  const mv=BXMV[f.mv];if(!mv)return;while(f.hitIdx<mv.hits.length&&f.actT>=mv.hits[f.hitIdx]){const idx=f.hitIdx++;
    const o=bxOpp(f.id);if(!o)continue;const msg={t:'bxAtk',from:f.id,to:o.id,mv:f.mv,i:idx,x:f.x,z:f.z,yaw:f.yaw,st:f.st,counter:!!f.counter,sloppy:!!f.sloppy};
    if(BXF[o.id])bxReceive(BXF[o.id],msg);else netSend(msg)}}
function bxReceive(v,m){const mv=BXMV[m.mv];if(!mv)return;let res='hit',dmg=0;
  const d=Math.hypot(v.x-m.x,v.z-m.z),fx=Math.sin(m.yaw),fz=Math.cos(m.yaw),dot=((v.x-m.x)*fx+(v.z-m.z)*fz)/(d||1);
  if(v.down||RG.phase!=='fight')res='miss';
  else if(d>mv.reach+0.22||dot<0.55||(m.sloppy&&Math.random()<0.6))res='miss';
  else if(v.dodgeT>0){res='dodge';v.counterT=0.9}
  else{dmg=mv.dmg*(m.counter?1.5:1)*(0.55+0.45*Math.min(100,m.st+mv.st)/100);
    if(v.block&&v.st>0){if(mv.body){dmg*=0.6;v.st-=mv.dmg*0.9;res='hit'}else{dmg*=mv.breaks?0.45:0.15;v.st=Math.max(0,v.st-mv.dmg*0.7);res='block'}}
    if(mv.body)v.st=Math.max(0,v.st-mv.dmg*0.8);
    v.hp=Math.max(0,v.hp-dmg)}
  if(res==='hit'){v.act=mv.body?'bx_hitBody':(m.mv==='upper'?'bx_hitUp':'bx_hitHead');v.mv=null;v.actT=0.05;v.seq++;v.stun=0.28+dmg*0.018;v.block=false;
    if(v.hp<=0&&!v.down){v.down=true;v.kd++;v.downT=0;v.act='bx_ko';v.actT=0;v.seq++;bxKdMash=0}}
  const r={t:'bxRes',from:myId,a:m.from,v:v.id,mv:m.mv,res,dmg:+dmg.toFixed(1),hp:+v.hp.toFixed(1)};bxShowRes(r);netSend(r)}
function bxShowRes(r){const A=BXF[r.a];if(A&&(r.res==='hit'||r.res==='block'))A.score+=r.dmg;
  if(r.res==='hit'){sfx(r.dmg>10?'soco_forte':'soco',10);const v=bxState(r.v);if(v&&inGym(me.x))bxFlash(r.v,r.dmg)}
  else if(r.res==='block')sfx('bloqueio',8);else if(r.res==='dodge'&&(r.v===myId||r.a===myId))toast(r.v===myId?'Esquivou! Contra-ataque agora vale mais.':'Ele esquivou!');
  if(r.v===myId&&r.res==='hit')me.shake=Math.min(1.2,0.25+r.dmg*0.05)}
function bxFlash(id,dmg){const el=$('bxMsg');if(RG.phase!=='fight')return;if(dmg>=12){el.textContent='POW!';clearTimeout(bxFlash.t);bxFlash.t=setTimeout(()=>{if(el.textContent==='POW!')el.textContent=''},500)}}

/* ---------- comandos ---------- */
const bxKeys={};
function bxKey(e,down){bxKeys[e.code]=down;const f=BXF[myId];if(!f||!down||e.repeat)return;const sh=e.shiftKey;
  if(e.code==='KeyE'){bxGiveUp();return}
  if(f.down&&e.code==='Space'){bxKdMash=Math.min(110,bxKdMash+14);return}
  if(e.code==='KeyQ')bxStart(f,sh?'body':'hook');
  else if(e.code==='KeyF')bxStart(f,sh?'body':'upper');
  else if(e.code==='KeyR')bxStart(f,'combo');
  else if(e.code==='KeyC')bxDodge(f,bxKeys.KeyS);
  else if(e.code==='KeyZ')bxTaunt(f);
  else if(e.code==='KeyT'){e.preventDefault();openChat()}
  else if(e.code==='F1'){e.preventDefault();toggleHelp()}}
function bxMouse(btn,down,sh){const f=BXF[myId];if(!f||!down)return;if(btn===0)bxStart(f,sh?'body':'jab');else if(btn===2)bxStart(f,sh?'body':'cross')}

/* ---------- simulação local ---------- */
function bxStep(f,dt,ix,iz,blockHeld){
  const o=bxOpp(f.id),O=o&&bxState(o.id);
  if(O){f.yaw=Math.atan2(O.x-f.x,O.z-f.z)}
  if(f.stun>0)f.stun-=dt;if(f.dodgeT>0)f.dodgeT-=dt;if(f.counterT>0)f.counterT-=dt;if(f.cool>0)f.cool-=dt;
  if(f.down){f.downT+=dt;f.actT+=dt;
    if(f.upT>0){f.upT-=dt;if(f.upT<=0){f.down=false;f.act=null}}
    return}
  if(f.upT>0)f.upT-=dt;
  if(f.act){const mv=f.mv&&BXMV[f.mv];const rate=mv?mv.rate:(f.act.startsWith('bx_hit')?1.5:f.act==='bx_win'?1:f.act==='bx_up'?1.2:1.5);
    f.actT+=dt*rate;if(mv)bxHitCheck(f);
    const end=mv?mv.end:f.act==='bx_dodge'?0.95:f.act==='bx_dodgeB'?1.0:f.act==='bx_taunt'?1.5:f.act==='bx_win'?99:f.act==='bx_up'?2.5:0.9;
    if(f.actT>=end){f.act=null;f.mv=null;f.sloppy=false}}
  f.block=!!blockHeld&&!f.act&&f.stun<=0&&RG.phase==='fight';
  // anda: ix lado, iz frente(+)/trás(-), relativo ao adversário
  let sp=f.bot?BXLV[f.bot].spd:1.6;if(f.block)sp*=0.5;if(f.act&&f.mv)sp*=0.35;if(f.stun>0||(f.act&&f.act.startsWith('bx_hit')))sp=0;if(RG.phase!=='fight'&&RG.phase!=='wait')sp*=0.6;
  const fx=Math.sin(f.yaw),fz=Math.cos(f.yaw),rx=fz,rz=-fx;const l=Math.hypot(ix,iz)||1;
  const tx=(fx*iz+rx*ix)/l*sp,tz=(fz*iz+rz*ix)/l*sp;const k=1-Math.exp(-dt*10);f.vx+=(tx-f.vx)*k;f.vz+=(tz-f.vz)*k;
  f.x+=f.vx*dt;f.z+=f.vz*dt;
  if(f.act==='bx_dodgeB'&&f.actT<0.6){f.x-=fx*dt*0.9;f.z-=fz*dt*0.9}
  if(O){const dx=f.x-O.x,dz=f.z-O.z,d=Math.hypot(dx,dz);if(d<0.74&&d>1e-4){f.x=O.x+dx/d*0.74;f.z=O.z+dz/d*0.74}}
  f.x=clamp(f.x,RING.x-RING.in,RING.x+RING.in);f.z=clamp(f.z,RING.z-RING.in,RING.z+RING.in);
  f.st=Math.min(100,f.st+dt*(f.act?2:f.block?7:14))}
function bxBot(f,dt){const L=BXLV[f.bot],ai=f.ai,o=bxOpp(f.id),O=o&&bxState(o.id);if(!O)return [0,0,false];
  const d=Math.hypot(O.x-f.x,O.z-f.z);let ix=0,iz=0,blk=false;ai.t+=dt;
  if(f.down){if(f.upT>0)return [0,0,false];if(!ai.upAt){const [a,b]=L.up;ai.upAt=f.kd>=3?99:a+Math.random()*(b-a)}if(RG.phase==='kd'&&10-RG.t>=ai.upAt){ai.upAt=0;f.upT=1.4;f.act='bx_up';f.actT=0;f.seq++;f.hp=Math.max(18,40-f.kd*8);f.st=70}return [0,0,false]}
  // defesa: viu o soco começar
  const atk=O.mv&&BXMV[O.mv];
  if(atk&&O.seq!==ai.seenSeq){ai.seenSeq=O.seq;ai.react=performance.now()+L.react*1000*(0.7+Math.random()*0.6);ai.defend=Math.random()<L.def;ai.defKind=Math.random()<(f.st>25?0.45:0)?'dodge':'block'}
  let defending=false;
  if(atk&&ai.defend&&performance.now()>=ai.react){if(ai.defKind==='dodge'){bxDodge(f,Math.random()<0.4);ai.defend=false}else{blk=true;defending=true}}
  // distância ideal
  const want=f.st<30?1.25:0.86;iz=d>want+0.12?1:d<want-0.15?-1:0;
  if(ai.t>ai.next){ai.next=ai.t+0.8+Math.random()*1.4;ai.strafe=Math.random()<0.5?-1:1;if(Math.random()<0.25)ai.strafe=0}
  ix=ai.strafe*0.6;
  // perto da corda: anda para o meio
  const cx=RING.x-f.x,cz=RING.z-f.z;if(Math.hypot(cx,cz)>RING.in*0.85){ix=0;iz=1}
  // ataque
  if(!defending&&bxCanAct(f)&&f.cool<=0&&d<1.02&&f.st>22){
    if(Math.random()<L.agg*dt*3.2){let r=Math.random(),k='jab';
      if(O.block)k=Math.random()<0.55?'body':(Math.random()<0.5?'upper':'jab');
      else if(r<0.34)k='jab';else if(r<0.56)k='cross';else if(r<0.72)k='hook';else if(r<0.84)k='upper';else if(r<0.94)k='body';else k=f.st>60&&L.agg>0.5?'combo':'jab';
      if(O.down)k=null;
      if(k&&bxStart(f,k)){f.sloppy=Math.random()>L.acc;f.cool=(0.25+Math.random()*0.5)/L.agg}}}
  return [ix,iz,blk]}
function bxTick(dt,now){
  if(RG.phase!=='idle'&&RG.owner!==myId&&now-bxLastRing>6000)bxReset();
  bxOwnerTick(dt);
  for(const id in BXF){const f=BXF[id];let ix=0,iz=0,blk=false;
    if(id===myId){if(f.down){
        if(bxKdMash>=100&&RG.phase==='kd'&&f.kd<3){f.upT=1.4;f.act='bx_up';f.actT=0;f.seq++;f.hp=Math.max(18,40-f.kd*8);f.st=70;bxKdMash=0}bxKdMash=Math.max(0,bxKdMash-dt*8)}
      else if(!chatOpen){if(bxKeys.KeyW)iz+=1;if(bxKeys.KeyS)iz-=1;if(bxKeys.KeyA)ix-=1;if(bxKeys.KeyD)ix+=1;blk=!!bxKeys.Space}}
    else if(f.bot)[ix,iz,blk]=bxBot(f,dt);
    bxStep(f,dt,ix,iz,blk);
    if(online&&now-(f.sentT||0)>66){f.sentT=now;netSend({t:'bxF',f:{id:f.id,x:+f.x.toFixed(3),z:+f.z.toFixed(3),yaw:+f.yaw.toFixed(3),hp:+f.hp.toFixed(1),st:+f.st.toFixed(0),act:f.act,actT:+f.actT.toFixed(3),mv:f.mv,seq:f.seq,block:f.block,down:f.down,kd:f.kd,upT:f.upT,score:+f.score.toFixed(1),name:f.name,color:f.color,bot:f.bot}})}}
  for(const id in BXR){const f=BXR[id];if(now-f.at>4000){delete BXR[id];continue}if(f.act){const mv=f.mv&&BXMV[f.mv];f.actT+=dt*(mv?mv.rate:1.5)}}
  if(BXF[myId]){me.x=BXF[myId].x;me.z=BXF[myId].z;me.yaw=BXF[myId].yaw+Math.PI}
  bxAvatars(dt,now);bxHud(now)}

/* ---------- bonecos ---------- */
function bxAvState(f){if(!f)return null;let base='bx_idle';
  const sp=Math.hypot(f.vx||0,f.vz||0);if(sp>0.25&&!f.act){const fx=Math.sin(f.yaw),fz=Math.cos(f.yaw),fw=(f.vx*fx+f.vz*fz)/sp,sd=(f.vx*fz-f.vz*fx)/sp;
    base=Math.abs(fw)>=Math.abs(sd)?(fw>0?'bx_fwd':'bx_back'):(sd>0?'bx_right':'bx_left')}
  return {base,act:f.act,at:f.actT,block:f.block,down:f.down,seq:f.seq}}
function bxEnsureBot(info){let av=BXAV[info.id];if(av)return av;
  const root=new THREE.Group(),body=new THREE.Group();root.add(body);const col=PCOL[info.color%PCOL.length];
  const suit=makeSuit(col);body.add(suit);const label=makeLabel();root.add(label);
  av={id:info.id,root,body,suit,label,cue:new THREE.Object3D(),x:RING.x,z:RING.z,tx:RING.x,tz:RING.z,yaw:0,tyaw:0,pitch:0,mode:'ring',aim:0,pull:0,held:null,emote:null,emoteT:0,hitT:0,model:null};
  bxGroup.add(root);BXAV[info.id]=av;
  loadSkin('cj').then(tpl=>{if(!tpl||BXAV[info.id]!==av)return;try{const m=buildSkinned(tpl,col,SKINS.cj.norm);body.remove(av.suit);body.add(m);av.model=m;av.suit=m}catch(e){}});
  drawLabel(av,{name:info.name,color:info.color,alive:true},'boxeador');return av}
const bxGloveG=new THREE.SphereGeometry(0.062,14,10);
function bxGloves(av,col){if(!av.gloves){const m=mat(col==='#1d5ad6'?0x1d4fd0:0xc01818,0.35);av.gloves=[new THREE.Mesh(bxGloveG,m),new THREE.Mesh(bxGloveG,m)];av.gloves.forEach(g=>{g.scale.set(1,0.9,1.25);bxGroup.add(g)})}
  const mc=av.suit.userData&&av.suit.userData.mc;const on=!!(av.bx&&mc);
  av.gloves.forEach((g,i)=>{g.visible=on&&av.root.visible;if(!g.visible)return;const b=mc.slot[i?'handN':'handP'];if(!b)return;b.getWorldPosition(g.position);const f=mc.slot[i?'forearmN':'forearmP'];
    if(f){const fp=f.getWorldPosition(new THREE.Vector3());g.lookAt(g.position.clone().multiplyScalar(2).sub(fp));g.position.addScaledVector(g.position.clone().sub(fp).normalize(),0.04)}})}
function bxAvatars(dt,now){
  for(const id in avatars){const av=avatars[id];const f=bxState(id);av.bx=f&&RG.phase!=='idle'?bxAvState(f):null;
    if(av.bx&&id!==myId){av.tx=f.x;av.tz=f.z;av.tyaw=f.yaw+Math.PI}
    if(av.gloves||av.bx)bxGloves(av,RG.a&&RG.a.id===id?'#c01818':'#1d5ad6')}
  // robôs
  const bots=[RG.a,RG.b].filter(x=>x&&x.bot);for(const id in BXAV)if(!bots.some(b=>b.id===id)){bxGroup.remove(BXAV[id].root);if(BXAV[id].gloves)BXAV[id].gloves.forEach(g=>bxGroup.remove(g));delete BXAV[id]}
  for(const info of bots){const f=bxState(info.id);if(!f)continue;const av=bxEnsureBot(info);av.bx=bxAvState(f);
    const k=BXF[info.id]?1:1-Math.exp(-dt*12);av.x+=(f.x-av.x)*k;av.z+=(f.z-av.z)*k;av.yaw=f.yaw+Math.PI;av.spd=0;
    av.root.position.set(av.x,RING.y,av.z);av.root.rotation.y=av.yaw+Math.PI;av.root.visible=true;av.body.visible=!camInside(av.x,av.z,RING.y);
    if(av.label){const dx=camera.position.x-av.x,dz=camera.position.z-av.z;av.label.visible=!bxIn()&&dx*dx+dz*dz>1.7*1.7}
    try{animRig(av,dt,now,null)}catch(e){}
    bxGloves(av,RG.a&&RG.a.id===info.id?'#c01818':'#1d5ad6')}}
// chamado de dentro de animMocap: monta a pose de boxe
function bxAnim(av,mc,tgt,dt){const b=av.bx;
  if(b.down){mcSample(mc,b.act==='bx_up'?'bx_up':'bx_ko',b.act==='bx_up'?b.at:Math.min(1.45+b.at*1.3,4.8),tgt);return true}
  av.bxBT=(av.bxBT||0)+(dt||1/60)*(b.base==='bx_idle'?1:1.2);
  if(b.base!==av.bxBase){av.bxBase=b.base;av.bxBT=0}
  mcSample(mc,b.base,av.bxBT,tgt);
  if(b.act==='bx_up'){mcSample(mc,'bx_up',b.at,tgt);return true}
  if(b.act){const legs=b.act.startsWith('bx_hit')||b.act==='bx_win'||b.act==='bx_dodge'||b.act==='bx_dodgeB'||b.act==='bx_taunt'||b.act==='bx_combo';mcSample(mc,b.act,b.at,tgt,legs?null:UPPER)}
  else if(b.block)mcSample(mc,'bx_block',0.62,tgt,UPPER);
  return true}

/* ---------- câmera e tela ---------- */
function bxCam(cam){const f=BXF[myId];if(!f)return false;const o=bxOpp(myId),O=o&&bxState(o.id);
  // câmera meio de lado (como em jogo de boxe): os dois lutadores aparecem, você mais perto e de costas
  const fx=Math.sin(f.yaw),fz=Math.cos(f.yaw),rx=fz,rz=-fx;const mx=O?(f.x+O.x)/2:f.x+fx*0.4,mz=O?(f.z+O.z)/2:f.z+fz*0.4;
  const side=bxCam.side||(bxCam.side=1);const back=f.down?2.2:1.75,lat=f.down?1.4:1.55;
  let cx=mx-fx*back+rx*lat*side,cz=mz-fz*back+rz*lat*side;
  // não deixa a câmera ir muito para fora do ringue
  const lim=RING.in+1.1;cx=clamp(cx,RING.x-lim,RING.x+lim);cz=clamp(cz,RING.z-lim,RING.z+lim);
  const k=bxCam.p?0.12:1;bxCam.p=bxCam.p||new THREE.Vector3(cx,0,cz);bxCam.p.x+=(cx-bxCam.p.x)*k;bxCam.p.z+=(cz-bxCam.p.z)*k;
  cam.position.set(bxCam.p.x,RING.y+(f.down?2.0:1.75),bxCam.p.z);cam.lookAt(mx,RING.y+(f.down?0.5:1.1),mz);return true}
function bxHud(now){const hud=$('bxHud');const show=RG.phase!=='idle'&&(inGym(me.x)||bxIn());hud.classList.toggle('hidden',!show);document.body.classList.toggle('atRing',show);if(!show)return;
  const side=(info,el)=>{const f=info&&bxState(info.id);el.querySelector('.n').textContent=info?info.name:'esperando...';
    el.querySelector('.hp i').style.width=(f?f.hp:0)+'%';el.querySelector('.st i').style.width=(f?f.st:0)+'%';el.querySelector('.kd').textContent=f&&f.kd?'quedas: '+f.kd:''};
  side(RG.a,$('bxA'));side(RG.b,$('bxB'));
  const t=Math.max(0,Math.ceil(RG.t));$('bxT').textContent=RG.phase==='wait'?'esperando adversário':RG.phase==='kd'?'contagem: '+Math.min(10,Math.floor(10-RG.t)+1):RG.phase==='over'?'fim':'Round '+RG.round+'/'+BX_ROUNDS+' · '+Math.floor(t/60)+':'+String(t%60).padStart(2,'0');
  const f=BXF[myId];const meDown=f&&f.down&&RG.phase==='kd';$('bxUp').classList.toggle('hidden',!meDown);if(meDown)$('bxUp').querySelector('i').style.width=bxKdMash+'%';
  if(RG.phase==='kd'){const F=bxState(RG.kdId);$('bxMsg').textContent=(F?F.name:'')+' CAIU! '+Math.min(10,Math.floor(10-RG.t)+1)}
  else if(RG.phase==='wait')$('bxMsg').textContent='';
  $('bxHelp').classList.toggle('hidden',!bxIn())}
