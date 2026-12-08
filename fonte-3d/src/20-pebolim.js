/* ================= PEBOLIM (TOTÓ) =================
   Mesa 3D no lado direito do bar. 1x1 ou 2x2, com robôs; amigo da sala que chega pega o lugar de um robô.
   Quem manda na partida é o host da sala (ou você, no treino): ele roda a física e manda o estado para todos.
   Encaixe sem mexer nos outros arquivos: embrulha barE, barHint, barTick, onNet, onLeave, updateCamera e autoStance.
   Controles sentado: mouse para cima/baixo (ou W/S) empurra/puxa as barras · clique ou Espaço chuta ·
   botão direito (ou Shift) levanta os bonecos · E ou Esc sai. */
const PB={x:3.95,z:-0.95,y:0.86,L:1.10,W:0.62,GW:0.20};   // centro, altura do campo, comprimento (x), largura (z), boca do gol
const PB_R=0.0175,PB_FOOT=0.014,PB_REACH=0.065,PB_ROD_Y=0.09,PB_GOALS=5;
const PB_LV={facil:{nome:'Fácil',spd:1.0,react:0.28,aim:0.5,prize:20},medio:{nome:'Médio',spd:1.7,react:0.16,aim:0.3,prize:40},dificil:{nome:'Difícil',spd:2.6,react:0.08,aim:0.15,prize:80}};
const PB_NAMES=['Robô Canhota','Robô Zagueiro','Robô Matador','Robô Goleirão','Robô Peladeiro','Robô Cabeça'];
/* barras, da esquerda (gol do time A, x negativo) para a direita: [time, homens, curso]  0=A 1=B */
const PB_RODS=[[0,1,0.14],[0,2,0.16],[1,3,0.11],[0,5,0.06],[1,5,0.06],[0,3,0.11],[1,2,0.16],[1,1,0.14]].map(([team,n,travel],i)=>
  ({i,team,n,travel,x:-PB.L/2+(i+0.5)*PB.L/8,sp:n===1?0:n===2?0.24:n===3?0.2:0.12}));
const PB_TEAMCOL=[0xc0281e,0x1d4fd0],PB_TEAMNAME=['Vermelho','Azul'];
let pbG=null; // estado da partida (no host é a verdade; nos outros é o que chegou)
function pbNew(){return {ph:'idle',seats:[null,null,null,null],sc:[0,0],b:{x:0,z:0,vx:0,vz:0},rods:PB_RODS.map(()=>({z:0,th:0,kick:-1,lift:false,tz:0})),win:-1,seq:0,serveT:0,stillT:0,lastTouch:-1}}
pbG=pbNew();
let pbLeftAt=0,pbSeat=-1,pbU=0,pbKickReq=0,pbLift=false,pbSendT=0,pbStateT=0,pbPaid='',pbNpc={},pbMouseY=null;
const pbHost=()=>isHost||!online;
/* assentos: 0=A1 1=A2 2=B1 3=B2. A1/B1 ficam com goleiro e zaga; A2/B2 com meio e ataque. Se o parceiro não existe, um controla tudo. */
function pbTeamRods(team){return PB_RODS.filter(r=>r.team===team).map(r=>r.i)}
function pbCtrl(si){const s=pbG.seats,team=si<2?0:1,mate=si%2===0?si+1:si-1,rods=pbTeamRods(team);
  if(!s[mate])return rods;const back=rods.filter(i=>PB_RODS[i].n<=2);return si%2===0?back:rods.filter(i=>!back.includes(i))}
function pbSeatSpot(si){const team=si<2?0:1,side=team===0?-1:1,off=si%2===0?-0.28:0.28;return {x:PB.x+off*(team===0?1:-1),z:PB.z+side*0.72,yaw:team===0?Math.PI:0}}

