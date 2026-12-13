/* ================= ESTADO LOCAL ================= */
let S=null,moving=false,myId=rid(),myName='',myColor=0,mySkin='cj',mySkinLocal=null;
const me={x:0,z:2.2,yaw:0,pitch:-0.15,vx:0,vz:0,stun:0,shake:0,held:null,charge:0,charging:false};
let mode='walk'; // walk | stance | place | over
let aimA=0,pull=0,maxPull=0,locked=false,lookOff={yaw:0,pitch:0},lookHeld=false,spin={x:0,y:0},strokeHist=[];
let topView=false,inGame=false,solo=false,lastEvSeq=0,turnT=performance.now(),camTrans=0;
const rq=[];let rqCur=null;
let wheel=null; // roda de ações

/* ================= REDE ================= */
let online=false,isHost=false,roomCode='',peer=null,hostConn=null,bc=null;const conns={};
let lobbyPlayers=[],settings={mode:'9',fb:false,timer:0,felt:'azul',stake:0};
function netSend(msg){if(!online)return;if(msg&&msg.t==='emote'&&!(Number.isFinite(+msg.dur)&&+msg.dur>0))msg.dur=emoteDur(msg.kind);msg.from=msg.from||myId;
  if(NETKIND==='bc'){bc.postMessage(JSON.parse(JSON.stringify({to:isHost?'all':'host',from:myId,d:msg})));return}
  if(isHost){for(const id in conns)try{conns[id].send(msg)}catch(e){}}else if(hostConn)try{hostConn.send(msg)}catch(e){}}
function relay(msg,except){if(!isHost)return;
  if(NETKIND==='bc'){bc.postMessage(JSON.parse(JSON.stringify({to:'all',excl:except,from:myId,d:msg})));return}
  for(const id in conns)if(id!==except)try{conns[id].send(msg)}catch(e){}}
function sendTo(id,msg){msg.from=myId;if(NETKIND==='bc'){bc.postMessage(JSON.parse(JSON.stringify({to:'all',only:id,from:myId,d:msg})));return}if(conns[id])try{conns[id].send(msg)}catch(e){}}
function openBC(code){bc=new BroadcastChannel('s3d-'+code);bc.onmessage=e=>{const m=e.data;if(!m||m.from===myId)return;
  if(isHost){if(m.to==='host')onNet(m.d,m.d.from)}else{if(m.to==='all'&&m.excl!==myId&&(!m.only||m.only===myId))onNet(m.d,null)}}}
