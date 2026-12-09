/* ================= TRUCO NA MESA 3D =================
   Truco paulista (manilha pela vira), 1x1 ou 2x2 em duplas, até 12 pontos. Truco, seis, nove e doze;
   aceitar, correr ou aumentar; mão de onze e mão de ferro; carta coberta a partir da 2ª rodada.
   Senta e joga contra robôs; amigo da sala que sentar pega o lugar de um robô. O host da sala é o juiz:
   guarda o baralho, manda para cada um só as suas cartas e o resto da mesa para todos.
   Encaixe igual ao do pebolim (embrulha barE, barHint, barTick, onNet, onLeave, updateCamera, autoStance). */
const TC={x:-0.75,z:3.25,h:1.02,r:0.48};
const TC_LV={facil:{nome:'Fácil',bluff:0.04,acc:0.45,prize:30,smart:0.4},medio:{nome:'Médio',bluff:0.1,acc:0.55,prize:60,smart:0.75},dificil:{nome:'Difícil',bluff:0.16,acc:0.62,prize:120,smart:1}};
const TC_NAMES=['Seu Lunga','Dona Cida','Zé do Truco','Tião Blefe','Mané Zap','Biu Espadilha'];
const TC_RANKS=['4','5','6','7','Q','J','K','A','2','3'],TC_SUITS=['♦','♠','♥','♣'],TC_SUITN=['ouros','espadas','copas','paus'];
const TC_VALS=[1,3,6,9,12],TC_CALL={3:'TRUCO!',6:'SEIS!',9:'NOVE!',12:'DOZE!'};
let tcLeftAt=0,tcG=null,tcSeat=-1,tcHand=[],tcPartner=null,tcHidden=false,tcCover=false,tcEvSeen=0,tcPaid='',tcNpc={},tcPriv={},tcBotT=0;
const tcHost=()=>isHost||!online;
const tcRank=c=>Math.floor(c/4),tcSuit=c=>c%4,tcName=c=>TC_RANKS[tcRank(c)]+TC_SUITS[tcSuit(c)];
function tcNew(){return {ph:'idle',n:2,seats:[null,null,null,null],sc:[0,0],seq:0,ev:[],evId:tcG?tcG.evId:0,h:null}}
tcG=tcNew();
function tcActive(G){G=G||tcG;return G.n===2?[0,2]:[0,1,2,3]}
function tcTeam(si,G){G=G||tcG;return G.n===2?(si===0?0:1):si%2}
function tcNext(si,G){const a=tcActive(G);return a[(a.indexOf(si)+1)%a.length]}
function tcPow(c,man){if(c<0)return -1;return tcRank(c)===man?10+tcSuit(c):tcRank(c)}
function tcSeatPos(si){const a=[Math.PI/2,0,-Math.PI/2,Math.PI][si],R=0.8;return {x:TC.x+Math.cos(a)*R,z:TC.z+Math.sin(a)*R,yaw:Math.atan2(Math.cos(a),Math.sin(a))}}
function tcEv(k,o){const G=tcG;G.evId++;G.ev.push(Object.assign({id:G.evId,k},o));if(G.ev.length>12)G.ev.shift()}

/* ---------- mesa 3D ---------- */
const tcGroup=new THREE.Group();tcGroup.position.set(TC.x,0,TC.z);scene.add(tcGroup);
const tcCardGeo=new THREE.PlaneGeometry(0.11,0.155),tcTexCache={};
function tcCardCanvas(c,w,h){w=w||128;h=h||180;const cv=document.createElement('canvas');cv.width=w;cv.height=h;const g=cv.getContext('2d');const s=w/128;
  const rr=(x,y,ww,hh,r)=>{g.beginPath();g.moveTo(x+r,y);g.arcTo(x+ww,y,x+ww,y+hh,r);g.arcTo(x+ww,y+hh,x,y+hh,r);g.arcTo(x,y+hh,x,y,r);g.arcTo(x,y,x+ww,y,r);g.closePath()};
  if(c==null||c<0){g.fillStyle='#fff';rr(0,0,w,h,10*s);g.fill();g.fillStyle='#8a1a1a';rr(6*s,6*s,w-12*s,h-12*s,8*s);g.fill();g.strokeStyle='#e9c46a';g.lineWidth=2*s;
    for(let i=-h;i<w+h;i+=12*s){g.beginPath();g.moveTo(i,6*s);g.lineTo(i+h,h);g.stroke()}g.fillStyle='#e9c46a';g.font=`bold ${26*s}px Georgia`;g.textAlign='center';g.textBaseline='middle';g.fillText('BAR',w/2,h/2);return cv}
  const red=tcSuit(c)===0||tcSuit(c)===2,col=red?'#c8171e':'#111';g.fillStyle='#fbf8f0';rr(0,0,w,h,10*s);g.fill();g.strokeStyle='#bbb';g.lineWidth=2*s;rr(1,1,w-2,h-2,10*s);g.stroke();
  g.fillStyle=col;g.textAlign='center';g.textBaseline='middle';g.font=`bold ${30*s}px Georgia`;g.fillText(TC_RANKS[tcRank(c)],20*s,24*s);g.font=`${24*s}px serif`;g.fillText(TC_SUITS[tcSuit(c)],20*s,50*s);
  g.save();g.translate(w-20*s,h-24*s);g.rotate(Math.PI);g.font=`bold ${30*s}px Georgia`;g.fillText(TC_RANKS[tcRank(c)],0,0);g.font=`${24*s}px serif`;g.fillText(TC_SUITS[tcSuit(c)],0,26*s);g.restore();
  g.font=`${64*s}px serif`;g.fillText(TC_SUITS[tcSuit(c)],w/2,h/2+4*s);return cv}