/* ---------- mesa 3D ---------- */
const pbGroup=new THREE.Group();pbGroup.position.set(PB.x,0,PB.z);scene.add(pbGroup);
const pbRodMeshes=[],pbScoreTex=canvasTex(512,128,()=>{});
{const wood=mat(0x5a3418,0.5),dark=mat(0x1b120b,0.6),field=mat(0x1f7a3a,0.85),line=new THREE.MeshBasicMaterial({color:0xf2f2f2});
  const OL=PB.L+0.2,OW=PB.W+0.16,H=PB.y;
  box(OL,0.16,OW,wood,0,H-0.08,0,pbGroup);                                   // caixa (o campo fica em cima)
  for(const [dx,dz] of [[-1,-1],[1,-1],[-1,1],[1,1]])box(0.07,H-0.11,0.07,dark,dx*(OL/2-0.06),(H-0.11)/2,dz*(OW/2-0.06),pbGroup);
  box(OL-0.1,0.04,OW-0.1,dark,0,0.22,0,pbGroup);                               // travessa de baixo
  const f=new THREE.Mesh(new THREE.PlaneGeometry(PB.L,PB.W),field);f.rotation.x=-Math.PI/2;f.position.y=H+0.001;f.receiveShadow=true;pbGroup.add(f);
  const ln=(w,d,x,z)=>{const m=new THREE.Mesh(new THREE.PlaneGeometry(w,d),line);m.rotation.x=-Math.PI/2;m.position.set(x,H+0.002,z);pbGroup.add(m)};
  ln(0.004,PB.W,0,0);{const r=new THREE.Mesh(new THREE.RingGeometry(0.07,0.074,32),line);r.rotation.x=-Math.PI/2;r.position.y=H+0.002;pbGroup.add(r)}
  for(const s of [-1,1]){ln(0.004,0.3,s*(PB.L/2-0.09),0);ln(0.09,0.004,s*(PB.L/2-0.045),0.15);ln(0.09,0.004,s*(PB.L/2-0.045),-0.15)}
  // bordas (laterais e fundos com a boca do gol)
  for(const s of [-1,1])box(PB.L+0.08,0.13,0.04,wood,0,H+0.065,s*(PB.W/2+0.02),pbGroup);
  for(const s of [-1,1]){const seg=(PB.W-PB.GW)/2;for(const t of [-1,1])box(0.04,0.13,seg,wood,s*(PB.L/2+0.02),H+0.065,t*(PB.GW/2+seg/2),pbGroup);
    box(0.04,0.06,PB.GW,wood,s*(PB.L/2+0.02),H+0.1,0,pbGroup);                // trave de cima
    const net=new THREE.Mesh(new THREE.BoxGeometry(0.06,0.06,PB.GW),mat(0x0b0b0b,0.9));net.position.set(s*(PB.L/2+0.06),H+0.02,0);pbGroup.add(net)}
  // barras e bonecos
  const chrome=mat(0xd6d6d6,0.2,{metalness:0.9}),grip=mat(0x111111,0.7);
  for(const r of PB_RODS){const g=new THREE.Group();g.position.set(r.x,H+PB_ROD_Y,0);pbGroup.add(g);
    const rod=new THREE.Mesh(new THREE.CylinderGeometry(0.008,0.008,OW+0.5,10),chrome);rod.rotation.x=Math.PI/2;g.add(rod);
    const side=r.team===0?-1:1;const h=new THREE.Mesh(new THREE.CylinderGeometry(0.018,0.018,0.11,12),grip);h.rotation.x=Math.PI/2;h.position.z=side*(OW/2+0.2);g.add(h);
    const men=new THREE.Group();g.add(men);const col=mat(PB_TEAMCOL[r.team],0.45),skin=mat(0xf0c8a0,0.6);
    for(let k=0;k<r.n;k++){const m=new THREE.Group();m.position.z=(k-(r.n-1)/2)*r.sp;men.add(m);
      box(0.026,0.05,0.03,col,0,-0.035,0,m,true);const hd=new THREE.Mesh(new THREE.SphereGeometry(0.012,10,8),skin);hd.position.y=0.006;m.add(hd);
      box(0.02,0.03,0.022,col,0,-0.072,0,m,true)}
    pbRodMeshes.push({g,men})}
  const ball=new THREE.Mesh(new THREE.SphereGeometry(PB_R,16,12),mat(0xf4f4f0,0.35));ball.castShadow=true;ball.position.set(0,H+PB_R,0);pbGroup.add(ball);pbGroup.userData.ball=ball;
  // placar em cima de um poste
  const sc=new THREE.Mesh(new THREE.PlaneGeometry(0.6,0.15),new THREE.MeshBasicMaterial({map:pbScoreTex,transparent:true}));sc.position.set(0,H+0.55,0);pbGroup.add(sc);pbGroup.userData.score=sc;
  const lamp=new THREE.PointLight(0xffe0b0,4,2.2,1.6);lamp.position.set(0,H+0.9,0);pbGroup.add(lamp);
  collider(PB.x-OL/2,PB.x+OL/2,0,H+0.1,PB.z-OW/2,PB.z+OW/2)}
let pbScoreKey='';
function pbDrawScore(){const k=pbG.sc.join('x')+pbG.ph;if(k===pbScoreKey)return;pbScoreKey=k;const c=pbScoreTex.image,g=c.getContext('2d');g.clearRect(0,0,512,128);
  g.fillStyle='rgba(15,10,6,0.85)';g.fillRect(0,0,512,128);g.font='bold 64px Arial';g.textAlign='center';g.textBaseline='middle';
  g.fillStyle='#ff5a4a';g.fillText(pbG.sc[0],150,66);g.fillStyle='#fff';g.fillText('x',256,66);g.fillStyle='#5a8bff';g.fillText(pbG.sc[1],362,66);
  g.font='bold 22px Arial';g.fillStyle='#f5d27a';g.fillText(pbG.ph==='play'?'PEBOLIM':'PEBOLIM · E para jogar',256,16);pbScoreTex.needsUpdate=true;
  pbGroup.userData.score.lookAt(camera.position.x,pbGroup.userData.score.getWorldPosition(new THREE.Vector3()).y,camera.position.z)}