function hostRoom(){
  isHost=true;roomCode=Array.from({length:5},()=>'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[Math.floor(Math.random()*32)]).join('');
  myId='H'+rid();lobbyPlayers=[{id:myId,name:myName,skin:mySkin,color:myColor}];
  if(NETKIND==='bc'){openBC(roomCode);online=true;showRoom();return}
  if(typeof Peer==='undefined'){lobbyErr('Biblioteca de rede não carregou (sem internet?).');return}
  peer=new Peer(PREFIX+roomCode,{debug:0});
  peer.on('open',()=>{online=true;showRoom()});
  peer.on('error',e=>{if(e.type==='unavailable-id'){peer.destroy();hostRoom()}else lobbyErr('Erro de conexão: '+e.type)});
  peer.on('connection',c=>{let cid=null;
    c.on('data',m=>{if(m&&m.t==='hello'){cid=m.id;conns[cid]=c}onNet(m,cid)});
    c.on('close',()=>{if(cid){delete conns[cid];onLeave(cid)}})});
}
function joinRoom(code){
  isHost=false;roomCode=code;lobbyErr('Conectando...');
  if(NETKIND==='bc'){openBC(code);online=true;netSend({t:'hello',id:myId,name:myName,skin:mySkin,color:myColor});return}
  if(typeof Peer==='undefined'){lobbyErr('Biblioteca de rede não carregou (sem internet?).');return}
  peer=new Peer({debug:0});
  peer.on('open',()=>{const c=peer.connect(PREFIX+code,{reliable:true});hostConn=c;
    c.on('open',()=>{online=true;netSend({t:'hello',id:myId,name:myName,skin:mySkin,color:myColor})});
    c.on('data',m=>onNet(m,null));c.on('close',()=>{if(!online||migrating)return;if(inGame&&S){migrateHost(hostId);return}online=false;toast('O host fechou a sala.');log('Conexão com o host perdida.')})});
  peer.on('error',e=>lobbyErr(e.type==='peer-unavailable'?'Sala não encontrada. Confira o código.':'Erro de conexão: '+e.type));
}
let hostId='',migrating=false;
/* migração de host: se o host sai no meio da partida, o próximo jogador humano da ordem vira host */
function nextHost(old){if(!S)return null;const ord=S.order.filter(id=>id!==old&&S.players[id]&&!S.players[id].left&&!isBot(id));return ord[0]||null}
function becomeHostPeer(tries){
  try{if(peer)peer.destroy()}catch(e){}
  peer=new Peer(PREFIX+roomCode,{debug:0});
  peer.on('open',()=>{online=true;migrating=false;log('Agora você é o host da sala.');netSend({t:'sync',S:C.S})});
  peer.on('error',e=>{if(e.type==='unavailable-id'&&tries<12){setTimeout(()=>becomeHostPeer(tries+1),1500)}else{migrating=false;toast('Não deu para assumir a sala: '+e.type)}});
  peer.on('connection',c=>{let cid=null;
    c.on('data',m=>{if(m&&m.t==='hello'){cid=m.id;conns[cid]=c}onNet(m,cid)});
    c.on('close',()=>{if(cid){delete conns[cid];onLeave(cid)}})});
}
function rejoinPeer(tries){
  try{if(peer)peer.destroy()}catch(e){}
  peer=new Peer({debug:0});
  peer.on('open',()=>{const c=peer.connect(PREFIX+roomCode,{reliable:true});hostConn=c;
    c.on('open',()=>{online=true;migrating=false;netSend({t:'hello',id:myId,name:myName,skin:mySkin,color:myColor,rejoin:1});log('Reconectado ao novo host.')});
    c.on('data',m=>onNet(m,null));
    c.on('close',()=>{if(!online||migrating)return;if(inGame&&S){migrateHost(hostId);return}online=false;toast('O host fechou a sala.')})});
  peer.on('error',e=>{if(e.type==='peer-unavailable'&&tries<15)setTimeout(()=>rejoinPeer(tries+1),1500);else if(tries>=15){migrating=false;online=false;toast('Não deu para reconectar à sala.')}});
}
function migrateHost(old){
  if(isHost||migrating)return;
  const nh=nextHost(old);
  if(!nh){online=false;toast('O host saiu e não há quem assuma a sala.');return}
  migrating=true;hostId=nh;
  if(S&&S.players[old]){C.setState(S);if(moving&&S.turn===old){moving=false;C.clearShot()}C.removePlayer(old);S=C.S;onNewState()}
  const nome=S&&S.players[nh]?S.players[nh].name:'outro jogador';
  toast('O host saiu. '+(nh===myId?'Você assumiu a sala.':nome+' assumiu a sala.'));
  if(nh===myId){isHost=true;hostConn=null;
    if(NETKIND==='bc'){migrating=false;netSend({t:'sync',S:C.S});log('Agora você é o host da sala.');return}
    online=false;becomeHostPeer(0)}
  else{if(NETKIND==='bc'){migrating=false;return}
    online=false;setTimeout(()=>rejoinPeer(0),2000)}
}
function onLeave(id){try{bxOnLeave(id)}catch(e){}try{awNet({t:'awLeave',id})}catch(e){}
  if(!isHost)return;
  if(!inGame){lobbyPlayers=lobbyPlayers.filter(p=>p.id!==id);relay({t:'lobby',players:lobbyPlayers,settings,code:roomCode});renderRoom();return}
  if(S&&S.players[id]&&!S.players[id].left){const was=S.turn===id;C.setState(S);
    if(moving&&was){moving=false;C.clearShot()}
    C.removePlayer(id);netSend({t:'sync',S:C.S});onNewState();}
}
window.addEventListener('beforeunload',()=>{if(online)netSend({t:'bye',id:myId})});
function onNet(m,fromConn,noRelay){
  if(!m||!m.t)return;
  if(isHost&&!noRelay&&m.t!=='hello'&&m.t!=='bye')relay(m,m.from);
  switch(m.t){
    case 'hello':if(!isHost)return;
      if(inGame){if(S&&S.players[m.id]&&!S.players[m.id].left){sendTo(m.id,{t:'sync',S:C.S});return}sendTo(m.id,{t:'deny',why:'A partida já começou.'});return}
      if(lobbyPlayers.length>=6){sendTo(m.id,{t:'deny',why:'Sala cheia (máx. 6).'});return}
      if(!lobbyPlayers.find(p=>p.id===m.id))lobbyPlayers.push({id:m.id,name:String(m.name).slice(0,16),skin:m.skin,color:m.color});
      netSend({t:'lobby',players:lobbyPlayers,settings,code:roomCode});renderRoom();break;
    case 'bye':if(isHost){delete conns[m.id];onLeave(m.id)}else if(m.id===hostId&&inGame)migrateHost(m.id);break;
    case 'deny':lobbyErr(m.why);online=false;break;
    case 'lobby':hostId=m.from||(m.players[0]&&m.players[0].id)||hostId;lobbyPlayers=m.players;settings=m.settings;showRoom();break;
    case 'start':if(!isHost&&m.from)hostId=m.from;startFromState(m.S);break;
    case 'sync':applySync(m.S);break;
    case 'bxRing':case 'bxF':case 'bxAtk':case 'bxRes':case 'bxJoin':case 'bxLeave':bxNet(m);break;
    case 'awS':case 'awJoin':case 'awPush':case 'awLeave':case 'jb':case 'jbReq':case 'can':case 'canReset':barNet(m);break;
    case 'bets':case 'betIn':case 'sideBet':case 'sideNo':betNet(m);break;
    case 'pose':{if(!S||!S.players[m.from])return;const av=ensureAvatar(m.from);if(m.cos)cosRecv(m.from,m.cos);
      if((m.cards||'')!==(av.cards||'')){av.cards=m.cards||'';drawLabel(av,S.players[m.from],av.cards?(av.cards==='poker'?'jogando poker':av.cards==='ff'?'faca nos dedos':av.cards==='dm'?'jogando dominó':av.cards==='truco'?'jogando truco':av.cards==='porrinha'?'jogando porrinha':'jogando 21'):undefined)}
      av.tx=m.x;av.tz=m.z;av.tyaw=m.yaw;av.pitch=m.pitch;av.mode=m.mode;av.aim=m.aim;av.pull=m.pull;av.darts=!!m.darts;av.gun=m.gun||'';if(m.ko>0&&!(av.ko>0)){av.ko=m.ko;av.koUntil=performance.now()+m.ko*1000}break}
    case 'place':if(S&&S.ballInHand&&S.turn===m.from){const c=C.getBall(0);c.x=m.x;c.y=m.y;c.in=false}break;
    case 'shot':if(S&&S.turn===m.from&&!moving){const brk=S.isBreak&&Math.hypot(m.vx,m.vy)>16;C.setState(S);C.startShot(m.cx,m.cy,m.vx,m.vy,m.spin,false,m.obs||[]);if(m.hit&&S.meme){const b=C.getBall(m.hit.n);if(b){b.vx=m.hit.vx;b.vy=m.hit.vy}}moving=true;sfx(brk&&sndBuf.abertura?'abertura':'cue',Math.hypot(m.vx,m.vy))}break;
    case 'grab':{const pr=props[m.id];if(pr&&!pr.broken){pr.holder=m.from;pr.resting=false;pr.by=m.from}break}
    case 'throw':{let pr=props[m.id];if(!pr&&m.item)pr=addProp(m.id,m.item,m.p[0],m.p[1],m.p[2],true);if(!pr)return;
      pr.holder=null;pr.resting=false;pr.broken=false;pr.mesh.visible=true;pr.by=m.from;pr.hit={};pr.p.set(m.p[0],m.p[1],m.p[2]);pr.v.set(m.v[0],m.v[1],m.v[2]);pr.spin.set(m.s[0],m.s[1],m.s[2]);break}
    case 'rest':{const pr=props[m.id];if(pr&&!pr.holder){pr.p.set(m.p[0],m.p[1],m.p[2]);pr.v.set(0,0,0);pr.resting=true;pr.mesh.position.copy(pr.p)}break}
    case 'break':{const pr=props[m.id];if(pr)breakProp(pr);break}
    case 'hit':onHit(m.victim,m.by,m.item,m.dx,m.dz);break;
    case 'emote':doEmote(m.from,m.kind,m.dur);break;
    case 'anim':playAnim(m.from,m.kind);break;
    case 'cueInspect':beginCueInspect(m.from,m.duration);break;
    case 'gun':onGun(m.from,m);break;
    case 'dart':if(!darts[m.id])spawnDart(m.id,m.from,m.p,m.v,m.col);break;
    case 'dartHit':{const d=darts[m.id];if(d){d.p={x:m.p[0],y:m.p[1],z:m.p[2]};stickDart(d,m.label,m.pts)}if(S&&S.players[m.from]&&m.pts>=40)log(esc(S.players[m.from].name)+' acertou '+esc(m.label)+' no dardo.');break}
    case 'dartRound':if(S&&S.players[m.from])log(esc(S.players[m.from].name)+' fez '+m.tot+' pontos nos dardos (total '+m.total+').');break;
    case 'dartClear':clearDartsOf(m.from);break;
    case 'chat':if(S&&S.players[m.from]){chatAnim(m.from)}if(S&&S.players[m.from])log('<b style="color:'+PCOL[S.players[m.from].color%6]+'">'+esc(S.players[m.from].name)+':</b> '+esc(m.text));
      else{const p=lobbyPlayers.find(x=>x.id===m.from);if(p)log('<b>'+esc(p.name)+':</b> '+esc(m.text))}break;
    case 'cards':if(m.text)log('<span style="color:#ffd54a">&#9824;</span> '+esc(String(m.text).slice(0,140)));break;
    case 'again':if(isHost&&S&&S.over)$('bAgain').click();break;
  }
}

