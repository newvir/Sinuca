/* ================= MESA DE DOMINÓ (abre o dominó online por cima do jogo) ================= */
const DM={x:-2.7,z:2.3,h:0.76};
{ const g=new THREE.Group();g.position.set(DM.x,0,DM.z);scene.add(g);const wood=mat(0x6a4024,0.7),dark=mat(0x2c1a0c,0.8),feltM=mat(0x1d6a43,0.95);
  box(0.9,0.05,0.9,wood,0,DM.h-0.025,0,g);box(0.8,0.006,0.8,feltM,0,DM.h+0.003,0,g,false);
  for(const [x,z] of [[-0.38,-0.38],[0.38,-0.38],[-0.38,0.38],[0.38,0.38]])box(0.05,DM.h-0.05,0.05,dark,x,(DM.h-0.05)/2,z,g);
  // pedras espalhadas e uma "cobra" no meio
  const tileM=mat(0xf3ecd8,0.45),pipM=new THREE.MeshBasicMaterial({color:0x111111});
  const tile=(x,z,r,a,b)=>{const t=new THREE.Group();box(0.05,0.012,0.1,tileM,0,0,0,t,false);box(0.046,0.002,0.003,mat(0x8a7a60,0.6),0,0.007,0,t,false);
    for(const [n,off] of [[a,-0.025],[b,0.025]])for(let k=0;k<n;k++){const d=new THREE.Mesh(new THREE.CircleGeometry(0.0045,8),pipM);d.rotation.x=-Math.PI/2;
      const px=[[0,0],[-0.012,-0.012],[0.012,0.012],[-0.012,0.012],[0.012,-0.012],[-0.012,0],[0.012,0]][k%7];d.position.set(px[0],0.0065,off+px[1]*0.9);t.add(d)}
    t.position.set(x,DM.h+0.012,z);t.rotation.y=r;g.add(t)};
  [[0,0,0,6,6],[0,0.1,0,6,3],[0,-0.1,0,1,6],[0.1,0.15,1.57,3,5],[-0.1,-0.15,1.57,1,1]].forEach(a=>tile(...a));
  for(let i=0;i<4;i++){const a=i*Math.PI/2;for(let k=0;k<4;k++)tile(Math.cos(a)*0.32+Math.sin(a)*(k-1.5)*0.06,Math.sin(a)*0.32-Math.cos(a)*(k-1.5)*0.06,a,(k*3+i)%7,(k+i*2)%7)}
  // banquinhos
  for(let i=0;i<4;i++){const a=i*Math.PI/2,s=new THREE.Group();s.position.set(Math.cos(a)*0.72,0,Math.sin(a)*0.72);g.add(s);cyl(0.17,0.17,0.05,mat(0x7a2a20,0.7),0,0.47,0,s);cyl(0.025,0.03,0.45,dark,0,0.225,0,s)}
  collider(DM.x-0.47,DM.x+0.47,0,DM.h,DM.z-0.47,DM.z+0.47);
}
/* mesas de jogos online (abrem por cima do bar): dominó, truco e porrinha */
const MESAS={poker:{x:CT.x,z:CT.z,h:CT.h,url:'poker.html',nome:'poker com os amigos',r:0},domino:{x:DM.x,z:DM.z,h:DM.h,url:'domino.html',nome:'dominó',r:1.35},truco:{x:-2.6,z:-1.35,h:0.76,url:'truco.html',nome:'truco',r:1.3},porrinha:{x:2.55,z:-1.75,h:1.0,url:'porrinha.html',nome:'porrinha',r:1.1}};
let dmOn=false,dmKind='',dmCode='';const dmFrames={};
function nearMesa(){let best=null,bd=9;for(const k in MESAS){const m=MESAS[k],d=Math.hypot(me.x-m.x,me.z-m.z);if(d<m.r&&d<bd){bd=d;best=k}}return best}
function nearDM(){return nearMesa()==='domino'}
function openMesa(kind){if(dmOn||!inGame||!MESAS[kind])return;const M=MESAS[kind];dmOn=true;dmKind=kind;dartMode=false;myGun.has=false;if(me.held)dropHeld();
  me.x=M.x;me.z=M.z+0.72;me.vx=me.vz=0;me.yaw=0;me.pitch=-0.7;camTrans=0.4;mode='walk';document.exitPointerLock&&document.exitPointerLock();
  if(!dmCode){dmCode=online&&roomCode?roomCode:Array.from({length:5},()=>'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[Math.floor(Math.random()*32)]).join('')}
  for(const k in dmFrames)dmFrames[k].style.display=k===kind?'block':'none';
  if(!dmFrames[kind]){const f=document.createElement('iframe');f.title=M.nome;f.setAttribute('allowtransparency','true');f.style.background='transparent';f.src=M.url+'?auto=1&sala='+dmCode+'&nome='+encodeURIComponent(myName||'Jogador');dmFrames[kind]=f;$('dmBox').appendChild(f)}
  $('dmWrap').classList.remove('hidden');document.body.classList.add('atMesa');setTimeout(()=>{try{dmFrames[kind].focus()}catch(e){}},50);if(online)netSend({t:'cards',text:myName+' sentou para jogar '+M.nome+'.'})}
function openDomino(){openMesa('domino')}
function closeDomino(lock){if(!dmOn)return;const M=MESAS[dmKind];dmOn=false;$('dmWrap').classList.add('hidden');document.body.classList.remove('atMesa');me.z=M.z+1.05;me.pitch=-0.15;camTrans=0.35;if(lock)requestLock()}
$('dmClose').onclick=()=>closeDomino(true);
/* cartas do truco na mesa 3D: a mesa (iframe) manda a parte pública, o bar repassa pela rede e todo mundo vê as cartas jogadas */
const trucoDecor=[],trucoPubG=new THREE.Group(),TR_RANK=['4','5','6','7','Q','J','K','A','2','3'],TR_SUIT=['♦','♠','♥','♣'],trTex={};let trucoPubKey='';
function trCardTex(c){const k=c?c.r+'_'+c.s:'back';if(trTex[k])return trTex[k];const cv=document.createElement('canvas');cv.width=128;cv.height=180;const x=cv.getContext('2d');
  if(!c){x.fillStyle='#8a2a22';x.fillRect(0,0,128,180);x.strokeStyle='#f5efe0';x.lineWidth=6;x.strokeRect(10,10,108,160);x.beginPath();x.moveTo(10,10);x.lineTo(118,170);x.moveTo(118,10);x.lineTo(10,170);x.stroke()}
  else{const red=c.s===0||c.s===2;x.fillStyle='#f7f2e4';x.fillRect(0,0,128,180);x.strokeStyle='#999';x.lineWidth=3;x.strokeRect(2,2,124,176);x.fillStyle=red?'#c0201a':'#151515';
    x.font='bold 40px Georgia';x.textAlign='left';x.fillText(TR_RANK[c.r],10,44);x.font='34px serif';x.fillText(TR_SUIT[c.s],12,80);x.font='72px serif';x.textAlign='center';x.fillText(TR_SUIT[c.s],64,140)}
  const t=new THREE.CanvasTexture(cv);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;return trTex[k]=t}
function trCard(c,x,z,ry,y){const m=new THREE.Mesh(new THREE.PlaneGeometry(0.08,0.112),new THREE.MeshStandardMaterial({map:trCardTex(c),roughness:0.6}));m.rotation.x=-Math.PI/2;m.rotation.z=ry;m.position.set(x,y||0,z);trucoPubG.add(m);return m}
function renderTrucoPub(p){if(!p||p.kind!=='truco')return;const key=JSON.stringify(p);if(key===trucoPubKey)return;trucoPubKey=key;
  for(const o of [...trucoPubG.children]){trucoPubG.remove(o);try{o.geometry.dispose();o.material.dispose()}catch(e){}}
  const live=!p.over&&(p.table&&p.table.length||p.vira);trucoDecor.forEach(o=>o.visible=!live);if(!live)return;
  const n=p.n||2,step=4/n;
  (p.table||[]).forEach((t,k)=>{const a=t.i*step*Math.PI/2+Math.PI/2;trCard(t.c,Math.cos(a)*0.13,Math.sin(a)*0.13,-a+Math.PI/2+(k%2?0.12:-0.1),0.001+k*0.0006)});
  if(p.vira){trCard(p.vira,0.27,-0.27,0.5,0.001);trCard(null,0.3,-0.25,0.2,0)}
  (p.counts||[]).forEach((c,i)=>{const a=i*step*Math.PI/2+Math.PI/2;for(let j=0;j<c;j++){const s=(j-(c-1)/2)*0.05;trCard(null,Math.cos(a)*0.31-Math.sin(a)*s,Math.sin(a)*0.31+Math.cos(a)*s,-a+Math.PI/2,0.0005)}})}
addEventListener('message',e=>{const d=e.data;if(d&&d.mesaClose&&dmOn&&Object.values(dmFrames).some(f=>f.contentWindow===e.source)){closeDomino(true);return}if(!d||!d.mesaPub)return;if(!Object.values(dmFrames).some(f=>f.contentWindow===e.source))return;
  const p=d.mesaPub;const before=trucoPubKey;renderTrucoPub(p);if(online&&trucoPubKey!==before)netSend({t:'mesaPub',p})});
{ // mesa de truco (quadrada, pano vermelho, baralho) e mesinha alta da porrinha (palitos)
  const T=MESAS.truco,g=new THREE.Group();g.position.set(T.x,0,T.z);scene.add(g);const wood=mat(0x5a3520,0.7),dark=mat(0x2a180c,0.8);
  box(0.86,0.05,0.86,wood,0,T.h-0.025,0,g);box(0.76,0.006,0.76,mat(0x7a1f1a,0.95),0,T.h+0.003,0,g,false);
  for(const [x,z] of [[-0.36,-0.36],[0.36,-0.36],[-0.36,0.36],[0.36,0.36]])box(0.05,T.h-0.05,0.05,dark,x,(T.h-0.05)/2,z,g);
  const back=mat(0x8a2a22,0.6),face=mat(0xf5efe0,0.6);for(let k=0;k<10;k++)box(0.064,0.002,0.09,back,-0.05+k*0.0004,T.h+0.008+k*0.0022,0.02,g,false);
  [[0.2,0.15,0.4],[-0.2,-0.12,-0.3],[0.05,-0.2,1.2]].forEach(([x,z,r])=>{const c=box(0.064,0.002,0.09,face,x,T.h+0.008,z,g,false);c.rotation.y=r;trucoDecor.push(c)});
  trucoPubG.position.y=T.h+0.01;g.add(trucoPubG);
  for(let i=0;i<4;i++){const a=i*Math.PI/2,st=new THREE.Group();st.position.set(Math.cos(a)*0.7,0,Math.sin(a)*0.7);g.add(st);cyl(0.17,0.17,0.05,mat(0x3a5a7a,0.7),0,0.47,0,st);cyl(0.025,0.03,0.45,dark,0,0.225,0,st)}
  collider(T.x-0.45,T.x+0.45,0,T.h,T.z-0.45,T.z+0.45);
  const P=MESAS.porrinha,q=new THREE.Group();q.position.set(P.x,0,P.z);scene.add(q);
  cyl(0.36,0.36,0.04,wood,0,P.h-0.02,0,q);cyl(0.04,0.05,P.h-0.04,dark,0,(P.h-0.04)/2,0,q);cyl(0.22,0.24,0.03,dark,0,0.015,0,q);
  const pal=mat(0xd9b27a,0.7);for(let k=0;k<9;k++){const s=cyl(0.003,0.003,0.07,pal,Math.cos(k*0.7)*0.15,P.h+0.004,Math.sin(k*0.7)*0.15,q,6);s.rotation.z=Math.PI/2;s.rotation.y=k*0.9}
  collider(P.x-0.36,P.x+0.36,0,P.h,P.z-0.36,P.z+0.36);
}

let cardsOn=false,cardGame=localStorage.getItem('s3d_cardgame')==='bj'?'bj':'poker',pk=null,bj=null,pkNext=0,pkNextHand=0,pkAuto=true,bjNext=0,raiseTo=0,bjBet=null,turnBeeped=false;
/* fichas: carteira única do bar (carteira.js), a mesma do truco, porrinha, dominó e poker online */
const bank={get v(){return Carteira.get()},set v(x){Carteira.set(x)},get(){return Carteira.get()},add(n){Carteira.add(n)}};
function saveBank(){}
window.addEventListener('beforeunload',()=>{if(pk){Carteira.add(pk.seats[0].stack+(pk.street!=='done'?pk.seats[0].total:0));pk=null}});
function loan(){if(Carteira.emprestimo())toast('O dono do bar te emprestou 500 fichas.')}
function nearCards(){return !!K&&Math.hypot(me.x-CT.x,me.z-CT.z)<1.45}
function ensureGame(){
  if(cardGame==='poker'&&!pk){loan();const buy=Math.min(1000,bank.v);pk=new K.Poker({name:myName||'Você',buyIn:buy,bots:3});bank.v-=buy;saveBank();pkNextHand=performance.now()+700}
  if(cardGame==='bj'&&!bj){bj=new K.Blackjack({bet:50});bjBet=null}
}
function cashOutPoker(){if(!pk)return;bank.v+=pk.seats[0].stack;pk=null;saveBank()}
function switchGame(g){if(!K||g===cardGame)return;
  if(cardGame==='poker'&&pk&&pk.street!=='done'&&!pk.seats[0].folded&&pk.seats[0].cards.length){toast('Termine a mão de poker (ou desista) antes de trocar.');return}
  if(cardGame==='bj'&&bj&&(bj.phase==='play'||bj.phase==='dealer')){toast('Termine a rodada de 21 antes de trocar.');return}
  if(cardGame==='poker')cashOutPoker();
  cardGame=g;localStorage.setItem('s3d_cardgame',g);ensureGame();onCardsChange();
  if(online)netSend({t:'cards',text:myName+' foi jogar '+(g==='poker'?'poker':'21')+'.'});
}
function openCards(){
  if(!K){toast('A mesa de cartas não carregou (falta o arquivo cartas.js).');return}
  if(cardsOn||!inGame)return;cardsOn=true;dartMode=false;myGun.has=false;if(me.held)dropHeld();
  me.x=CT_SEATS[0].x;me.z=CT_SEATS[0].z;me.vx=me.vz=0;me.yaw=0;me.pitch=-0.5;camTrans=0.45;mode='walk';
  document.exitPointerLock&&document.exitPointerLock();
  $('cards').classList.remove('hidden');document.body.classList.add('cardsOn');ensureGame();onCardsChange();
  if(online)netSend({t:'cards',text:myName+' sentou na mesa de cartas ('+(cardGame==='poker'?'poker':'21')+').'});
}
function closeCards(lock){if(!cardsOn)return;cardsOn=false;$('cards').classList.add('hidden');document.body.classList.remove('cardsOn');
  if(pk&&pk.street==='done')cashOutPoker();
  saveBank();camTrans=0.35;me.z=CT_SEATS[0].z+0.12;me.pitch=-0.15;rebuildCards();updateTags();
  if(lock)requestLock();
  if(myTurnReady()&&!dartMode)autoStance();
}
function startPokerHand(){if(!pk)return;if(pk.seats[0].stack<=0){renderCards();return}
  if(!pk.newHand()){renderCards();return}pkNext=performance.now()+800;raiseTo=0;onCardsChange()}
function cardsTick(now){
  for(const b of CT_BOTS)b.tag.visible=camera.position.distanceTo(b.tag.position)<7;
  if(!cardsOn)return;
  if(me.ko>0){closeCards(false);return}
  const turn=myTurnReady()&&!S.practice;$('cdTurn').classList.toggle('hidden',!turn);if(turn&&!turnBeeped){turnBeeped=true;sfx('click',12)}if(!turn)turnBeeped=false;
  if(cardGame==='poker'&&pk){
    if(pk.street!=='done'){if(pk.toAct>0&&now>=pkNext){pk.botStep();pkNext=now+650+Math.random()*750;onCardsChange()}}
    else if(pk.seats[0].stack>0&&now>=pkNextHand&&(pkAuto||pk.handNo===0))startPokerHand();
  }
  if(cardGame==='bj'&&bj&&bj.phase==='dealer'&&now>=bjNext){bj.dealerStep();bjNext=now+700;onCardsChange()}
}
function onCardsEnd(src,e){
  if(src===pk&&pk.results){pkNextHand=performance.now()+4500;const won=pk.results.winners[0]||0;
    if(won)sfx('fichas',12);
    if(won>=pk.bb*10){const pot=pk.results.pots.find(p=>p.winners.includes(0));const txt=(myName||'Você')+' ganhou '+won+' fichas no poker'+(pot&&pot.hand?' com '+pot.hand.toLowerCase():'')+'.';
      log('<span style="color:#ffd54a">&#9824;</span> '+esc(txt));if(online)netSend({t:'cards',text:txt})}}
  if(src===bj){if(e.net>0)sfx('fichas',10);const bjk=bj.hands.some(h=>h.result==='Blackjack!');
    if(bjk||e.net>=200){const txt=(myName||'Você')+(bjk?' fez blackjack':' ganhou '+e.net+' fichas')+' no 21.';log('<span style="color:#ffd54a">&#9827;</span> '+esc(txt));if(online)netSend({t:'cards',text:txt})}}
}
function onCardsChange(){
  for(const src of [pk,bj]){if(!src||!src.events.length)continue;const evs=src.events.splice(0);
    for(const e of evs){if(e.type==='deal'||e.type==='card'||e.type==='street')sfx('carta',8);else if(e.type==='act'&&(e.action==='raise'||e.action==='call'))sfx('fichas',7);else if(e.type==='end')onCardsEnd(src,e)}}
  renderCards();rebuildCards();updateTags();saveBank();
}
function updateTags(){const names=['Zé do Bar','Dona Cida','Tião Blefe'];
  CT_BOTS.forEach((b,k)=>{const i=k+1;
    if(cardGame==='poker'&&pk&&pk.handNo>0){const s=pk.seats[i];drawTag(b.tag,s.name,s.stack+' fichas'+(s.last?' · '+s.last:''),pk.toAct===i?'#ffb36b':'#fff')}
    else if(cardGame==='bj'&&i===2){const v=bj&&bj.view();drawTag(b.tag,'Dealer',v&&v.phase!=='bet'?'Total '+v.dealerTotal.total:'21 · faça sua aposta','#ffd54a')}
    else drawTag(b.tag,names[k],'Poker · 21','#fff')})}
updateTags();
// interface (HTML) por cima da tela
function cardHTML(c,big){const B=big?' big':'';if(c==null)return '<span class="pc empty'+B+'"></span>';if(c<0)return '<span class="pc back'+B+'"></span>';
  const r=K.RANKS[K.rankOf(c)];return '<span class="pc'+(K.isRed(c)?' r':'')+B+'"><b>'+r+'</b><span class="s">'+K.SUITS[K.suitOf(c)]+'</span><b class="bt">'+r+'</b></span>'}
function pokerHTML(){if(!pk)return '';const v=pk.view(),L=v.legal,m0=v.seats[0];let h='<div class="cdSeats">';
  for(let i=1;i<v.seats.length;i++){const s=v.seats[i];
    h+='<div class="cdSeat'+(v.toAct===i?' on':'')+(s.folded&&v.street!=='done'&&v.handNo?' fold':'')+'"><div><b>'+esc(s.name)+'</b>'+(v.dealer===i&&v.handNo?' <span class="dbtn">D</span>':'')+'</div>'
      +'<div>'+s.stack+' fichas'+(s.bet?' · aposta '+s.bet:'')+'</div><div class="cdLast">'+esc(s.last||'')+(s.won?' <b class="win">+'+s.won+'</b>':'')+'</div>'
      +(s.cards.length&&!s.folded?'<div>'+s.cards.map(c=>cardHTML(c)).join('')+'</div>':'')+'</div>'}
  h+='</div><div class="cdMid"><div><div class="cdLbl">'+(v.handNo?(K.STREET_NAMES[v.street]||'')+' · ':'')+'Pote: <b>'+v.pot+'</b> · blinds '+pk.sb+'/'+pk.bb+'</div><div>';
  for(let k=0;k<5;k++)h+=cardHTML(v.board[k],true);
  h+='</div></div><div class="cdMe'+(v.toAct===0?' on':'')+'"><div class="cdLbl">Você'+(v.dealer===0&&v.handNo?' <span class="dbtn">D</span>':'')+' · <b>'+m0.stack+'</b> fichas'+(m0.bet?' · aposta '+m0.bet:'')+(m0.won?' <b class="win">+'+m0.won+'</b>':'')+'</div><div>'
    +(m0.cards.length?m0.cards.map(c=>cardHTML(m0.folded?-1:c,true)).join(''):cardHTML(null,true)+cardHTML(null,true))+'</div>'
    +'<div class="cdLbl">'+(m0.cards.length&&!m0.folded&&v.board.length>=3?esc(K.handName(K.evalHand(m0.cards.concat(v.board)))):'&nbsp;')+'</div></div></div><div class="cdAct">';
  if(L){if(!raiseTo||raiseTo<L.minTo||raiseTo>L.maxTo)raiseTo=L.minTo;
    h+='<button class="cdBtn r" data-a="fold">Desistir</button><button class="cdBtn g" data-a="call">'+(L.canCheck?'Passar':'Pagar '+L.call)+'</button>';
    if(L.canRaise)h+='<input type="range" id="cdRaise" min="'+L.minTo+'" max="'+L.maxTo+'" step="'+pk.sb+'" value="'+raiseTo+'"><button class="cdBtn" data-a="raise">'+(v.curBet===0?'Apostar ':'Aumentar para ')+'<span id="cdRaiseV">'+raiseTo+'</span></button>'
      +'<button class="cdBtn d" data-a="half">½ pote</button><button class="cdBtn d" data-a="pot">Pote</button>';
    h+='<button class="cdBtn r" data-a="allin">All-in ('+(m0.stack+m0.bet)+')</button>'}
  else if(v.street==='done'){
    if(m0.stack<=0)h+='<span class="cdWait">Suas fichas acabaram nesta mesa.</span><button class="cdBtn g" data-a="rebuy">Recomprar</button>';
    else h+='<button class="cdBtn g" data-a="next">'+(v.handNo?'Próxima mão':'Começar')+'</button><label class="cdChk"><input type="checkbox" id="cdAuto"'+(pkAuto?' checked':'')+'> próxima mão automática</label>'}
  else h+='<span class="cdWait">'+(m0.folded?'Você desistiu desta mão.':m0.allin?'Você está all-in.':'Vez de '+esc(v.seats[v.toAct]?v.seats[v.toAct].name:'...')+'...')+'</span>';
  return h+'</div>'}
function bjHTML(){if(!bj)return '';const v=bj.view();let h='<div class="cdMid"><div class="cdMe"><div class="cdLbl">Dealer'+(v.dealer.length&&v.phase!=='bet'&&bj.hands.length?' · <b>'+v.dealerTotal.total+'</b>':'')+'</div><div>'
    +(bj.hands.length?v.dealer.map(c=>cardHTML(c,true)).join(''):cardHTML(null,true)+cardHTML(null,true))+'</div></div>';
  v.hands.forEach((hd,j)=>{const cls=hd.result?(hd.payout>hd.bet?'win':hd.payout===hd.bet?'':'lose'):'';
    h+='<div class="cdMe'+(v.phase==='play'&&j===v.active?' on':'')+'"><div class="cdLbl">'+(v.hands.length>1?'Mão '+(j+1):'Você')+' · <b>'+hd.total.total+'</b>'+(hd.total.soft&&hd.total.total<21?' (macio)':'')+' · aposta '+hd.bet+'</div><div>'
      +hd.cards.map(c=>cardHTML(c,true)).join('')+'</div><div class="cdLbl '+cls+'">'+(hd.result?esc(hd.result):'&nbsp;')+'</div></div>'});
  h+='</div><div class="cdAct">';
  if(v.phase==='play'){const c=v.can;h+='<button class="cdBtn g" data-a="hit">Pedir</button><button class="cdBtn" data-a="stand">Parar</button><button class="cdBtn d" data-a="double"'+(c.double?'':' disabled')+'>Dobrar</button><button class="cdBtn d" data-a="split"'+(c.split?'':' disabled')+'>Dividir</button>'}
  else if(v.phase==='dealer')h+='<span class="cdWait">Dealer jogando...</span>';
  else{if(bjBet==null)bjBet=Math.min(v.lastBet,Math.max(bank.v,0));
    h+='<span class="cdLbl" style="margin:0">Aposta: <b>'+bjBet+'</b></span>';
    for(const [n,c] of [[5,'#c0272d'],[25,'#1d8a4a'],[100,'#151515'],[500,'#6a2a8a']])h+='<button class="chipBtn" style="background:'+c+'" data-a="chip" data-v="'+n+'">'+n+'</button>';
    h+='<button class="cdBtn d" data-a="clear">Limpar</button><button class="cdBtn g" data-a="deal">Dar cartas</button>'}
  return h+'</div>'}
function renderCards(){if(!cardsOn)return;
  $('cdBank').innerHTML='Fichas: <b>'+bank.v+'</b>'+(pk&&cardGame==='poker'?' · na mesa: <b>'+pk.seats[0].stack+'</b>':'');
  document.querySelectorAll('#cards .cdTabs button').forEach(b=>b.classList.toggle('on',b.dataset.g===cardGame));
  $('cdBody').innerHTML=cardGame==='poker'?pokerHTML():bjHTML();
  $('cdLog').innerHTML=(cardGame==='poker'?(pk?pk.log.slice(-3):[]):(bj&&bj.msg?[bj.msg]:['Blackjack paga 3 para 2 · dealer para em 17 · dobrar com 2 cartas · 1 divisão'])).map(esc).join('<br>');
}
function cardsAction(a,val){if(!K)return;const now=performance.now();initAudio();
  if(cardGame==='poker'&&pk){const L=pk.legal(0),v=pk.view();
    if(a==='half'||a==='pot'){if(L){raiseTo=Math.max(L.minTo,Math.min(L.maxTo,v.curBet+Math.round((L.pot+L.call)*(a==='half'?0.5:1))));renderCards()}return}
    if(a==='next'){startPokerHand();return}
    if(a==='rebuy'){loan();const b=Math.min(1000,bank.v);bank.v-=b;pk.seats[0].stack+=b;saveBank();startPokerHand();return}
    if(!L)return;
    if(a==='raise')pk.act(0,'raise',raiseTo);else if(a==='fold'||a==='call'||a==='allin')pk.act(0,a);else return;
    pkNext=now+650;onCardsChange();return}
  if(cardGame==='bj'&&bj){
    if(a==='chip'){bjBet=Math.min(bank.v,(bjBet||0)+(+val||0));renderCards();return}
    if(a==='clear'){bjBet=0;renderCards();return}
    if(a==='deal'){loan();if(!bjBet||bjBet>bank.v)bjBet=Math.min(bj.lastBet,bank.v);if(!bj.deal(bjBet,bank)){toast('Aposta inválida.');return}bjNext=now+800;onCardsChange();return}
    if(a==='hit')bj.hit();else if(a==='stand')bj.stand();else if(a==='double')bj.double();else if(a==='split')bj.split();else return;
    bjNext=now+800;onCardsChange()}}
$('cards').addEventListener('click',e=>{if(e.target.closest('#cdOnline')){closeCards(false);openMesa('poker');return}const t=e.target.closest('[data-a],[data-g],#cdLeave');if(!t)return;
  if(t.id==='cdLeave'){closeCards(true);return}if(t.dataset.g){switchGame(t.dataset.g);return}cardsAction(t.dataset.a,t.dataset.v)});
$('cards').addEventListener('input',e=>{if(e.target.id==='cdRaise'){raiseTo=+e.target.value;$('cdRaiseV').textContent=raiseTo}});
$('cards').addEventListener('change',e=>{if(e.target.id==='cdAuto')pkAuto=e.target.checked});

resetProps();renderSpin();
$('loading').classList.add('hidden');
requestAnimationFrame(frame);