/* ---------- física (só no host) ---------- */
function pbFoot(r,rs,k){const zc=rs.z+(k-(r.n-1)/2)*r.sp;return {x:r.x+Math.sin(rs.th)*PB_REACH,z:zc,solid:Math.cos(rs.th)>0.55&&!rs.lift}}
function pbKickTh(rs,dir,dt){ // chute: arma, bate e volta
  if(rs.lift){rs.th+=(-1.4*dir-rs.th)*Math.min(1,dt*20);return}
  if(rs.kick<0){rs.th+=(0-rs.th)*Math.min(1,dt*12);return}
  rs.kick+=dt;const t=rs.kick;
  if(t<0.05)rs.th=-0.7*dir*(t/0.05);else if(t<0.11)rs.th=dir*(-0.7+1.9*((t-0.05)/0.06));else if(t<0.32)rs.th=dir*1.2*(1-(t-0.11)/0.21);else{rs.th=0;rs.kick=-1}}
function pbServe(toward){const b=pbG.b;b.x=0;b.z=(Math.random()<0.5?-1:1)*(PB.W/2-0.05);b.vx=(toward===0?-1:toward===1?1:(Math.random()<0.5?-1:1))*0.15;b.vz=-Math.sign(b.z)*0.45;pbG.stillT=0;sfx('click',6)}
function pbStep(h){const G=pbG,b=G.b;
  for(const r of PB_RODS){const rs=G.rods[r.i],dir=r.team===0?1:-1;
    const prev=[];for(let k=0;k<r.n;k++)prev.push(pbFoot(r,rs,k));
    const mz=rs.tz-rs.z,maxv=(rs.spd||3)*h;rs.z+=clamp(mz,-maxv,maxv);rs.z=clamp(rs.z,-r.travel,r.travel);pbKickTh(rs,dir,h);
    for(let k=0;k<r.n;k++){const f=pbFoot(r,rs,k);if(!f.solid)continue;const fvx=(f.x-prev[k].x)/h,fvz=(f.z-prev[k].z)/h;
      const dx=b.x-f.x,dz=b.z-f.z,d=Math.hypot(dx,dz),m=PB_R+PB_FOOT;if(d>=m||d<1e-6)continue;
      const nx=dx/d,nz=dz/d;b.x=f.x+nx*m;b.z=f.z+nz*m;const rvx=b.vx-fvx,rvz=b.vz-fvz,vn=rvx*nx+rvz*nz;
      if(vn<0){b.vx-=1.55*vn*nx;b.vz-=1.55*vn*nz;G.lastTouch=r.team;if(-vn>0.4)pbFx('ball',Math.min(12,-vn*4))}}}
  b.x+=b.vx*h;b.z+=b.vz*h;
  const sp=Math.hypot(b.vx,b.vz);if(sp>0){const ns=Math.max(0,sp*(1-0.35*h)-0.06*h);b.vx*=ns/sp;b.vz*=ns/sp}
  if(sp>5){b.vx*=5/sp;b.vz*=5/sp}
  // cantos inclinados: bola parada perto da parede rola para o meio
  if(Math.abs(b.z)>PB.W/2-0.04)b.vz-=Math.sign(b.z)*0.5*h;if(Math.abs(b.x)>PB.L/2-0.04&&Math.abs(b.z)>PB.GW/2)b.vx-=Math.sign(b.x)*0.5*h;
  const wz=PB.W/2-PB_R;if(Math.abs(b.z)>wz){b.z=Math.sign(b.z)*wz;if(b.vz*Math.sign(b.z)>0){if(Math.abs(b.vz)>0.5)pbFx('rail',Math.abs(b.vz)*3);b.vz*=-0.7}}
  const wx=PB.L/2-PB_R;if(Math.abs(b.x)>wx){
    if(Math.abs(b.z)<PB.GW/2-PB_R*0.4){if(Math.abs(b.x)>PB.L/2+0.03){pbGoal(b.x<0?1:0);return}}
    else{b.x=Math.sign(b.x)*wx;if(b.vx*Math.sign(b.x)>0){if(Math.abs(b.vx)>0.5)pbFx('rail',Math.abs(b.vx)*3);b.vx*=-0.7}}}}
function pbGoal(team){const G=pbG;G.sc[team]++;pbFx('goal',team);
  if(G.sc[team]>=PB_GOALS){G.ph='over';G.win=team;G.overT=6;G.seq++;pbBroadcast(true);return}
  G.b.x=0;G.b.z=0;G.b.vx=G.b.vz=0;G.serveT=1.2;G.serveTo=team===0?1:0;pbBroadcast(true)}
