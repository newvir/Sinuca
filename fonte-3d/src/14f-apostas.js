/* ================= APOSTAS ================= */
/* 1) Pote da partida de sinuca: cada jogador (gente, não robô) põe a aposta da sala quando a partida começa; quem vence leva tudo.
   2) Palpite de quem foi eliminado na roleta: aposta em quem vai ganhar; paga (valor × jogadores vivos na hora).
   O host guarda a lista de quem pagou e dos palpites (BETS) e manda para todos; cada um recebe o próprio prêmio no fim. */
let BETS={gid:'',paid:[],side:[]};const betDone={};
const betHost=()=>!online||isHost;
function betSend(){if(online&&isHost)netSend({t:'bets',B:BETS});betDraw()}
function betOnStart(){if(!S)return;if(BETS.gid!==S.gid)BETS={gid:S.gid||'',paid:[],side:[]};
  const st=S.stake|0;if(!st||!online||!S.gid||betDone['in'+S.gid])return;betDone['in'+S.gid]=1;
  if(!Carteira.pay(st,'aposta da partida')){toast('Você não tem '+st+' fichas: joga esta partida sem entrar no pote.');return}
  toast('Você pôs '+st+' fichas no pote. Quem vencer leva tudo.');const m={t:'betIn',id:myId,gid:S.gid};if(isHost)betNet(m);else netSend(m)}
function betNet(m){
  if(m.t==='bets'){if(!isHost){BETS=m.B;betDraw();betCheckRefund()}return true}
  if(m.t==='sideNo'){if(m.id===myId&&betDone['side'+m.gid]==='pago'){betDone['side'+m.gid]='devolvido';Carteira.add(m.amt,'palpite devolvido');toast('Palpite recusado ('+(m.why||'fora do prazo')+'): fichas devolvidas.')}return true}
  if(!betHost())return m.t==='betIn'||m.t==='sideBet';
  if(m.t==='betIn'){if(!S||m.gid!==S.gid||S.over||BETS.gid!==S.gid||BETS.paid.includes(m.id)||!S.players[m.id])return true;BETS.paid.push(m.id);betSend();return true}
  if(m.t==='sideBet'){const no=why=>{const r={t:'sideNo',id:m.id,amt:m.amt,gid:m.gid,why};if(m.id===myId)betNet(r);else netSend(r)};
    const p=S&&S.players[m.id],q=S&&S.players[m.on],amt=m.amt|0;
    if(!S||m.gid!==S.gid||S.over)return no('a partida acabou'),true;
    if(!p||p.alive||!q||!q.alive)return no('só quem foi eliminado aposta, e só em quem está vivo'),true;
    if(BETS.side.some(b=>b.id===m.id))return no('um palpite por partida'),true;
    if(amt<10||amt>200)return no('de 10 a 200 fichas'),true;
    const al=C.aliveIds().length;if(al<=2)return no('com 2 vivos o palpite fecha'),true;
    BETS.side.push({id:m.id,on:m.on,amt,odds:al});betSend();return true}
  return false}
function betCheckRefund(){}
function sideBet(on,amt){if(!S||!S.gid)return;if(betDone['side'+S.gid]){toast('Você já deu seu palpite nesta partida.');return}
  if(!Carteira.pay(amt,'palpite')){toast('Fichas insuficientes.');return}betDone['side'+S.gid]='pago';
  const m={t:'sideBet',id:myId,on,amt,gid:S.gid};if(betHost())betNet(m);else netSend(m);toast('Palpite feito: '+amt+' fichas em '+S.players[on].name+'.')}
/* no fim da partida cada um acerta o próprio prêmio */
function betSettle(){if(!S||!S.over||!S.gid||betDone['fim'+S.gid])return;betDone['fim'+S.gid]=1;const msgs=[];
  const st=S.stake|0,paid=BETS.gid===S.gid?BETS.paid:[];
  if(st&&paid.includes(myId)){const pot=st*paid.length;
    if(S.winner&&paid.includes(S.winner)){if(S.winner===myId){Carteira.add(pot,'pote da partida');msgs.push('Você levou o pote: +'+pot+' fichas!')}}
    else{Carteira.add(st,'pote devolvido');msgs.push('Ninguém do pote venceu: suas '+st+' fichas voltaram.')}}
  for(const b of (BETS.gid===S.gid?BETS.side:[]))if(b.id===myId){if(b.on===S.winner){const w=b.amt*b.odds;Carteira.add(w,'palpite');msgs.push('Acertou o palpite! +'+w+' fichas.')}else msgs.push('Errou o palpite em '+(S.players[b.on]?S.players[b.on].name:'?')+'.')}
  if(msgs.length)setTimeout(()=>toast(msgs.join(' ')),600)}
/* painel: pote e palpite (aparece para quem foi eliminado) */
function betDraw(){const el=$('betBox');if(!el)return;if(!S||!inGame||S.over){el.classList.add('hidden');return}
  const st=S.stake|0,paid=BETS.gid===S.gid?BETS.paid:[],side=BETS.gid===S.gid?BETS.side:[];let h='';
  if(st)h+='<div class="bt">Pote: <b>'+(st*paid.length)+'</b> fichas <small>('+paid.length+' × '+st+')</small></div>';
  const me_=S.players[myId],al=C.aliveIds(),roleta=!C.MODES[S.mode].eight&&S.mode!=='br';
  const mine=side.find(b=>b.id===myId);
  if(mine)h+='<div class="bt">Seu palpite: '+mine.amt+' em <b>'+esc(S.players[mine.on].name)+'</b> (paga '+mine.amt*mine.odds+')</div>';
  else if(roleta&&me_&&!me_.alive&&al.length>2&&!betDone['side'+S.gid])h+='<div class="bt">Aperte <kbd>J</kbd> para apostar em quem vai ganhar <small>(paga '+al.length+'×)</small></div>';
  if(side.length&&!mine)h+='<div class="bt"><small>'+side.length+' palpite(s) na mesa</small></div>';
  el.innerHTML=h;el.classList.toggle('hidden',!h)}
function betMenu(){if(!S||S.over)return;const me_=S.players[myId],al=C.aliveIds(),roleta=!C.MODES[S.mode].eight&&S.mode!=='br';
  if(!roleta||!me_||me_.alive){toast('O palpite é para quem foi eliminado na roleta.');return}
  if(al.length<=2){toast('Com 2 vivos o palpite fecha.');return}if(betDone['side'+S.gid]){toast('Você já deu seu palpite nesta partida.');return}
  barMenu('<h3>Palpite: quem vai ganhar?</h3><p>Acertou, recebe '+al.length+'× o que apostou. Um palpite por partida.</p>'+al.map(id=>'<div class="betRow"><b style="color:'+PCOL[S.players[id].color%6]+'">'+esc(S.players[id].name)+'</b>'+[20,50,100,200].map(a=>'<button data-m="'+id+'|'+a+'">'+a+'</button>').join('')+'</div>').join('')+'<p class="mute">Suas fichas: '+Carteira.get()+'</p>',
    v=>{const [id,a]=v.split('|');if(!S.players[id])return false;sideBet(id,+a)})}
addEventListener('keydown',e=>{if(e.code==='KeyJ'&&!e.repeat&&inGame&&!chatOpen&&!barMenuOpen())betMenu()});
setInterval(()=>{try{betDraw()}catch(e){}},1000);