function tcTex(c){const k=c==null||c<0?'back':c;if(!tcTexCache[k]){const t=new THREE.CanvasTexture(tcCardCanvas(c<0?null:c));t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;tcTexCache[k]=t}return tcTexCache[k]}
const tcCardsG=new THREE.Group();tcGroup.add(tcCardsG);
let tcScoreTex=canvasTex(512,160,()=>{}),tcScoreKey='';
{const wood=mat(0x3a2210,0.5),dark=mat(0x150d07,0.6),cloth=mat(0x7a1414,0.95);
  cyl(TC.r,TC.r,0.05,wood,0,TC.h-0.03,0,tcGroup,32);const top=new THREE.Mesh(new THREE.CircleGeometry(TC.r-0.03,40),cloth);top.rotation.x=-Math.PI/2;top.position.y=TC.h+0.0;tcGroup.add(top);
  cyl(0.05,0.06,TC.h-0.05,dark,0,(TC.h-0.05)/2,0,tcGroup,12);cyl(0.3,0.32,0.04,dark,0,0.02,0,tcGroup,24);
  const sc=new THREE.Mesh(new THREE.PlaneGeometry(0.7,0.22),new THREE.MeshBasicMaterial({map:tcScoreTex,transparent:true}));sc.position.set(0,TC.h+1.1,0);tcGroup.add(sc);tcGroup.userData.score=sc;
  const lamp=new THREE.PointLight(0xffd8a8,3.5,2.2,1.6);lamp.position.set(0,TC.h+0.75,0);tcGroup.add(lamp);
  const shade=new THREE.Mesh(new THREE.CylinderGeometry(0.08,0.24,0.16,20,1,true),mat(0x6a1010,0.5,{side:THREE.DoubleSide}));shade.position.set(0,TC.h+0.85-0.1,0);tcGroup.add(shade);
  collider(TC.x-TC.r,TC.x+TC.r,0,TC.h,TC.z-TC.r,TC.z+TC.r)}
function tcDrawScore(){const G=tcG,k=G.sc.join()+G.ph+(G.h?G.h.value:'');if(k===tcScoreKey)return;tcScoreKey=k;const c=tcScoreTex.image,g=c.getContext('2d');g.clearRect(0,0,512,160);
  g.fillStyle='rgba(20,8,6,.85)';g.fillRect(0,0,512,160);g.textAlign='center';g.textBaseline='middle';g.fillStyle='#f5d27a';g.font='bold 30px Georgia';g.fillText('TRUCO',256,28);
  g.font='bold 60px Georgia';g.fillStyle='#fff';g.fillText(G.ph==='idle'?'E para jogar':G.sc[0]+'  x  '+G.sc[1],256,98);
  if(G.h&&G.ph==='play'){g.font='bold 22px Arial';g.fillStyle='#f5d27a';g.fillText('mão valendo '+G.h.value,256,145)}tcScoreTex.needsUpdate=true}
function tcRender(){ // cartas na mesa: jogadas, vira, e as mãos viradas dos outros
  while(tcCardsG.children.length){const o=tcCardsG.children[0];o.material.dispose();tcCardsG.remove(o)}const G=tcG;if(G.ph!=='play'||!G.h)return;const H=G.h;
  const put=(c,x,z,rot,y,face)=>{const m=new THREE.Mesh(tcCardGeo,new THREE.MeshStandardMaterial({map:tcTex(face?c:-1),roughness:0.6}));m.rotation.x=-Math.PI/2;m.rotation.z=rot;m.position.set(x,TC.h+0.002+(y||0),z);tcCardsG.add(m);return m};
  // baralho e vira no centro
  for(let i=0;i<4;i++)put(-1,-0.07,0,0.1,i*0.002,false);put(H.vira,0.07,0,-0.25,0.001,true);
  // cartas jogadas na rodada atual (e a última rodada, mais apagada)
  const cur=H.played[H.played.length-1]||[];
  cur.forEach((p,j)=>{const sp=tcSeatPos(p.s),dx=(sp.x-TC.x),dz=(sp.z-TC.z),l=Math.hypot(dx,dz);put(p.cov?-1:p.c,dx/l*0.2,dz/l*0.2,Math.atan2(dx,dz)+((p.s*37+j*11)%7-3)*0.05,0.004+j*0.001,!p.cov)});
  // mãos dos outros, viradas para baixo
  for(const si of tcActive()){if(si===tcSeat)continue;const sp=tcSeatPos(si),dx=(sp.x-TC.x),dz=(sp.z-TC.z),l=Math.hypot(dx,dz),n=(H.cnt||[])[si]||0;
    for(let k=0;k<n;k++){const off=(k-(n-1)/2)*0.06,px=-dz/l*off,pz=dx/l*off;put(-1,dx/l*0.38+px,dz/l*0.38+pz,Math.atan2(dx,dz),0.003+k*0.001,false)}}}

/* ---------- regras (só no host) ---------- */
function tcDeal(){const G=tcG,H={};const deck=[...Array(40).keys()];for(let i=deck.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[deck[i],deck[j]]=[deck[j],deck[i]]}
  H.dealer=G.h?tcNext(G.h.dealer):tcActive()[Math.floor(Math.random()*tcActive().length)];H.hands=[[],[],[],[]];for(const si of tcActive())H.hands[si]=deck.splice(0,3);
  H.vira=deck.pop();H.man=(tcRank(H.vira)+1)%10;H.turn=tcNext(H.dealer);H.lead=H.turn;H.played=[[]];H.res=[];H.value=1;H.lastRaise=-1;H.pend=null;H.botAt=0;
  const on=G.sc.map(s=>s===11);H.ferro=on[0]&&on[1];H.onze=!H.ferro&&(on[0]||on[1])?(on[0]?0:1):-1;H.onzeDecided=H.onze<0;
  G.h=H;tcEv('deal',{});tcSync()}