let pbFxQ=[];function pbFx(kind,v){if(online)pbFxQ.push([kind,v]);pbPlayFx(kind,v)}
function pbPlayFx(kind,v){if(kind==='ball')sfx('ball',v);else if(kind==='rail')sfx('rail',v);else if(kind==='goal'){sfx('pocket',14);const near=Math.hypot(me.x-PB.x,me.z-PB.z)<4;if(near){sfx('aplauso',10);pbBanner('GOL DO '+PB_TEAMNAME[v].toUpperCase()+'!',v)}}}

/* ---------- robôs ---------- */
function pbBotRod(r,rs,lv,dt){const L=PB_LV[lv]||PB_LV.medio,b=pbG.b,dir=r.team===0?1:-1;rs.spd=L.spd;
  rs.botT=(rs.botT||0)-dt;if(rs.botT>0)return;rs.botT=L.react*(0.6+Math.random()*0.8);
  // alinha o boneco mais perto com onde a bola vai estar
  const pz=clamp(b.z+b.vz*0.12,-PB.W/2,PB.W/2);let best=0,bd=1e9;
  for(let k=0;k<r.n;k++){const off=(k-(r.n-1)/2)*r.sp,want=clamp(pz-off,-r.travel,r.travel),d=Math.abs(pz-(want+off));if(d<bd||(Math.abs(d-bd)<1e-3&&Math.abs(want)<Math.abs(best))){bd=d;best=want}}
  // mira: desloca um pouco para a bola sair em direção ao meio do gol
  const aimOff=clamp(-b.z*0.06,-0.012,0.012)+(Math.random()-.5)*L.aim*0.03;rs.tz=best+aimOff;
  const ahead=(b.x-r.x)*dir;if(ahead>-0.02&&ahead<0.075&&bd<0.03&&rs.kick<0&&Math.random()<0.85)rs.kick=0;
  rs.lift=false;
  // bola atrás da barra e indo para o próprio gol: a barra da frente sobe para não atrapalhar o goleiro? (simples: não)
}
function pbHumanRods(si,u,kick,lift){const G=pbG;const rods=pbCtrl(si);const team=si<2?0:1;
  for(const i of rods){const r=PB_RODS[i],rs=G.rods[i];rs.tz=u*r.travel;rs.spd=4;rs.lift=!!lift}
  if(kick){let best=null,bd=1e9;for(const i of rods){const r=PB_RODS[i],dir=r.team===0?1:-1,ahead=(G.b.x-r.x)*dir,d=Math.abs(ahead-0.03);if(ahead>-0.04&&d<bd){bd=d;best=i}}
    if(best==null){for(const i of rods){const d=Math.abs(G.b.x-PB_RODS[i].x);if(d<bd){bd=d;best=i}}}
    if(best!=null&&G.rods[best].kick<0){G.rods[best].kick=0;G.rods[best].lift=false}}}

/* ---------- laço do host ---------- */
const pbIn={}; // entradas dos jogadores humanos remotos: id -> {u,kick,lift}
function pbHostTick(dt){const G=pbG;if(G.ph==='idle')return;
  if(G.ph==='over'){G.overT-=dt;if(G.overT<=0){pbReset();pbBroadcast(true)}return}
  for(let si=0;si<4;si++){const s=G.seats[si];if(!s)continue;
    if(s.bot){for(const i of pbCtrl(si))pbBotRod(PB_RODS[i],G.rods[i],s.bot,dt)}
    else if(s.id===myId){pbHumanRods(si,pbU,pbKickReq>0,pbLift);pbKickReq=0}
    else{const I=pbIn[s.id];if(I){pbHumanRods(si,I.u,I.kick,I.lift);I.kick=0}}}
  if(G.serveT>0){G.serveT-=dt;if(G.serveT<=0)pbServe(G.serveTo)}
  else{const n=4,h=Math.min(dt,0.05)/n;for(let k=0;k<n&&G.ph==='play'&&G.serveT<=0;k++)pbStep(h);
    const sp=Math.hypot(G.b.vx,G.b.vz);G.stillT=sp<0.05?G.stillT+dt:0;if(G.stillT>3.5){toast('Bola parada: saída de novo.');G.b.vx=G.b.vz=0;G.serveT=0.6;G.serveTo=-1;G.stillT=0}}
  pbStateT-=dt;if(pbStateT<=0){pbStateT=0.05;pbBroadcast(false)}}
function pbPack(){const G=pbG;return {t:'pbS',ph:G.ph,seats:G.seats,sc:G.sc,b:[+G.b.x.toFixed(4),+G.b.z.toFixed(4),+G.b.vx.toFixed(3),+G.b.vz.toFixed(3)],
  r:G.rods.map(r=>[+r.z.toFixed(4),+r.th.toFixed(3),r.lift?1:0]),win:G.win,seq:G.seq,fx:pbFxQ.splice(0)}}
