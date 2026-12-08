/* Mesa online genérica (truco, porrinha...) — anfitrião autoritativo via WebRTC (PeerJS). por Derivan
   Cada jogo entrega: newGame(players,settings), view(g,i), act(g,i,m) -> true se mudou, bot(g,i) -> jogada ou null,
   render(v,send) e (opcional) settingsHTML/readSettings. A rede, a sala de espera, os robôs e a reconexão ficam aqui. */
(function(){
'use strict';
const $=s=>document.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
window.Mesa=function(G){
  const QS=new URLSearchParams(location.search),AUTO=QS.get('auto')==='1',EMBED=AUTO&&window.parent!==window;
  if(EMBED)document.documentElement.classList.add('embed');
  /* dentro do bar: Esc fecha a mesa (o teclado fica preso na página da mesa) */
  if(EMBED)addEventListener('keydown',e=>{if(e.key==='Escape')try{window.parent.postMessage({mesaClose:1},'*')}catch(_){}});
  const H={players:[],g:null,settings:Object.assign({},G.settings||{}),code:'',peer:null,botT:null};
  const C={isHost:false,peer:null,conn:null,code:'',name:'',retry:0,leaving:false,last:0};
  let V=null;const PID=Math.random().toString(36).slice(2)+Date.now().toString(36);
  const app=$('#app');
  function toast(t){const el=$('#toast');if(!el)return;el.textContent=t;el.hidden=false;clearTimeout(toast.t);toast.t=setTimeout(()=>el.hidden=true,2800)}
  function code(){const c='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';let s='';for(let i=0;i<5;i++)s+=c[Math.floor(Math.random()*c.length)];return s}
  /* ---------- anfitrião ---------- */
  function viewFor(i){const lob={t:'state',me:i,code:H.code,online:!!H.peer,host:i===0,settings:H.settings,players:H.players.map(p=>({name:p.name,bot:!!p.bot,was:!!p.was}))};
    if(H.g){lob.game=G.view(H.g,i)}return lob}
  function sync(){H.players.forEach((p,i)=>{if(i>0&&p.conn&&p.conn.open)try{p.conn.send(JSON.stringify(viewFor(i)))}catch(e){}});onState(viewFor(0));scheduleBot()}
  function scheduleBot(){clearTimeout(H.botT);const g=H.g;if(!g)return;
    for(let i=0;i<H.players.length;i++){if(!H.players[i].bot)continue;const m=G.bot(g,i);
      if(m){H.botT=setTimeout(()=>{if(H.g===g&&H.players[i]&&H.players[i].bot&&G.act(g,i,m))sync();else scheduleBot()},(G.botDelay||900)+Math.random()*500);return}}}
  function hostAct(i,m){
    if(m.t==='bot'&&!H.g&&i===0){if(H.players.length>=G.max)return toast('A mesa já tem '+G.max+' jogadores.');const nm=(G.botNames||['Robô']).find(n=>!H.players.some(p=>p.name===n))||('Robô '+H.players.length);H.players.push({name:nm,bot:true});return sync()}
    if(m.t==='kick'&&!H.g&&i===0&&m.i>0){const p=H.players[m.i];if(p){if(p.conn)try{p.conn.send(JSON.stringify({t:'err',msg:'Você saiu da mesa.',fatal:1}))}catch(e){}H.players.splice(m.i,1)}return sync()}
    if(m.t==='set'&&!H.g&&i===0){H.settings[m.k]=m.v;return sync()}
    if(m.t==='start'&&i===0&&(!H.g||H.g.over)){const n=H.players.length;if(n<G.min)return toast('Precisa de pelo menos '+G.min+' jogadores. Adicione um robô.');
      if(G.allowed&&!G.allowed(n))return toast(G.allowedMsg||'Número de jogadores não permitido.');H.g=G.newGame(H.players.map(p=>p.name),H.settings,H.players.map(p=>({name:p.name,bot:!!p.bot})));return sync()}
    if(m.t==='lobby'&&i===0&&H.g){H.g=null;H.players=H.players.filter((p,k)=>k===0||(p.bot&&!p.was)||(p.conn&&p.conn.open));H.players.forEach(p=>p.was=false);return sync()}
    if(m.t==='act'&&H.g&&G.act(H.g,i,m.m||{}))sync()}
  function onHostData(conn,raw){let m;try{m=typeof raw==='string'?JSON.parse(raw):raw}catch(e){return}if(!m)return;
    if(m.t==='hello'){const name=String(m.name||'Jogador').trim().slice(0,16)||'Jogador';
      let i=H.players.findIndex((p,k)=>k>0&&p.pid&&p.pid===m.pid);
      if(i<0&&H.g)i=H.players.findIndex((p,k)=>k>0&&p.name===name&&p.was);
      if(i>0){const p=H.players[i];p.conn=conn;p.pid=m.pid;if(p.was){p.bot=false;p.was=false}return sync()}
      if(H.g){/* senta no lugar de um robô e já joga */
        const k=H.players.findIndex((p,j)=>j>0&&p.bot&&!p.was);
        if(k>0){let nm=name,c=2;while(H.players.some((p,j)=>j!==k&&p.name===nm))nm=name+' '+c++;
          const p=H.players[k];p.bot=false;p.name=nm;p.pid=m.pid;p.conn=conn;
          if(G.rename)G.rename(H.g,k,nm);else{if(Array.isArray(H.g.names))H.g.names[k]=nm;if(H.g.seats&&H.g.seats[k]){H.g.seats[k].name=nm;H.g.seats[k].human=true}}
          return sync()}
        try{conn.send(JSON.stringify({t:'err',msg:'A mesa está cheia agora. Espere a próxima partida.',fatal:1}))}catch(e){}return}
      if(H.players.length>=G.max){try{conn.send(JSON.stringify({t:'err',msg:'A mesa está cheia (máximo '+G.max+').',fatal:1}))}catch(e){}return}
      let nm=name,k=2;while(H.players.some(p=>p.name===nm))nm=name+' '+k++;H.players.push({name:nm,pid:m.pid,conn});return sync()}
    const i=H.players.findIndex(p=>p.conn===conn);if(i<1)return;
    if(m.t==='pong')return;hostAct(i,m)}
  function onHostClose(conn){const i=H.players.findIndex(p=>p.conn===conn);if(i<1)return;const p=H.players[i];p.conn=null;
    if(!H.g){H.players.splice(i,1);return sync()}if(!p.bot){p.bot=true;p.was=true;sync()}}
  setInterval(()=>{if(!C.isHost)return;H.players.forEach((p,i)=>{if(i>0&&p.conn&&p.conn.open)try{p.conn.send(JSON.stringify({t:'ping'}))}catch(e){}})},3000);
  /* senta e joga: no bar a mesa já começa com robôs; amigo que chegar senta no lugar de um robô */
  let autoT=null;
  function autoGo(){clearTimeout(autoT);if(!AUTO||!C.isHost||H.g)return;
    const want=Math.max(G.min,Math.min(G.max,G.autoSeats||G.min));
    while(H.players.length<want)hostAct(0,{t:'bot'});
    hostAct(0,{t:'start'})}
  function createHost(name,cd,fallbackJoin){
    H.players=[{name}];H.g=null;C.isHost=true;H.code=cd;
    if(!AUTO)sync();
    if(typeof Peer==='undefined'){if(!AUTO)toast('Sem conexão online: dá para jogar contra robôs.');autoGo();return}
    if(AUTO)autoT=setTimeout(autoGo,3000);
    const peer=new Peer(G.prefix+cd,{debug:0});
    peer.on('open',()=>{H.peer=peer;if(AUTO)autoGo();else sync()});
    peer.on('connection',conn=>{conn.on('data',d=>onHostData(conn,d));conn.on('close',()=>onHostClose(conn));conn.on('error',()=>onHostClose(conn))});
    peer.on('error',e=>{if(e.type==='unavailable-id'){try{peer.destroy()}catch(_){}
        clearTimeout(autoT);if(fallbackJoin){C.isHost=false;H.players=[];H.code='';V=null;join(name,cd)}else createHost(name,code(),false)}
      else if(!H.peer&&C.isHost){if(AUTO)autoGo();else{toast('Mesa sem conexão online. Dá para jogar contra robôs.');sync()}}});
    peer.on('disconnected',()=>{try{peer.reconnect()}catch(_){}})}
  /* ---------- cliente ---------- */
  function send(m){if(C.isHost){if(m.t==='act'||['bot','kick','set','start','lobby'].includes(m.t))hostAct(0,m);return}try{if(C.conn&&C.conn.open)C.conn.send(JSON.stringify(m))}catch(e){}}
  function join(name,cd){if(typeof Peer==='undefined')return toast('Sem conexão com a internet.');C.name=name;C.code=cd;C.leaving=false;connect()}
  function connect(){const go=()=>{const conn=C.peer.connect(G.prefix+C.code,{reliable:true});C.conn=conn;
      conn.on('open',()=>{C.last=Date.now();conn.send(JSON.stringify({t:'hello',name:C.name,pid:PID}))});
      conn.on('data',d=>{if(conn!==C.conn)return;let m;try{m=JSON.parse(d)}catch(e){return}C.last=Date.now();C.retry=0;
        if(m.t==='ping')return send({t:'pong'});if(m.t==='state')onState(m);else if(m.t==='err'){toast(m.msg);if(m.fatal){C.leaving=true;V=null;render()}}});
      conn.on('close',()=>{if(conn===C.conn&&!C.leaving)lost()})};
    if(C.peer&&!C.peer.destroyed){go();return}
    C.peer=new Peer({debug:0});C.peer.on('open',go);
    C.peer.on('error',e=>{if(e.type==='peer-unavailable'&&!C.retry)toast('Mesa não encontrada.');})}
  function lost(){C.retry++;if(C.retry>15){toast('A conexão com a mesa caiu.');V=null;render();return}toast('Reconectando...');setTimeout(connect,2500)}
  setInterval(()=>{if(!C.isHost&&V&&!C.leaving&&C.last&&Date.now()-C.last>10000&&!C.retry)lost()},2000);
  /* ---------- tela ---------- */
  function onState(v){V=v;render()}
  function render(){
    if(!V&&AUTO&&!C.leaving){app.innerHTML=`<div class="sitting"><div class="spin"></div><b>Sentando à mesa...</b></div>`;return}
    if(!V){app.innerHTML=`<div class="home card"><h1>${esc(G.title)}</h1><p class="mute">${esc(G.subtitle||'')}</p>
      <label>Seu nome<input id="nm" maxlength="16" value="${esc(localStorage.getItem('mesa-nome')||'')}"></label>
      <button class="btn gold" id="bCreate">Criar mesa</button><div class="row"><input id="cd" maxlength="5" placeholder="CÓDIGO"><button class="btn" id="bJoin">Entrar</button></div></div>`;
      const nm=()=>{const n=$('#nm').value.trim().slice(0,16);if(!n){toast('Digite seu nome.');return null}localStorage.setItem('mesa-nome',n);return n};
      $('#bCreate').onclick=()=>{const n=nm();if(n)createHost(n,code(),false)};$('#bJoin').onclick=()=>{const n=nm(),c=$('#cd').value.trim().toUpperCase();if(n&&c.length===5)join(n,c)};return}
    if(!V.game&&AUTO){app.innerHTML=`<div class="sitting"><div class="spin"></div><b>Esperando a próxima partida...</b></div>`;return}
    if(!V.game){app.innerHTML=`<div class="lobby card"><h2>${esc(G.title)} <span class="mute">sala ${esc(V.code)}</span></h2>
      ${window.Carteira?`<p class="mute">Suas fichas: <b>${Carteira.get()}</b></p>`:''}<p class="mute">${V.online||!V.host?'Quem sentar na mesma sala entra junto.':'Sem conexão online: jogue contra robôs.'} De ${G.min} a ${G.max} jogadores.</p>
      <ul class="plist">${V.players.map((p,i)=>`<li><b>${i+1}.</b> ${esc(p.name)}${i===V.me?' <span class="mute">(você)</span>':''}${p.bot?' <span class="mute">(robô)</span>':''}${V.host&&i>0?` <button class="btn sm red" data-kick="${i}">tirar</button>`:''}</li>`).join('')}</ul>
      ${V.host?`${G.settingsHTML?G.settingsHTML(V.settings):''}<div class="row"><button class="btn" id="bBot">+ Robô</button><button class="btn gold" id="bStart">Começar</button></div>`:'<p class="mute">Aguardando quem criou a mesa começar.</p>'}
      <div class="help">${G.help||''}</div></div>`;
      if(V.host){$('#bBot').onclick=()=>send({t:'bot'});$('#bStart').onclick=()=>send({t:'start'});app.querySelectorAll('[data-kick]').forEach(b=>b.onclick=()=>send({t:'kick',i:+b.dataset.kick}));
        app.querySelectorAll('[data-set]').forEach(el=>el.onchange=()=>send({t:'set',k:el.dataset.set,v:el.type==='checkbox'?el.checked:(isNaN(+el.value)?el.value:+el.value)}))}
      return}
    G.render(V,m=>send({t:'act',m}),{host:V.host,again:()=>send({t:'start'}),lobby:()=>send(AUTO?{t:'start'}:{t:'lobby'}),players:V.players,me:V.me,esc});
    /* dentro do bar 3D: manda a parte pública da mesa para o jogo mostrar as cartas na mesa para quem está de fora */
    if(G.pub&&window.parent!==window)try{window.parent.postMessage({mesaPub:G.pub(V.game)},'*')}catch(e){}
  }
  window.__mesa={get V(){return V},H,send,hostAct,_data:(c,m)=>onHostData(c,m)};
  /* ---------- início ---------- */
  if(AUTO){const cd=(QS.get('sala')||'').toUpperCase().replace(/[^A-Z0-9]/g,'').slice(0,5)||code(),name=(QS.get('nome')||'Jogador').slice(0,16);createHost(name,cd,true)}
  render();
};
window.MesaUtil={esc};
})();