function tcCanRaise(si){const H=tcG.h;if(!H||H.pend||H.onze>=0||H.ferro||!H.onzeDecided)return false;if(H.turn!==si||H.value>=12)return false;return H.lastRaise!==tcTeam(si)}
function tcCanPlay(si){const H=tcG.h;return !!(H&&!H.pend&&H.onzeDecided&&H.turn===si&&tcG.ph==='play')}
function tcAct(si,a,i,cov){const G=tcG,H=G.h;if(!H||G.ph!=='play')return;const team=tcTeam(si);
  if(a==='onze'||a==='onzeRun'){if(H.onzeDecided||team!==H.onze)return;H.onzeDecided=true;
    if(a==='onzeRun'){tcEv('msg',{t:tcSeatName(si)+' correu da mão de onze.'});tcScore(1-team,1);return}
    H.value=3;tcEv('msg',{t:'Mão de onze: '+tcSeatName(si)+' resolveu jogar (vale 3).'});tcSync();return}
  if(a==='play'){if(!tcCanPlay(si))return;const hand=H.hands[si];if(i<0||i>=hand.length)return;const c=hand.splice(i,1)[0];
    const cur=H.played[H.played.length-1];cur.push({s:si,c,cov:!!cov&&H.played.length>1});sfx('carta',8);
    if(cur.length<tcActive().length){H.turn=tcNext(si);tcSync();return}
    tcCloseRound();return}
  if(a==='truco'){if(!tcCanRaise(si))return;const v=TC_VALS[TC_VALS.indexOf(H.value)+1];H.pend={by:si,team,to:v};tcBotT=Math.max(tcBotT,1.7);tcEv('call',{s:si,v});tcSync();return}
  if(a==='accept'||a==='run'||a==='raise'){const P=H.pend;if(!P||team===P.team)return;
    if(a==='accept'){H.value=P.to;H.lastRaise=P.team;H.pend=null;tcEv('accept',{s:si,v:H.value});tcSync();return}
    if(a==='run'){H.pend=null;tcEv('run',{s:si});tcScore(P.team,H.value);return}
    if(a==='raise'){if(P.to>=12)return;const v=TC_VALS[TC_VALS.indexOf(P.to)+1];H.value=P.to;H.lastRaise=P.team;H.pend={by:si,team,to:v};tcBotT=Math.max(tcBotT,1.7);tcEv('call',{s:si,v});tcSync();return}}}
function tcCloseRound(){const G=tcG,H=G.h,cur=H.played[H.played.length-1];let best=-2,who=[];
  for(const p of cur){const pw=p.cov?-1:tcPow(p.c,H.man);if(pw>best){best=pw;who=[p]}else if(pw===best)who.push(p)}
  const teams=[...new Set(who.map(p=>tcTeam(p.s)))];const r=teams.length===1&&best>=0?teams[0]:'t';H.res.push(r);
  tcEv('round',{r,s:who[0].s});const w=tcHandWinner(H.res);
  if(w!==undefined){if(w===null){tcEv('msg',{t:'Empatou tudo: ninguém marca.'});tcNextHand(1.6);return}tcScore(w,H.value);return}
  H.played.push([]);H.turn=r==='t'?who[0].s:who[0].s;H.lead=H.turn;tcSync()}
function tcHandWinner(r){const c=[0,0];for(const x of r)if(x!=='t')c[x]++;if(c[0]>=2)return 0;if(c[1]>=2)return 1;
  if(r.length>=2){if(r[0]==='t'&&r[1]!=='t')return r[1];if(r[0]!=='t'&&r[1]==='t')return r[0]}
  if(r.length===3){if(r[2]!=='t')return r[2];return r[0]!=='t'?r[0]:(r[1]!=='t'?r[1]:null)}return undefined}
function tcScore(team,v){const G=tcG;G.sc[team]=Math.min(12,G.sc[team]+v);tcEv('hand',{team,v});
  if(G.sc[team]>=12){G.ph='over';G.win=team;G.overT=7;G.seq++;tcEv('over',{team});tcSync();return}tcNextHand(2.2)}
function tcNextHand(delay){const G=tcG;G.h.pend=null;G.h.turn=-1;G.waitT=delay;tcSync()}
function tcSeatName(si){const s=tcG.seats[si];return s?s.name:'?'}

/* ---------- robôs ---------- */
function tcStrength(hand,man){let s=0;for(const c of hand){const p=tcPow(c,man);s+=p>=10?3+(p-10)*0.5:p/9*2}return s}
function tcBotThink(si){const G=tcG,H=G.h,s=G.seats[si],L=TC_LV[s.bot]||TC_LV.medio,team=tcTeam(si),hand=H.hands[si],man=H.man;
  if(H.onze===team&&!H.onzeDecided){if(tcActive().some(x=>tcTeam(x)===team&&G.seats[x]&&!G.seats[x].bot))return false;tcAct(si,tcStrength(hand,man)>=3.2-L.smart*0.6||Math.random()<0.25?'onze':'onzeRun');return true}
  if(H.pend&&H.pend.team!==team){ // alguém da sua dupla é humano? então quem decide é o humano
    if(tcActive().some(x=>tcTeam(x)===team&&G.seats[x]&&!G.seats[x].bot))return false;
    const st=tcStrength(hand,man)+(H.res.filter(r=>r===team).length)*1.5-(H.res.filter(r=>r===1-team).length)*1.5;const need=1.6+H.pend.to*0.18-L.smart*0.4;
    if(st>need+2.2&&H.pend.to<12&&Math.random()<0.6)tcAct(si,'raise');else if(st>=need||Math.random()<0.12)tcAct(si,'accept');else tcAct(si,'run');return true}
  if(H.turn!==si||H.pend||!H.onzeDecided)return false;
  const st=tcStrength(hand,man)+(H.res.filter(r=>r===team).length)*1.6;
  if(tcCanRaise(si)&&(st>3.6+H.value*0.25-L.smart*0.3&&Math.random()<0.55||Math.random()<L.bluff*(H.value===1?1:0.4))){tcAct(si,'truco');return true}
  const cur=H.played[H.played.length-1];let best=-2,bestTeam=null;for(const p of cur){const pw=p.cov?-1:tcPow(p.c,man);if(pw>best){best=pw;bestTeam=tcTeam(p.s)}else if(pw===best&&tcTeam(p.s)!==bestTeam)bestTeam='t'}
  const pw=hand.map(c=>tcPow(c,man)),ord=hand.map((c,i)=>i).sort((a,b)=>pw[a]-pw[b]),lowest=ord[0],highest=ord[ord.length-1];
  let pick;
  if(!cur.length){ // abrindo a rodada: na 1ª guarda a melhor e joga a do meio; depois joga a mais forte
    pick=H.played.length===1&&ord.length>2?ord[1]:highest;if(H.played.length===1&&Math.random()>L.smart)pick=ord[Math.floor(Math.random()*ord.length)]}
  else if(bestTeam===team&&best>=7)pick=lowest;
  else{const beat=ord.filter(i=>pw[i]>best);pick=beat.length?beat[0]:lowest}
  tcAct(si,'play',pick,false);return true}