function pbBroadcast(force){if(!online)return;netSend(pbPack())}
function pbReset(){const keep=pbG.seq;pbG=pbNew();pbG.seq=keep+1;pbScoreKey='';if(pbSeat>=0)pbStand(false)}

/* ---------- entrar / sair ---------- */
function pbStart(lv,mode2,oid,oname){ // quem pediu abre a mesa (vira A1); mode2: 2x2 com robôs
  const G=pbG;G.ph='play';G.lv=lv;G.sc=[0,0];G.win=-1;G.seq++;const nm=()=>PB_NAMES[Math.floor(Math.random()*PB_NAMES.length)];
  oid=oid||myId;G.seats=[{id:oid,name:String(oname||myName||'Você').slice(0,16)},mode2?{bot:lv,name:nm()+' ('+PB_LV[lv].nome+')',id:'PBB1'}:null,{bot:lv,name:nm()+' ('+PB_LV[lv].nome+')',id:'PBB2'},mode2?{bot:lv,name:nm()+' ('+PB_LV[lv].nome+')',id:'PBB3'}:null];
  G.b={x:0,z:0,vx:0,vz:0};G.serveT=1.0;G.serveTo=-1;G.rods=PB_RODS.map(()=>({z:0,th:0,kick:-1,lift:false,tz:0}));if(oid===myId)pbSit(0);pbBroadcast(true);log('&#9917; '+esc(G.seats[0].name)+' começou uma partida de pebolim.')}
function pbJoinReq(){if(pbHost())pbHostJoin(myId,myName);else netSend({t:'pbJoin',id:myId,name:myName})}
function pbHostJoin(id,name){const G=pbG;if(G.ph!=='play')return;if(G.seats.some(s=>s&&s.id===id))return;
  // pega o lugar de um robô: primeiro do time com menos humanos
  const humans=t=>[0,1].map(k=>G.seats[t*2+k]).filter(s=>s&&!s.bot).length;const order=humans(0)<=humans(1)?[0,1,2,3]:[2,3,0,1];
  let si=order.find(i=>G.seats[i]&&G.seats[i].bot);if(si==null)si=order.find(i=>!G.seats[i]);
  if(si==null){if(id===myId)toast('A mesa de pebolim está cheia.');else netSend({t:'pbDeny',id});return}
  G.seats[si]={id,name:String(name||'Jogador').slice(0,16)};pbBroadcast(true);if(id===myId)pbSit(si);
  log('&#9917; '+esc(G.seats[si].name)+' entrou no pebolim ('+PB_TEAMNAME[si<2?0:1]+').')}
function pbHostLeave(id){const G=pbG;const si=G.seats.findIndex(s=>s&&s.id===id);if(si<0)return;
  const anyHuman=G.seats.some((s,i)=>i!==si&&s&&!s.bot);
  if(!anyHuman){pbReset();pbBroadcast(true);return}
  const lv=G.lv||(G.seats.find(s=>s&&s.bot)||{bot:'medio'}).bot;G.seats[si]={bot:lv,name:PB_NAMES[si]+' ('+PB_LV[lv].nome+')',id:'PBB'+si};pbBroadcast(true)}
function pbSit(si){pbSeat=si;const sp=pbSeatSpot(si);me.x=sp.x;me.z=sp.z;me.yaw=sp.yaw;me.vx=me.vz=0;me.pitch=-0.5;
  dartMode=false;myGun.has=false;if(me.held)dropHeld();for(const k in keys)keys[k]=false;camTrans=0.5;
  document.exitPointerLock&&document.exitPointerLock();$('pbHud').classList.remove('hidden');pbHudDraw()}
function pbStand(send){if(pbSeat<0)return;pbSeat=-1;pbLeftAt=performance.now();$('pbHud').classList.add('hidden');me.z=PB.z+(me.z<PB.z?-1:1)*1.05;camTrans=0.4;
  if(send!==false){if(pbHost())pbHostLeave(myId);else netSend({t:'pbLeave',id:myId})}
  if(myTurnReady&&myTurnReady()){autoStance()}else requestLock()}
