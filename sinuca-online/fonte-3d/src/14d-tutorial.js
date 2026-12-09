/* ================= PRIMEIRA VEZ NO BAR: TUTORIAL DE 1 MINUTO ================= */
const TUT={on:false,i:0,t0:0,stepT:0};
const TUT_STEPS=[
  {txt:'Bem-vindo ao bar! Ande com <kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> e olhe com o mouse. Vá até a mesa de sinuca.',done:()=>TUT.walked>1.2&&Math.abs(me.x)<OUT_L+1.2&&Math.abs(me.z)<OUT_W+1.2}, /* precisa andar de verdade, não basta já nascer perto */
  {txt:()=>mode==='place'?'Bola na mão: mova o mouse para posicionar a branca e clique para confirmar.':'Quando for a sua vez, aperte <kbd>E</kbd> perto da mesa para se posicionar na bola.',done:()=>TUT.enteredStance,wait:()=>!(S&&S.turn===myId)?'Espere a sua vez (o nome em cima mostra quem joga).':''},
  {txt:'Mire com o mouse. Para tacar: <b>segure o botão esquerdo</b>, puxe o mouse para trás e empurre para frente. Mais rápido = mais forte.',done:()=>moving&&RP.rec&&RP.rec.mine},
  {txt:'Boa! Perto de cada coisa do bar (dardos, cartas, truco, pebolim, ringue, jukebox, balcão e a lojinha no suporte de tacos) aparece embaixo a tecla para usar. <kbd>F1</kbd> mostra todas as teclas.',done:()=>performance.now()-TUT.stepT>7000}];
function tutStepReset(){TUT.walked=0;TUT.px=me.x;TUT.pz=me.z;TUT.enteredStance=false;TUT.pm=mode}
function tutStart(force){if(!force&&localStorage.getItem('s3d_tut')==='1')return;TUT.on=true;TUT.i=0;TUT.base=0;TUT.stepT=performance.now();tutStepReset();
  if(mode==='place'||mode==='stance'){TUT.i=1;TUT.base=1} // já começou na mesa com a bola na mão: o passo de andar não faz sentido
  tutDraw()}
function tutEnd(){TUT.on=false;localStorage.setItem('s3d_tut','1');$('tut').classList.add('hidden')}
function tutDraw(){const s=TUT_STEPS[TUT.i];if(!s)return tutEnd();const w=s.wait&&s.wait();TUT.txtNow=typeof s.txt==='function'?s.txt():s.txt;
  $('tut').innerHTML='<div class="tutN">'+(TUT.i-(TUT.base||0)+1)+'/'+(TUT_STEPS.length-(TUT.base||0))+'</div><div class="tutT">'+TUT.txtNow+(w?'<div class="tutW">'+w+'</div>':'')+'</div><button id="tutSkip">Pular tutorial</button>';
  $('tut').classList.remove('hidden');$('tutSkip').onclick=e=>{e.stopPropagation();tutEnd()}}
function tutTick(now){{const busy=(typeof pbSeat!=='undefined'&&pbSeat>=0)||(typeof tcSeat!=='undefined'&&tcSeat>=0)||cardsOn||ffOn,el=$('f1tip');if(el)el.style.visibility=busy?'hidden':''}
  if(!TUT.on)return;if(!inGame){$('tut').classList.add('hidden');return}
  const s=TUT_STEPS[TUT.i];if(!s)return tutEnd();
  {const st=Math.hypot(me.x-TUT.px,me.z-TUT.pz);if(st<0.3)TUT.walked+=st;TUT.px=me.x;TUT.pz=me.z} // salto grande num quadro = teleporte, não conta // só conta o que o jogador faz depois do passo começar
  if(mode==='stance'&&TUT.pm!=='stance')TUT.enteredStance=true; // entrou na bola (ou confirmou a branca na mão)
  if(mode==='place'&&TUT.pm!=='place'&&TUT.pm!=='stance')TUT.enteredStance=true;
  if(TUT.i===1&&mode==='stance'&&TUT.pm==='stance'&&now-TUT.stepT>4000)TUT.enteredStance=true;TUT.pm=mode;
  if(s.done()){TUT.i++;TUT.stepT=now;tutStepReset();sfx('sino',2);if(TUT.i>=TUT_STEPS.length){$('tut').innerHTML='<div class="tutT">Pronto! Divirta-se.</div>';setTimeout(tutEnd,2200);TUT.i=99;return}tutDraw();return}
  if(typeof s.txt==='function'&&s.txt()!==TUT.txtNow){tutDraw();return}
  if(s.wait&&now-(TUT.wt||0)>500){TUT.wt=now;const w=s.wait(),el=$('tut').querySelector('.tutW');if((w||'')!==(el?el.textContent:''))tutDraw()}}