function tcHostTick(dt){const G=tcG;if(G.ph==='idle')return;
  if(G.ph==='over'){G.overT-=dt;if(G.overT<=0){const seq=G.seq;tcG=tcNew();tcG.seq=seq+1;tcScoreKey='';if(tcSeat>=0)tcStand(false);tcSync()}return}
  if(G.waitT>0){G.waitT-=dt;if(G.waitT<=0){tcDeal()}return}
  if(!G.h)return;tcBotT-=dt;if(tcBotT>0)return;
  for(const si of tcActive()){const s=G.seats[si];if(!s||!s.bot)continue;if(tcBotThink(si)){tcBotT=0.9+Math.random()*0.8;return}}
  tcBotT=0.25}
/* estado público + mãos particulares */
function tcPub(){const G=tcG,H=G.h;const o={t:'tcS',ph:G.ph,n:G.n,seats:G.seats,sc:G.sc,seq:G.seq,ev:G.ev,win:G.win};
  if(H)o.h={vira:H.vira,man:H.man,turn:H.turn,played:H.played.map(r=>r.map(p=>({s:p.s,c:p.cov?-1:p.c,cov:p.cov}))),res:H.res,value:H.value,pend:H.pend,lastRaise:H.lastRaise,onze:H.onze,onzeDecided:H.onzeDecided,ferro:H.ferro,cnt:H.hands.map(h=>h.length),dealer:H.dealer};
  return o}
function tcPrivFor(si){const G=tcG,H=G.h;if(!H)return {t:'tcH',seat:si,cards:[]};const team=tcTeam(si);
  const partner=G.n===4&&H.onze===team&&!H.onzeDecided?H.hands[(si+2)%4]:null;return {t:'tcH',seat:si,cards:H.ferro?H.hands[si].map(()=>-1):H.hands[si].slice(),partner,hidden:H.ferro}}
function tcSync(){const G=tcG;tcApplyPub(tcPub());const mine=G.seats.findIndex(s=>s&&s.id===myId);if(mine>=0)tcApplyPriv(tcPrivFor(mine));
  if(!online)return;netSend(tcPub());G.seats.forEach((s,i)=>{if(s&&!s.bot&&s.id!==myId)sendTo(s.id,Object.assign(tcPrivFor(i),{to:s.id}))})}

/* ---------- entrar / sair ---------- */
function tcStart(lv,n,oid,oname){const G=tcG;oid=oid||myId;G.ph='play';G.lv=lv;G.n=n;G.sc=[0,0];G.win=-1;G.seq++;G.h=null;G.ev=[];
  const used=new Set();const nm=()=>{let x;do{x=TC_NAMES[Math.floor(Math.random()*TC_NAMES.length)]}while(used.has(x));used.add(x);return x+' ('+TC_LV[lv].nome+')'};
  G.seats=[null,null,null,null];G.seats[0]={id:oid,name:String(oname||myName||'Você').slice(0,16)};for(const si of tcActive())if(si!==0)G.seats[si]={id:'TRB'+si,bot:lv,name:nm()};
  log('&#9827; '+esc(G.seats[0].name)+' sentou para jogar truco ('+(n===2?'1x1':'2x2')+').');tcDeal();if(oid===myId)tcSit(0)}
function tcHostJoin(id,name,want){const G=tcG;if(G.ph!=='play')return;if(G.seats.some(s=>s&&s.id===id))return;
  let si=want!=null&&G.seats[want]&&G.seats[want].bot?want:tcActive().find(i=>G.seats[i]&&G.seats[i].bot);
  if(si==null){if(id!==myId)netSend({t:'tcDeny',id});else toast('A mesa de truco está cheia.');return}
  G.seats[si]={id,name:String(name||'Jogador').slice(0,16)};tcEv('msg',{t:G.seats[si].name+' sentou no lugar do robô.'});tcSync();if(id===myId)tcSit(si)}
function tcHostLeave(id){const G=tcG;const si=G.seats.findIndex(s=>s&&s.id===id);if(si<0)return;
  if(!G.seats.some((s,i)=>i!==si&&s&&!s.bot)){const seq=G.seq;tcG=tcNew();tcG.seq=seq+1;tcScoreKey='';tcSync();return}
  const lv=G.lv||(G.seats.find(s=>s&&s.bot)||{bot:'medio'}).bot;G.seats[si]={id:'TRB'+si,bot:lv,name:TC_NAMES[si]+' ('+TC_LV[lv].nome+')'};tcEv('msg',{t:'Um robô assumiu o lugar vago.'});tcSync()}
function tcSit(si){tcSeat=si;const sp=tcSeatPos(si);me.x=sp.x;me.z=sp.z;me.yaw=sp.yaw;me.vx=me.vz=0;me.pitch=-0.6;
  dartMode=false;myGun.has=false;if(me.held)dropHeld();for(const k in keys)keys[k]=false;camTrans=0.5;document.exitPointerLock&&document.exitPointerLock();
  $('tcUi').classList.remove('hidden');document.body.classList.add('tcOn');tcUi()}