function pbMenu(){const G=pbG;if(pbSeat<0&&miniBusy()&&!(G.ph==='play'&&G.seats.some(s=>s&&s.id===myId))){toast('Termine o que está fazendo antes.');return}
  if(G.ph==='play'){const mine=G.seats.findIndex(s=>s&&s.id===myId);if(mine>=0){pbSit(mine);return}
    const free=G.seats.some(s=>!s||s.bot);if(!free){toast('A mesa de pebolim está cheia. Espere acabar.');return}
    barMenu('<h3>Pebolim</h3><p>Tem uma partida rolando. Quer entrar no lugar de um robô?</p><button data-m="join" class="gold">Entrar na partida</button>',v=>{if(v==='join')pbJoinReq()});return}
  if(G.ph==='over'){toast('Partida acabando, espere um instante.');return}
  barMenu('<h3>Pebolim</h3><p>Mouse para cima e para baixo mexe as barras, clique chuta, botão direito levanta os bonecos. Primeiro a fazer '+PB_GOALS+' gols vence.</p>'+
    '<p>1x1 contra robô:</p><div class="bxRow">'+Object.entries(PB_LV).map(([k,v])=>`<button data-m="1:${k}">${v.nome}<small>+${v.prize} fichas</small></button>`).join('')+'</div>'+
    '<p>2x2 (você e um robô contra dois robôs; amigos da sala entram no lugar dos robôs):</p><div class="bxRow">'+Object.entries(PB_LV).map(([k,v])=>`<button data-m="2:${k}">${v.nome}</button>`).join('')+'</div>',
    v=>{const [m,lv]=v.split(':');if(!PB_LV[lv])return;if(pbHost())pbStart(lv,m==='2');else netSend({t:'pbStart',id:myId,name:myName,lv,m2:m==='2'})})}
function pbNear(){return Math.hypot(me.x-PB.x,me.z-PB.z)<1.25&&pbSeat<0}

/* ---------- rede ---------- */
function pbNet(m){const G=pbG;
  if(m.t==='pbS'){if(pbHost())return;const wasSeat=pbSeat;Object.assign(G,{ph:m.ph,seats:m.seats,sc:m.sc,win:m.win});
    G.tb={x:m.b[0],z:m.b[1],vx:m.b[2],vz:m.b[3],at:performance.now()};m.r.forEach((r,i)=>{G.rods[i].tz=r[0];G.rods[i].tth=r[1];G.rods[i].lift=!!r[2]});
    if(m.seq!==G.seq){G.seq=m.seq}
    for(const f of m.fx||[])pbPlayFx(f[0],f[1]);
    const si=G.seats.findIndex(s=>s&&s.id===myId);if(si>=0&&wasSeat<0&&performance.now()-pbLeftAt<2500){}else if(si<0&&wasSeat>=0){pbSeat=-1;$('pbHud').classList.add('hidden');requestLock()}else if(si>=0&&wasSeat<0)pbSit(si);else if(si>=0)pbSeat=si;
    return}
  if(!pbHost())return;
  if(m.t==='pbIn'){pbIn[m.from]={u:clamp(+m.u||0,-1,1),kick:(pbIn[m.from]&&pbIn[m.from].kick)||m.k,lift:!!m.l};return}
  if(m.t==='pbJoin'){pbHostJoin(m.from,m.name);return}
  if(m.t==='pbLeave'){pbHostLeave(m.from);return}
  if(m.t==='pbStart'){if(G.ph!=='idle'||!PB_LV[m.lv])return;pbStart(m.lv,!!m.m2,m.from,m.name);return}}

/* ---------- por quadro (todos) ---------- */
function pbTick(dt,now){const G=pbG;pbTimerCheck();
  if(pbHost())pbHostTick(dt);
  else if(G.ph!=='idle'){ // interpola o que chegou do host
    if(G.tb){const age=(now-G.tb.at)/1000,tx=G.tb.x+G.tb.vx*Math.min(age,0.1),tz=G.tb.z+G.tb.vz*Math.min(age,0.1),k=1-Math.exp(-dt*18);G.b.x+=(tx-G.b.x)*k;G.b.z+=(tz-G.b.z)*k}
    G.rods.forEach((rs,i)=>{const k=1-Math.exp(-dt*20);rs.z+=(rs.tz-rs.z)*k;if(rs.tth!=null)rs.th+=(rs.tth-rs.th)*k});
    if(pbSeat>=0){pbSendT-=dt;if(pbSendT<=0||pbKickReq){pbSendT=0.033;netSend({t:'pbIn',u:+pbU.toFixed(3),k:pbKickReq?1:0,l:pbLift?1:0});pbKickReq=0}
      for(const i of pbCtrl(pbSeat)){const r=PB_RODS[i];G.rods[i].z+=(pbU*r.travel-G.rods[i].z)*Math.min(1,dt*25)}}}
  // desenho
  const H=PB.y;pbGroup.userData.ball.position.set(G.b.x,H+PB_R,G.b.z);pbGroup.userData.ball.visible=G.ph!=='idle';
  G.rods.forEach((rs,i)=>{const m=pbRodMeshes[i];m.g.position.z=rs.z;m.g.rotation.z=rs.th});
  pbDrawScore();pbGroup.userData.score.visible=pbSeat<0;document.body.classList.toggle('pbOn',pbSeat>=0);pbNpcTick(dt,now);
  if(G.ph==='over'&&pbPaid!==G.seq+'|'+G.win){pbPaid=G.seq+'|'+G.win;pbPay()}
  if(pbSeat>=0)pbHudDraw()}