function tcStand(send){if(tcSeat<0)return;tcSeat=-1;tcLeftAt=performance.now();$('tcUi').classList.add('hidden');document.body.classList.remove('tcOn');
  me.x=TC.x+(me.x-TC.x)*1.5;me.z=TC.z+(me.z-TC.z)*1.5;camTrans=0.4;
  if(send!==false){if(tcHost())tcHostLeave(myId);else netSend({t:'tcLeave',id:myId})}
  if(myTurnReady&&myTurnReady())autoStance();else requestLock()}
function tcSend(a,i,cov){if(tcSeat<0)return;if(tcHost())tcAct(tcSeat,a,i,cov);else netSend({t:'tcA',a,i,cov:!!cov})}
function tcMenu(){const G=tcG;if(tcSeat<0&&miniBusy()&&!(G.ph==='play'&&G.seats.some(s=>s&&s.id===myId))){toast('Termine o que está fazendo antes.');return}
  if(G.ph==='play'){const mine=G.seats.findIndex(s=>s&&s.id===myId);if(mine>=0){tcSit(mine);return}
    const bots=tcActive().filter(i=>G.seats[i]&&G.seats[i].bot);if(!bots.length){toast('A mesa de truco está cheia.');return}
    barMenu('<h3>Truco</h3><p>Tem jogo rolando ('+G.sc[0]+' x '+G.sc[1]+'). Sentar no lugar de qual robô?</p>'+bots.map(i=>`<button data-m="j:${i}">${esc(G.seats[i].name)}<small>dupla ${tcTeam(i)===0?'1':'2'}</small></button>`).join(''),
      v=>{const si=+v.split(':')[1];if(tcHost())tcHostJoin(myId,myName,si);else netSend({t:'tcJoin',name:myName,want:si})});return}
  if(G.ph==='over'){toast('Partida acabando, espere um instante.');return}
  barMenu('<h3>Truco</h3><p>Truco paulista, manilha pela vira, até 12 pontos. Clique na carta para jogar; os botões pedem truco, aceitam, correm ou aumentam.</p>'+
    '<p>1x1 contra robô:</p><div class="bxRow">'+Object.entries(TC_LV).map(([k,v])=>`<button data-m="2:${k}">${v.nome}<small>+${v.prize} fichas</small></button>`).join('')+'</div>'+
    '<p>2x2 em duplas (você e um robô contra dois robôs; amigos entram no lugar dos robôs):</p><div class="bxRow">'+Object.entries(TC_LV).map(([k,v])=>`<button data-m="4:${k}">${v.nome}</button>`).join('')+'</div>',
    v=>{const [n,lv]=v.split(':');if(!TC_LV[lv])return;if(tcHost())tcStart(lv,+n);else netSend({t:'tcStart',lv,n:+n,name:myName})})}
function tcNear(){const d=Math.hypot(me.x-TC.x,me.z-TC.z);if(typeof nearRack==='function'&&nearRack()&&Math.hypot(me.x-RACK.x,me.z-(RACK.z-0.45))<d)return false;return d<1.3&&tcSeat<0} // mais perto do suporte de tacos: E abre a lojinha

/* ---------- o que chega (todos) ---------- */
function tcApplyPub(m){const G=tcG;if(!tcHost()){G.ph=m.ph;G.n=m.n;G.seats=m.seats;G.sc=m.sc;G.seq=m.seq;G.win=m.win;G.h=m.h||null}
  const fresh=(m.ev||[]).filter(e=>e.id>tcEvSeen);if(fresh.length){tcEvSeen=fresh[fresh.length-1].id;for(const e of fresh)tcOnEv(e)}
  const mine=G.seats.findIndex(s=>s&&s.id===myId);
  if(mine>=0&&tcSeat<0&&performance.now()-tcLeftAt<2500)return;
  if(mine<0&&tcSeat>=0){tcSeat=-1;$('tcUi').classList.add('hidden');document.body.classList.remove('tcOn');requestLock()}else if(mine>=0&&tcSeat<0)tcSit(mine);else if(mine>=0)tcSeat=mine;
  if(G.ph==='over'&&tcPaid!==G.seq+'|'+G.win){tcPaid=G.seq+'|'+G.win;tcPay()}
  tcRender();tcUi()}
function tcApplyPriv(m){if(m.to&&m.to!==myId)return;tcHand=m.cards||[];tcPartner=m.partner||null;tcHidden=!!m.hidden;tcUi();tcRender()}
function tcOnEv(e){const G=tcG,near=Math.hypot(me.x-TC.x,me.z-TC.z)<5||tcSeat>=0;
  if(e.k==='call'){const t=TC_CALL[e.v]||'TRUCO!';if(near){tcBanner(t,tcTeam(e.s));sfx('soco_forte',14);sfx('sino',8)}tcShout(e.s,t);tcGesture(e.s,'provocar');log('&#9827; '+esc(tcSeatName(e.s))+' pediu '+t.toLowerCase())}
  else if(e.k==='accept'){if(near)tcBanner('ACEITO! vale '+e.v,tcTeam(e.s),true);tcShout(e.s,'Desce!')}
  else if(e.k==='run'){if(near)tcBanner('CORREU!',tcTeam(e.s),true);tcShout(e.s,'Corri...')}
  else if(e.k==='hand'){if(near){tcBanner((tcSeat>=0&&tcTeam(tcSeat)===e.team?'Nós':'Eles')+' +'+e.v,e.team,true);sfx('fichas',8)}}
  else if(e.k==='round'){if(near&&tcSeat>=0)tcMsg(e.r==='t'?'Empachou (empate)':(tcTeam(tcSeat)===e.r?'Nossa rodada':'Rodada deles'))}
  else if(e.k==='over'){if(near){tcBanner((tcSeat>=0?(tcTeam(tcSeat)===e.team?'VITÓRIA!':'PERDEMOS'):'FIM'),e.team);sfx('aplauso',12)}log('&#9827; Truco: dupla '+(e.team+1)+' venceu por '+G.sc[0]+' x '+G.sc[1]+'.')}
  else if(e.k==='msg'){if(near&&tcSeat>=0)tcMsg(e.t)}
  else if(e.k==='deal'){if(near)sfx('carta',10)}}
function tcGesture(si,kind){const s=tcG.seats[si];if(!s)return;if(s.bot){const av=tcNpc[s.id];if(av){av.emote=kind;av.emoteT=2}}else if(s.id===myId){netSend({t:'emote',kind})}} // o seu boneco faz o gesto para os outros (na sua tela a câmera não sai da mesa)
function tcPay(){const G=tcG,si=G.seats.findIndex(s=>s&&s.id===myId);if(si<0)return;const team=tcTeam(si);
  if(G.win===team){const oppHuman=tcActive().some(i=>tcTeam(i)!==team&&G.seats[i]&&!G.seats[i].bot);const bot=G.seats.find(s=>s&&s.bot);
    const prize=oppHuman?30:(bot?TC_LV[bot.bot].prize:30);Carteira.add(prize,'truco');toast('Ganhou no truco! +'+prize+' fichas.');sfx('fichas',10)}
  else if(!tcActive().some(i=>tcTeam(i)!==team&&G.seats[i]&&!G.seats[i].bot)){Carteira.add(-15,'truco');toast('Perdeu o truco para os robôs. -15 fichas.')}}
function tcNet(m){
  if(m.t==='tcS'){if(tcHost())return;tcApplyPub(m);return}
  if(m.t==='tcH'){if(tcHost())return;tcApplyPriv(m);return}
  if(m.t==='tcDeny'){if(m.id===myId)toast('A mesa de truco está cheia.');return}
  if(!tcHost())return;const G=tcG;
  if(m.t==='tcA'){const si=G.seats.findIndex(s=>s&&s.id===m.from);if(si>=0)tcAct(si,m.a,m.i|0,m.cov);return}
  if(m.t==='tcJoin'){tcHostJoin(m.from,m.name,m.want);return}
  if(m.t==='tcLeave'){tcHostLeave(m.from);return}
  if(m.t==='tcStart'){if(G.ph!=='idle'||!TC_LV[m.lv])return;tcStart(m.lv,m.n===4?4:2,m.from,m.name);return}}

/* ---------- por quadro ---------- */
function tcTick(dt,now){if(tcHost())tcHostTick(dt);tcTimerCheck();tcDrawScore();tcGroup.userData.score.visible=tcSeat<0;
  const sc=tcGroup.userData.score;sc.lookAt(camera.position.x,TC.h+1.1,camera.position.z);
  // robôs visíveis para todos
  const G=tcG,want={};G.seats.forEach((s,i)=>{if(s&&s.bot&&G.ph!=='idle')want[s.id]=i});
  for(const id in tcNpc)if(!(id in want)){scene.remove(tcNpc[id].root);delete tcNpc[id]}
  for(const id in want){const si=want[id],s=G.seats[si];let av=tcNpc[id];if(!av)av=tcNpc[id]=npcAvatar({id,name:s.name,color:tcTeam(si)===0?3:1,sub:'truco'});const sp=tcSeatPos(si);av.x=sp.x;av.z=sp.z;av.yaw=sp.yaw;npcTick(av,dt,now)}
  for(const sh of tcShouts){sh.t-=dt;sh.s.material.opacity=Math.min(1,sh.t*2);sh.s.position.y+=dt*0.1;if(sh.t<=0)scene.remove(sh.s)}tcShouts=tcShouts.filter(s=>s.t>0)}
let tcShouts=[];
function tcShout(si,txt){const cv=document.createElement('canvas');cv.width=512;cv.height=160;const g=cv.getContext('2d');g.fillStyle='rgba(255,255,255,.95)';g.beginPath();g.roundRect?g.roundRect(8,8,496,124,40):g.rect(8,8,496,124);g.fill();
  g.beginPath();g.moveTo(230,130);g.lineTo(256,158);g.lineTo(280,130);g.fill();g.fillStyle='#c8171e';g.font='900 84px Arial';g.textAlign='center';g.textBaseline='middle';g.fillText(txt,256,72);
  const t=new THREE.CanvasTexture(cv);t.colorSpace=THREE.SRGBColorSpace;const s=new THREE.Sprite(new THREE.SpriteMaterial({map:t,transparent:true,depthTest:false}));s.scale.set(0.6,0.19,1);s.renderOrder=999;
  const sp=tcSeatPos(si);s.position.set(sp.x,2.15,sp.z);scene.add(s);tcShouts.push({s,t:1.8})}