function pbPay(){const G=pbG,si=G.seats.findIndex(s=>s&&s.id===myId);if(si<0)return;const team=si<2?0:1;
  const oppHuman=G.seats.some((s,i)=>s&&!s.bot&&(i<2?0:1)!==team);
  if(G.win===team){const bot=G.seats.find(s=>s&&s.bot);const prize=oppHuman?20:(bot?PB_LV[bot.bot].prize:20);Carteira.add(prize,'pebolim');toast('Vitória no pebolim! +'+prize+' fichas.');sfx('fichas',10)}
  else if(!oppHuman){Carteira.add(-10,'pebolim');toast('Perdeu do robô: '+G.sc[0]+' x '+G.sc[1]+'. -10 fichas.')} // perder pro robô custa: sem fichas infinitas
  else toast('Fim de jogo: '+G.sc[0]+' x '+G.sc[1]+'.');
  log('&#9917; Pebolim: '+PB_TEAMNAME[G.win]+' venceu por '+G.sc[0]+' x '+G.sc[1]+'.')}
function pbNpcTick(dt,now){const G=pbG;const want={};
  G.seats.forEach((s,i)=>{if(s&&s.bot)want[s.id]=i});
  for(const id in pbNpc)if(!(id in want)){scene.remove(pbNpc[id].root);delete pbNpc[id]}
  for(const id in want){const si=want[id],s=G.seats[si];let av=pbNpc[id];if(!av){av=pbNpc[id]=npcAvatar({id,name:s.name,color:si<2?0:1,sub:'pebolim'})}
    const sp=pbSeatSpot(si);av.x=sp.x;av.z=sp.z;av.yaw=sp.yaw;npcTick(av,dt,now)}}

/* ---------- tela do jogador sentado ---------- */
{const st=document.createElement('style');st.textContent=`#pbHud{position:fixed;left:50%;top:10px;transform:translateX(-50%);z-index:30;background:rgba(15,10,6,.82);color:#fff;border-radius:12px;padding:8px 16px;font:600 15px system-ui,sans-serif;text-align:center;pointer-events:none;min-width:320px}
#pbHud .sc{font-size:28px;font-weight:800}#pbHud .r{color:#ff6a5a}#pbHud .b{color:#6a9bff}#pbHud .h{font-size:12px;opacity:.8;font-weight:500;margin-top:2px}
#pbBanner{position:fixed;left:50%;top:38%;transform:translate(-50%,-50%) scale(1);z-index:31;font:900 64px system-ui,sans-serif;letter-spacing:2px;text-shadow:0 4px 0 #000,0 0 24px rgba(0,0,0,.6);pointer-events:none;opacity:0;transition:opacity .25s,transform .25s}
body.pbOn #hint,body.pbOn #ballNow,body.tcOn #hint,body.tcOn #ballNow{display:none!important}
#pbBanner.on{opacity:1;transform:translate(-50%,-50%) scale(1.12)}#pbHud.hidden,#tcUi.hidden{display:none!important}`;document.head.appendChild(st);
  const d=document.createElement('div');d.id='pbHud';d.className='hidden';document.body.appendChild(d);const b=document.createElement('div');b.id='pbBanner';document.body.appendChild(b)}
function pbHudDraw(){const G=pbG,el=$('pbHud');if(pbSeat<0)return;const team=pbSeat<2?0:1;const names=t=>[0,1].map(k=>G.seats[t*2+k]).filter(Boolean).map(s=>esc(s.name)).join(' + ');
  const h=`<div><span class="r">${names(0)}</span> &nbsp; <span class="sc"><span class="r">${G.sc[0]}</span> x <span class="b">${G.sc[1]}</span></span> &nbsp; <span class="b">${names(1)}</span></div>
  <div class="h">Você é do time ${PB_TEAMNAME[team]} e ataca para a esquerda da tela · mouse ↕ barras · clique chuta · botão direito levanta · E/Esc sai</div>`;
  if(el._h!==h){el._h=h;el.innerHTML=h}}
function pbBanner(txt,team){const b=$('pbBanner');b.textContent=txt;b.style.color=team===0?'#ff5a4a':'#6a9bff';b.classList.add('on');clearTimeout(pbBanner._t);pbBanner._t=setTimeout(()=>b.classList.remove('on'),1500)}

/* ---------- entrada (só quando você está na mesa) ---------- */
window.addEventListener('keydown',e=>{if(pbSeat<0||!inGame)return;if(e.target&&e.target.tagName==='INPUT')return;
  e.stopImmediatePropagation();
  if(e.code==='Escape'||(e.code==='KeyE'&&!e.repeat)){e.preventDefault();pbStand();return}
  if(e.code==='Space'&&!e.repeat){e.preventDefault();pbKickReq=1}
  if(e.code==='KeyW'||e.code==='ArrowUp')pbKeyDir=1;if(e.code==='KeyS'||e.code==='ArrowDown')pbKeyDir=-1;
  if(e.code==='ShiftLeft'||e.code==='ShiftRight')pbLift=true;
  if(e.code==='KeyT'){e.preventDefault();openChat()}},true);
let pbKeyDir=0;
window.addEventListener('keyup',e=>{if(pbSeat<0)return;if(e.code==='KeyW'||e.code==='KeyS'||e.code==='ArrowUp'||e.code==='ArrowDown')pbKeyDir=0;if(e.code==='ShiftLeft'||e.code==='ShiftRight')pbLift=false},true);
window.addEventListener('mousemove',e=>{if(pbSeat<0)return;const t=clamp(1-e.clientY/window.innerHeight*1.0,0,1)*2-1;   // cima da tela = longe de você
  pbU=clamp(t*1.25,-1,1)*(pbSeat<2?1:-1)},true);
window.addEventListener('mousedown',e=>{if(pbSeat<0||!inGame)return;if(e.target.closest&&e.target.closest('#bxMenu,#chatIn'))return;e.stopImmediatePropagation();if(e.button===0)pbKickReq=1;if(e.button===2)pbLift=true},true);
window.addEventListener('mouseup',e=>{if(pbSeat<0)return;if(e.button===2)pbLift=false},true);
window.addEventListener('click',e=>{if(pbSeat>=0&&e.target===canvas)e.stopImmediatePropagation()},true);
document.addEventListener('pointerlockchange',()=>{if(pbSeat>=0)$('pause').classList.add('hidden')});
function pbKeyTick(dt){if(pbSeat>=0&&pbKeyDir){pbU=clamp(pbU+pbKeyDir*(pbSeat<2?1:-1)*dt*2.2,-1,1)}}

/* ---------- encaixes no jogo ---------- */
try{if(typeof barE==='function'){const _barE=barE;barE=function(){if(pbNear())return pbMenu;return _barE()}}}catch(e){console.warn('encaixe barE',e)}
try{if(typeof barHint==='function'){const _barHint=barHint;barHint=function(){if(pbNear())return pbG.ph==='play'?'E: entrar no pebolim':'E: jogar pebolim (totó)';return _barHint()}}}catch(e){console.warn('encaixe barHint',e)}
try{if(typeof barTick==='function'){const _barTick=barTick;barTick=function(dt,now){_barTick(dt,now);try{pbKeyTick(dt);pbTick(dt,now)}catch(e){console.warn('pebolim',e)}}}}catch(e){console.warn('encaixe barTick',e)}
try{if(typeof onNet==='function'){const _onNet=onNet;onNet=function(m,fromConn,noRelay){if(m&&typeof m.t==='string'&&m.t.startsWith('pb')){if(isHost&&!noRelay)relay(m,m.from);if(m.t==='pbDeny'){if(m.id===myId)toast('A mesa de pebolim está cheia.');return}pbNet(m);return}return _onNet(m,fromConn,noRelay)}}}catch(e){console.warn('encaixe onNet',e)}
try{if(typeof onLeave==='function'){const _onLeave=onLeave;onLeave=function(id){try{if(pbHost())pbHostLeave(id)}catch(e){}return _onLeave(id)}}}catch(e){console.warn('encaixe onLeave',e)}
try{if(typeof updateCamera==='function'){const _uc=updateCamera;updateCamera=function(dt,sp){_uc(dt,sp);if(pbSeat<0||me.ko>0)return;const team=pbSeat<2?0:1,side=team===0?-1:1;
  const tp=new THREE.Vector3(PB.x,1.48,PB.z+side*0.78),k=camTrans>0?1-Math.exp(-dt*10):1;camera.position.lerp(tp,k);
  pbCamQ.position.copy(camera.position);pbCamQ.lookAt(PB.x,PB.y-0.05,PB.z-side*0.06);camera.quaternion.slerp(pbCamQ.quaternion,k)}}}catch(e){console.warn('encaixe updateCamera',e)}
const pbCamQ=new THREE.PerspectiveCamera(); // câmera auxiliar: lookAt de câmera aponta o -Z para o alvo
try{if(typeof autoStance==='function'){const _as=autoStance;autoStance=function(){if(pbSeat>=0){toast('Sua vez na sinuca! Aperte E para sair do pebolim.');return}return _as()}}}catch(e){console.warn('encaixe autoStance',e)}

/* partida de sinuca com tempo por tacada: faltando 8 s da sua vez, você sai do pebolim (um robô segura o lugar) */
function pbTimerCheck(){if(pbSeat<0||!S||!S.timer||S.over||moving||S.turn!==myId)return;const left=S.timer-(performance.now()-turnT)/1000;if(left<8&&left>0){pbStand();toast('Sua vez na sinuca!')}}