/* ---------- tela do jogador ---------- */
{const st=document.createElement('style');st.textContent=`#tcUi{position:fixed;inset:0;z-index:30;pointer-events:none;font-family:system-ui,sans-serif;color:#fff}
#tcUi .top{position:absolute;left:50%;top:10px;transform:translateX(-50%);background:rgba(20,8,6,.86);border-radius:12px;padding:8px 18px;text-align:center;font-weight:600;min-width:360px}
#tcUi .sc{font-size:26px;font-weight:900}#tcUi .sc .n{color:#7ee08a}#tcUi .sc .e{color:#ff8a7a}#tcUi .sub{font-size:13px;opacity:.85;margin-top:2px}#tcUi .vira{display:inline-block;vertical-align:middle;width:28px;margin:0 4px}
#tcUi .hand{position:absolute;left:50%;bottom:18px;transform:translateX(-50%);display:flex;gap:14px;pointer-events:auto}
#tcUi .hand img{width:104px;border-radius:9px;box-shadow:0 6px 18px rgba(0,0,0,.55);cursor:pointer;transition:transform .12s}#tcUi .hand img:hover{transform:translateY(-14px)}
#tcUi .hand.off img{filter:brightness(.6);cursor:default}#tcUi .hand.off img:hover{transform:none}
#tcUi .partner{position:absolute;right:16px;bottom:18px;display:flex;gap:6px;pointer-events:none}#tcUi .partner img{width:58px;border-radius:6px;opacity:.95}
#tcUi .btns{position:absolute;right:18px;bottom:200px;display:flex;flex-direction:column;gap:8px;pointer-events:auto}
#tcUi .btns button{font:800 17px system-ui;padding:10px 18px;border-radius:10px;border:0;cursor:pointer;background:#2b1a10;color:#fff;box-shadow:0 3px 0 #000}
#tcUi .btns button.tr{background:#c8171e}#tcUi .btns button.ok{background:#1f8a3a}#tcUi .btns button.go{background:#b8860b}
#tcUi .msg{position:absolute;left:50%;bottom:170px;transform:translateX(-50%);background:rgba(0,0,0,.6);padding:6px 14px;border-radius:8px;font-weight:600;opacity:0;transition:opacity .3s}
#tcUi .msg.on{opacity:1}#tcUi .turn{position:absolute;left:18px;bottom:22px;background:rgba(20,8,6,.8);padding:8px 12px;border-radius:10px;font-weight:700}
#tcBanner{position:fixed;left:50%;top:34%;transform:translate(-50%,-50%) scale(.6) rotate(-6deg);z-index:32;font:900 110px Impact,system-ui,sans-serif;color:#ffd23f;-webkit-text-stroke:5px #7a0c0c;text-shadow:0 8px 0 #000;pointer-events:none;opacity:0;transition:opacity .2s,transform .25s cubic-bezier(.2,1.6,.4,1)}
#tcBanner.on{opacity:1;transform:translate(-50%,-50%) scale(1) rotate(-6deg)}#tcBanner.small{font-size:64px}`;document.head.appendChild(st);
  const d=document.createElement('div');d.id='tcUi';d.className='hidden';d.innerHTML='<div class="top"></div><div class="partner"></div><div class="btns"></div><div class="msg"></div><div class="turn"></div><div class="hand"></div>';document.body.appendChild(d);
  const b=document.createElement('div');b.id='tcBanner';document.body.appendChild(b)}
const tcImgCache={};function tcImg(c){const k=c<0||c==null?'back':c;if(!tcImgCache[k])tcImgCache[k]=tcCardCanvas(c<0?null:c,208,292).toDataURL();return tcImgCache[k]}
let tcUiKey='';
function tcUi(){if(tcSeat<0)return;const G=tcG,H=G.h,ui=$('tcUi'),me2=tcSeat,team=tcTeam(me2);
  const names=t=>tcActive().filter(i=>tcTeam(i)===t).map(i=>esc(tcSeatName(i))).join(' + ');
  const myTurn=H&&H.turn===me2&&!H.pend&&H.onzeDecided&&G.ph==='play';
  const key=JSON.stringify([G.ph,G.sc,H&&[H.turn,H.value,H.pend,H.played,H.res,H.onze,H.onzeDecided,H.ferro,H.vira],tcHand,tcPartner,tcCover,G.seats]);if(key===tcUiKey)return;tcUiKey=key;
  ui.querySelector('.top').innerHTML=`<div class="sc"><span class="n">Nós ${G.sc[team]}</span> x <span class="e">${G.sc[1-team]} Eles</span></div>
    <div class="sub">${names(team)} <b>vs</b> ${names(1-team)}${H?` · vira <img class="vira" src="${tcImg(H.vira)}"> manilha: <b>${TC_RANKS[H.man]}</b> · mão vale <b>${H.value}</b>`:''}${H&&H.res.length?' · rodadas: '+H.res.map(r=>r==='t'?'=':r===team?'✔':'✘').join(' '):''}</div>`;
  const hand=ui.querySelector('.hand');hand.className='hand'+(myTurn?'':' off');hand.innerHTML='';
  tcHand.forEach((c,i)=>{const im=document.createElement('img');im.src=tcImg(tcHidden?-1:c);im.title=tcHidden?'mão de ferro: ninguém vê as cartas':tcName(c);im.onclick=()=>{if(!myTurn)return;tcSend('play',i,tcCover);tcCover=false};hand.appendChild(im)});
  ui.querySelector('.partner').innerHTML=tcPartner?'<div style="align-self:center;font-weight:700;margin-right:6px">parceiro:</div>'+tcPartner.map(c=>`<img src="${tcImg(c)}">`).join(''):'';
  const btn=[];
  if(H&&G.ph==='play'){
    if(H.onze===team&&!H.onzeDecided)btn.push(['onze','go','Jogar a mão de onze'],['onzeRun','','Correr (eles +1)']);
    else if(H.pend&&H.pend.team!==team)btn.push(['accept','ok','Aceitar ('+H.pend.to+')'],['run','','Correr'],...(H.pend.to<12?[['raise','tr',(TC_CALL[TC_VALS[TC_VALS.indexOf(H.pend.to)+1]]||'')+' (aumentar)']]:[]));
    else if(myTurn&&tcCanRaiseLocal(me2))btn.push(['truco','tr',TC_CALL[TC_VALS[TC_VALS.indexOf(H.value)+1]]]);
    if(myTurn&&H.played.length>1)btn.push(['cover',tcCover?'go':'',tcCover?'Coberta: LIGADA':'Jogar coberta'])}
  btn.push(['leave','','Levantar (E)']);
  const bx=ui.querySelector('.btns');bx.innerHTML='';for(const [a,cls,txt] of btn){const b=document.createElement('button');b.className=cls;b.textContent=txt;b.onclick=()=>{if(a==='leave'){tcStand();return}if(a==='cover'){tcCover=!tcCover;tcUiKey='';tcUi();return}tcSend(a)};bx.appendChild(b)}
  ui.querySelector('.turn').textContent=!H||G.ph!=='play'?'Fim de jogo':H.pend?(H.pend.team===team?'Esperando a resposta deles...':'Pediram '+H.pend.to+'! Responda.'):!H.onzeDecided?'Mão de onze: decidindo...':H.turn<0?'Próxima mão...':H.turn===me2?'Sua vez: clique numa carta (ou 1, 2, 3)':'Vez de '+tcSeatName(H.turn)}
function tcCanRaiseLocal(si){const H=tcG.h;if(!H||H.pend||H.onze>=0||H.ferro||!H.onzeDecided)return false;if(H.turn!==si||H.value>=12)return false;return H.lastRaise!==tcTeam(si)}
function tcMsg(t){const m=$('tcUi').querySelector('.msg');m.textContent=t;m.classList.add('on');clearTimeout(tcMsg._t);tcMsg._t=setTimeout(()=>m.classList.remove('on'),2200)}
const tcBanQ=[];let tcBanBusy=false;
function tcBanner(t,team,small){tcBanQ.push([t,small]);if(tcBanQ.length>3)tcBanQ.splice(0,tcBanQ.length-3);if(!tcBanBusy)tcBanNext()}
function tcBanNext(){const it=tcBanQ.shift();if(!it){tcBanBusy=false;return}tcBanBusy=true;const b=$('tcBanner');b.textContent=it[0];b.classList.toggle('small',!!it[1]);b.classList.remove('on');void b.offsetWidth;b.classList.add('on');
  setTimeout(()=>{b.classList.remove('on');setTimeout(tcBanNext,220)},it[1]?1000:1400)}

/* ---------- entrada ---------- */
window.addEventListener('keydown',e=>{if(tcSeat<0||!inGame)return;if(e.target&&e.target.tagName==='INPUT')return;e.stopImmediatePropagation();
  if(e.code==='Escape'||(e.code==='KeyE'&&!e.repeat)){e.preventDefault();tcStand();return}
  const H=tcG.h;if(!H)return;
  if(/^Digit[123]$/.test(e.code)){const i=+e.code.slice(5)-1;if(H.turn===tcSeat&&!H.pend&&i<tcHand.length){tcSend('play',i,tcCover);tcCover=false}}
  if(e.code==='KeyT'&&!e.repeat){e.preventDefault();if(tcCanRaiseLocal(tcSeat))tcSend('truco');else if(H.pend&&H.pend.team!==tcTeam(tcSeat)&&H.pend.to<12)tcSend('raise')}
  if(e.code==='KeyC'&&!e.repeat){e.preventDefault();openChat()}},true);
window.addEventListener('mousedown',e=>{if(tcSeat>=0&&inGame&&e.target===canvas)e.stopImmediatePropagation()},true);
window.addEventListener('click',e=>{if(tcSeat>=0&&e.target===canvas)e.stopImmediatePropagation()},true);
document.addEventListener('pointerlockchange',()=>{if(tcSeat>=0)$('pause').classList.add('hidden')});

/* ---------- encaixes ---------- */
try{if(typeof barE==='function'){const _barE=barE;barE=function(){if(tcNear())return tcMenu;return _barE()}}}catch(e){console.warn('encaixe barE',e)}
try{if(typeof barHint==='function'){const _barHint=barHint;barHint=function(){if(tcNear())return tcG.ph==='play'?'E: entrar no truco':'E: jogar truco';return _barHint()}}}catch(e){console.warn('encaixe barHint',e)}
try{if(typeof barTick==='function'){const _barTick=barTick;barTick=function(dt,now){_barTick(dt,now);try{tcTick(dt,now)}catch(e){console.warn('truco',e)}}}}catch(e){console.warn('encaixe barTick',e)}
try{if(typeof onNet==='function'){const _onNet=onNet;onNet=function(m,fromConn,noRelay){if(m&&typeof m.t==='string'&&/^tc[A-Z]/.test(m.t)){
    if(isHost&&!noRelay&&m.t!=='tcH'&&m.t!=='tcA')relay(m,m.from);tcNet(m);return}return _onNet(m,fromConn,noRelay)}}}catch(e){console.warn('encaixe onNet',e)}
try{if(typeof onLeave==='function'){const _onLeave=onLeave;onLeave=function(id){try{if(tcHost())tcHostLeave(id)}catch(e){}return _onLeave(id)}}}catch(e){console.warn('encaixe onLeave',e)}
try{if(typeof updateCamera==='function'){const _uc=updateCamera;updateCamera=function(dt,sp){_uc(dt,sp);if(tcSeat<0||me.ko>0)return;const s=tcSeatPos(tcSeat),dx=s.x-TC.x,dz=s.z-TC.z;
  const tp=new THREE.Vector3(TC.x+dx*1.2,1.82,TC.z+dz*1.2),k=camTrans>0?1-Math.exp(-dt*10):1;camera.position.lerp(tp,k);
  tcCamQ.position.copy(camera.position);tcCamQ.lookAt(TC.x-dx*0.3,TC.h+0.08,TC.z-dz*0.3);camera.quaternion.slerp(tcCamQ.quaternion,k)}}}catch(e){console.warn('encaixe updateCamera',e)}
const tcCamQ=new THREE.PerspectiveCamera();
try{if(typeof autoStance==='function'){const _as=autoStance;autoStance=function(){if(tcSeat>=0){toast('Sua vez na sinuca! Aperte E para levantar do truco.');return}return _as()}}}catch(e){console.warn('encaixe autoStance',e)}

/* partida de sinuca com tempo por tacada: faltando 8 s da sua vez, você levanta sozinho (um robô segura o lugar) */
function tcTimerCheck(){if(tcSeat<0||!S||!S.timer||S.over||moving||S.turn!==myId)return;const left=S.timer-(performance.now()-turnT)/1000;if(left<8&&left>0){tcStand();toast('Sua vez na sinuca!')}}
