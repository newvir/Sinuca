/* ================= BAR: BRAÇO DE FERRO, JUKEBOX, LATINHAS, GARÇOM E TONTURA ================= */
/* câmera dentro do corpo de alguém (boneco passou na frente ou parou onde a câmera está): esconde o boneco */
function camInside(x,z,y0){const dx=camera.position.x-x,dz=camera.position.z-z,h=camera.position.y-(y0||0);return dx*dx+dz*dz<0.42*0.42&&h>-0.1&&h<2.0}
/* bonecos de NPC (robôs do braço de ferro e o garçom) */
function npcAvatar(info,parent){const root=new THREE.Group(),body=new THREE.Group();root.add(body);const col=info.colHex||PCOL[(info.color||0)%PCOL.length];
  const suit=makeSuit(col);body.add(suit);const label=makeLabel();root.add(label);
  const av={id:info.id,root,body,suit,label,cue:new THREE.Object3D(),x:0,z:0,tx:0,tz:0,yaw:0,tyaw:0,pitch:0,mode:'npc',aim:0,pull:0,held:null,emote:null,emoteT:0,hitT:0,model:null};
  (parent||scene).add(root);
  loadSkin('cj').then(tpl=>{if(!tpl)return;try{const m=buildSkinned(tpl,col,SKINS.cj.norm);body.remove(av.suit);body.add(m);av.model=m;av.suit=m}catch(e){}});
  drawLabel(av,{name:info.name,color:info.color||0,alive:true},info.sub||'');return av}
function npcTick(av,dt,now,y){av.root.position.set(av.x,y||0,av.z);av.root.rotation.y=av.yaw+Math.PI;av.body.visible=!camInside(av.x,av.z,y||0);
  if(av.emoteT>0)av.emoteT-=dt;if(av.emoteT<=0)av.emote=null;
  if(av.label){const dx=camera.position.x-av.x,dz=camera.position.z-av.z;av.label.visible=dx*dx+dz*dz>1.7*1.7&&dx*dx+dz*dz<64}
  try{animRig(av,dt,now,null)}catch(e){}}
function barMenu(html,bind){if(document.pointerLockElement)document.exitPointerLock();const el=$('bxMenu');el.innerHTML=html+'<button data-m="x">Fechar</button>';el.classList.remove('hidden');
  el.querySelectorAll('[data-m]').forEach(b=>b.onclick=()=>{const v=b.dataset.m;if(v==='x'){el.classList.add('hidden');requestLock();return}if(bind(v,b)!==false){el.classList.add('hidden');requestLock()}})}
/* um minigame por vez: se já estiver no ringue, braço de ferro, cartas, faca ou dardos, não abre outro */
function miniBusy(){return mode!=='walk'||cardsOn||ffOn||dmOn||dartMode||!!canGame||(typeof pbSeat!=='undefined'&&pbSeat>=0)||(typeof tcSeat!=='undefined'&&tcSeat>=0)}
function barMenuOpen(){return !$('bxMenu').classList.contains('hidden')}

/* ---------------- TONTURA (bebidas) ---------------- */
let drunk=0,drunkFx=-1;
function drunkTick(dt,now){if(drunk>0)drunk=Math.max(0,drunk-dt*0.9);
  if(drunk>=100&&!(me.ko>0)){toast('Você bebeu demais e apagou!');knockOut(myId);drunk=55;if(online)netSend({t:'chat',text:'bebeu demais e apagou '})}
  const lv=drunk<8?0:Math.min(6,Math.round(drunk/16));if(lv!==drunkFx){drunkFx=lv;canvas.style.filter=lv?`blur(${(lv*0.35).toFixed(2)}px) saturate(${1+lv*0.12}) hue-rotate(${lv*4}deg)`:''}
  const el=$('drunkHud');el.classList.toggle('hidden',drunk<8);if(drunk>=8)el.querySelector('i').style.width=Math.min(100,drunk)+'%'}
function drunkCam(now){if(drunk<8||mode==='ring')return;const k=Math.min(1,drunk/90),t=now/1000;
  camera.rotation.z+=Math.sin(t*0.9)*0.05*k+Math.sin(t*2.3)*0.012*k;camera.position.y+=Math.sin(t*1.7)*0.03*k;camera.position.x+=Math.sin(t*0.7)*0.04*k}
function drunkInput(ix,iz){if(drunk<25||(!ix&&!iz))return [ix,iz];const t=performance.now()/1000,w=(drunk-25)/90;return [ix+Math.sin(t*1.3)*w*0.9+Math.sin(t*3.1)*w*0.3,iz+Math.cos(t*0.8)*w*0.25]}

/* ---------------- GARÇOM NO BALCÃO ---------------- */
const WAITER={x:2.95,z:-3.95};let waiterAv=null;collider(WAITER.x-0.25,WAITER.x+0.25,0,1.8,WAITER.z-0.25,WAITER.z+0.25);
const DRINKS=[['cerveja','Cerveja gelada',10,22],['caipirinha','Caipirinha',20,38],['cachaca','Dose de cachaça',15,32],['refri','Refrigerante',5,0],['cafe','Café forte',8,-40],['agua','Água',0,-15]];
function nearCounter(){return (Math.abs(me.x)<2.6&&me.z>-3.45&&me.z<-2.55)||Math.hypot(me.x-WAITER.x,me.z-WAITER.z)<1.5}
function drinkMenu(){barMenu('<h3>Balcão do Seu Zé</h3><button data-m="loja" class="lojaBtn">Lojinha: tacos, camisas, boné, corrente, giz e feltro</button><p>O que vai ser? (bebida forte deixa tonto: a tela gira e o boneco anda torto; café e água ajudam)</p>'+
  DRINKS.map(([k,n,p,d])=>`<button data-m="${k}">${n} <small>${p?p+' fichas':'grátis'}${d>0?' · tontura +'+d:d<0?' · tontura '+d:''}</small></button>`).join('')+`<p class="mute">Suas fichas: ${Carteira.get()} · tontura: ${Math.round(drunk)}%</p>`,
  k=>{if(k==='loja'){setTimeout(lojaMenu,0);return false}const d=DRINKS.find(x=>x[0]===k);if(!d)return;if(Carteira.get()<d[2]){toast('Fichas insuficientes.');return false}
    if(d[2])Carteira.add(-d[2],'bar');drunk=Math.max(0,drunk+d[3]);doEmote(myId,'beber');netSend({t:'emote',kind:'beber'});sfx('beber',8);
    if(waiterAv){waiterAv.emote='joinha';waiterAv.emoteT=1.5}toast(d[1]+' na mão!'+(d[3]>0&&drunk>60?' Cuidado que você já tá trocando as pernas...':''))})}

/* ---------------- TIRO ÀS LATINHAS ---------------- */
const CANR={x:4.25,z:ROOM.z-0.2,y:1.12,mark:{x:4.25,z:1.75}};const CANS=[];let canGame=null;
{const sh=mat(0x3a2414,0.6);box(2.3,0.05,0.3,sh,CANR.x,CANR.y-0.025,CANR.z,scene);for(const dx of [-1.05,1.05])box(0.05,CANR.y,0.05,sh,CANR.x+dx,CANR.y/2,CANR.z,scene);
  collider(CANR.x-1.15,CANR.x+1.15,0,CANR.y,CANR.z-0.15,CANR.z+0.15);
  const sign=canvasTex(512,128,(g,w,h)=>{g.fillStyle='#1b120a';g.fillRect(0,0,w,h);g.strokeStyle='#e9b84a';g.lineWidth=6;g.strokeRect(5,5,w-10,h-10);g.fillStyle='#ffd27a';g.font='bold 48px Georgia';g.textAlign='center';g.textBaseline='middle';g.fillText('TIRO ÀS LATINHAS',w/2,h/2+3)});
  const sm=new THREE.Mesh(new THREE.PlaneGeometry(1.4,0.35),new THREE.MeshBasicMaterial({map:sign}));sm.position.set(CANR.x,CANR.y+0.75,ROOM.z-0.02);sm.rotation.y=Math.PI;scene.add(sm);
  const mk=canvasTex(256,128,(g,w,h)=>{g.fillStyle='rgba(0,0,0,0)';g.fillRect(0,0,w,h);g.strokeStyle='#e9b84a';g.lineWidth=8;g.strokeRect(6,6,w-12,h-12);g.fillStyle='#e9b84a';g.font='bold 40px Arial';g.textAlign='center';g.textBaseline='middle';g.fillText('ATIRE DAQUI',w/2,h/2)});
  const mm=new THREE.Mesh(new THREE.PlaneGeometry(0.9,0.45),new THREE.MeshBasicMaterial({map:mk,transparent:true,depthWrite:false}));mm.rotation.x=-Math.PI/2;mm.rotation.z=Math.PI;mm.position.set(CANR.mark.x,0.004,CANR.mark.z);scene.add(mm);
  const lbl=['#c0201a','#1d8a3a','#d0d0d0','#e8a317','#1d4fd0','#7a1f8a','#c0201a','#1d8a3a'];const geo=new THREE.CylinderGeometry(0.042,0.042,0.15,16);
  for(let i=0;i<8;i++){const tx=canvasTex(128,64,(g,w,h)=>{g.fillStyle=lbl[i];g.fillRect(0,0,w,h);g.fillStyle='rgba(255,255,255,.85)';g.fillRect(0,h*0.42,w,h*0.16);g.fillStyle='#fff';g.font='bold 18px Arial';g.fillText(['BRAMA','GUARANÁ','SKOL','ITAIPAVA','PEPSI','CHOPP','BRAMA','GUARANÁ'][i],8,h*0.36)});
    const m=new THREE.Mesh(geo,[mat(0xffffff,0.35,{map:tx,metalness:0.5}),mat(0xc8c8c8,0.25,{metalness:0.8}),mat(0xc8c8c8,0.25,{metalness:0.8})]);m.castShadow=true;scene.add(m);
    CANS.push({m,home:new THREE.Vector3(CANR.x-0.9+i*(1.8/7),CANR.y+0.075,CANR.z),p:new THREE.Vector3(),v:new THREE.Vector3(),w:new THREE.Vector3(),up:true})}
  canReset(false)}
function canReset(net){for(const c of CANS){c.p.copy(c.home);c.v.set(0,0,0);c.w.set(0,0,0);c.up=true;c.m.position.copy(c.p);c.m.rotation.set(0,Math.random()*6,0)}if(net)netSend({t:'canReset'})}
function canKnock(i,d,by){const c=CANS[i];if(!c||!c.up)return;c.up=false;c.v.set(d[0]*3.2+(Math.random()-.5),2.2+Math.random(),d[2]*3.2+(Math.random()-.5));c.w.set((Math.random()-.5)*25,(Math.random()-.5)*10,(Math.random()-.5)*25);sfx('lata',12);
  if(by===myId&&canGame){canGame.hits++;if(CANS.every(x=>!x.up))canEnd(true)}}
function canHitTest(o,d,best){for(let i=0;i<CANS.length;i++){const c=CANS[i];if(!c.up)continue;const ox=c.p.x-o.x,oy=c.p.y-o.y,oz=c.p.z-o.z,t=ox*d.x+oy*d.y+oz*d.z;if(t<=0||t>=best.t)continue;
    const qx=o.x+d.x*t-c.p.x,qy=o.y+d.y*t-c.p.y,qz=o.z+d.z*t-c.p.z;if(qx*qx+qz*qz<0.055*0.055&&Math.abs(qy)<0.085)best={t,type:'can',i,p:[o.x+d.x*t,o.y+d.y*t,o.z+d.z*t]}}return best}
function canTick(dt,now){for(const c of CANS){if(c.up)continue;if(c.p.y<0.043&&c.v.lengthSq()<0.01)continue;c.v.y-=9.8*dt;c.p.addScaledVector(c.v,dt);
    if(c.p.y<0.043){c.p.y=0.043;c.v.y*=-0.35;c.v.x*=0.7;c.v.z*=0.7;c.w.multiplyScalar(0.6)}
    c.p.x=clamp(c.p.x,-ROOM.x+0.05,ROOM.x-0.05);c.p.z=clamp(c.p.z,-ROOM.z+0.05,ROOM.z-0.05);
    c.m.position.copy(c.p);c.m.rotation.x+=c.w.x*dt;c.m.rotation.z+=c.w.z*dt}
  if(canGame){const left=Math.max(0,canGame.end-now);$('canHud').textContent='Latinhas: '+canGame.hits+'/8 · '+Math.ceil(left/1000)+' s · balas '+myGun.ammo+'/6 (C recarrega)';if(left<=0)canEnd(false)}}
function nearCans(){return Math.hypot(me.x-CANR.mark.x,me.z-CANR.mark.z)<1.0&&!canGame}
let canPrevGun=null;
function canStart(){if(miniBusy())return;if(Carteira.get()<10){toast('O tiro às latinhas custa 10 fichas.');return}Carteira.add(-10,'latinhas');
  canPrevGun={has:myGun.has,mode:myGun.mode};canReset(true);if(!myGun.has)toggleGun();if(myGun.mode!=='tiro')gunMode();myGun.ammo=6;canGame={hits:0,end:performance.now()+30000};$('canHud').classList.remove('hidden');toast('Entrada: 10 fichas. Derrube as 8 latinhas em 30 segundos! Botão direito mira, clique atira.')}
function canEnd(all){if(!canGame)return;const h=canGame.hits,prize=h*3+(all?25:0);canGame=null;
  if(canPrevGun){try{if(myGun.mode!==canPrevGun.mode)gunMode();if(myGun.has!==canPrevGun.has)toggleGun()}catch(e){}canPrevGun=null} // devolve a arma como estava$('canHud').classList.add('hidden');if(prize)Carteira.add(prize,'latinhas');
  toast((all?'Derrubou todas! ':'Tempo! ')+h+' latinha(s): +'+prize+' fichas.');if(online)netSend({t:'chat',text:'derrubou '+h+'/8 latinhas no tiro ao alvo '});setTimeout(()=>{if(!canGame)canReset(true)},2500)}

/* ---------------- JUKEBOX (YouTube, sem servidor) ---------------- */
const JUKE={x:-4.55,z:-ROOM.z+0.3};let JB={q:[],cur:null,seq:0},ytP=null,ytReady=false,ytWant=null,jbVol=+(localStorage.getItem('s3d_jbvol')||70),jbLight=null,jbMute=false;
{const g=new THREE.Group();g.position.set(JUKE.x,0,JUKE.z);scene.add(g);const wood=mat(0x5a2a12,0.45),chrome=mat(0xd8d8d8,0.2,{metalness:0.9});
  box(0.78,1.05,0.5,wood,0,0.525,0,g);const arch=new THREE.Mesh(new THREE.CylinderGeometry(0.39,0.39,0.5,28),wood);arch.rotation.x=Math.PI/2;arch.position.set(0,1.05,0);g.add(arch);
  const glow=new THREE.MeshStandardMaterial({color:0xff9a3c,emissive:0xff7a1c,emissiveIntensity:1.2,roughness:0.4});jbLight=glow;
  const tube=new THREE.Mesh(new THREE.TorusGeometry(0.33,0.025,8,32,Math.PI),glow);tube.position.set(0,1.05,0.255);g.add(tube);
  for(const dx of [-0.33,0.33])box(0.05,0.95,0.03,glow,dx,0.55,0.255,g,false);
  const grille=canvasTex(256,256,(c,w,h)=>{c.fillStyle='#1a0f08';c.fillRect(0,0,w,h);c.strokeStyle='#c9a04a';c.lineWidth=5;for(let x=10;x<w;x+=22){c.beginPath();c.moveTo(x,0);c.lineTo(x,h);c.stroke()}});
  const gm=new THREE.Mesh(new THREE.PlaneGeometry(0.56,0.42),mat(0xffffff,0.5,{map:grille}));gm.position.set(0,0.32,0.252);g.add(gm);
  const scr=canvasTex(256,128,(c,w,h)=>{c.fillStyle='#f3e6c4';c.fillRect(0,0,w,h);c.fillStyle='#7a1d10';c.font='bold 40px Georgia';c.textAlign='center';c.textBaseline='middle';c.fillText('JUKEBOX',w/2,h/2-12);c.font='18px Arial';c.fillText('E: escolher música',w/2,h/2+28)});
  const sm=new THREE.Mesh(new THREE.PlaneGeometry(0.5,0.25),new THREE.MeshBasicMaterial({map:scr}));sm.position.set(0,0.82,0.252);g.add(sm);box(0.6,0.04,0.06,chrome,0,0.62,0.27,g,false);
  const pl=new THREE.PointLight(0xff8a3c,1.2,2.2,2);pl.position.set(0,1.0,0.5);g.add(pl);collider(JUKE.x-0.42,JUKE.x+0.42,0,1.45,JUKE.z-0.28,JUKE.z+0.28)}
function ytList(s){const m=(s||'').match(/[?&]list=([A-Za-z0-9_-]{10,})/);return m?m[1]:null}
function ytId(s){s=(s||'').trim();let m=s.match(/(?:youtu\.be\/|v=|\/shorts\/|\/embed\/|\/live\/)([A-Za-z0-9_-]{11})/);if(m)return m[1];if(/^[A-Za-z0-9_-]{11}$/.test(s))return s;return null}
function ytLoad(){if(window.YT&&window.YT.Player){ytMake();return}if(document.getElementById('ytapi'))return;const sc=document.createElement('script');sc.id='ytapi';sc.src='https://www.youtube.com/iframe_api';document.head.appendChild(sc);
  window.onYouTubeIframeAPIReady=ytMake}
function ytMake(){if(ytP)return;const d=document.createElement('div');d.id='ytBox';d.style.cssText='position:fixed;left:-400px;top:0;width:320px;height:180px;opacity:0.01;pointer-events:none';const inner=document.createElement('div');inner.id='ytInner';d.appendChild(inner);document.body.appendChild(d);
  ytP=new YT.Player('ytInner',{width:320,height:180,playerVars:{autoplay:1,controls:0,disablekb:1,playsinline:1,rel:0},events:{onReady:()=>{ytReady=true;if(ytWant)jbApply()},
    onStateChange:e=>{if(e.data===YT.PlayerState.ENDED&&jbOwner())jbNext();if(e.data===YT.PlayerState.PLAYING){try{const t=ytP.getVideoData().title;if(t&&JB.cur&&!JB.cur.title){JB.cur.title=t;if(jbOwner())jbSend()}}catch(_){}}},
    onError:e=>{toast('Esse vídeo não deixa tocar fora do YouTube (código '+e.data+'). Pulando.');if(jbOwner())jbNext()}}})}
function jbOwner(){return !online||isHost}
function jbSend(){JB.seq++;if(online)netSend({t:'jb',s:JB});jbApply()}
function jbApply(){ytWant=JB.cur;if(!JB.cur){if(ytReady)try{ytP.stopVideo()}catch(e){}jbUI();return}ytLoad();if(!ytReady)return;
  const off=Math.max(0,(Date.now()-JB.cur.t0)/1000);try{const cur=ytP.getVideoData&&ytP.getVideoData().video_id;
    if(cur!==JB.cur.id)ytP.loadVideoById({videoId:JB.cur.id,startSeconds:off});else if(Math.abs(ytP.getCurrentTime()-off)>4)ytP.seekTo(off,true)}catch(e){}jbUI()}
function jbReq(act,id,by,i,d){if(!jbOwner()){netSend({t:'jbReq',act,id,by:myName,i,d});return}
  if(act==='add'){const it={id,by:by||myName,title:titleCache[id]||''};if(!JB.cur){JB.cur={...it,t0:Date.now()}}else{if(JB.q.length>=100){toast('Fila cheia (100 músicas).');return}JB.q.push(it)}jbTitles()}
  else if(act==='list'){jbExpand(id,by||myName);return}
  else if(act==='skip')jbNext(true);else if(act==='stop'){JB.cur=null;JB.q=[]}
  else if(act==='rm'){if(JB.q[i])JB.q.splice(i,1)}
  else if(act==='mv'){const j=i+d;if(JB.q[i]&&j>=0&&j<JB.q.length){const t=JB.q[i];JB.q[i]=JB.q[j];JB.q[j]=t}}
  else if(act==='now'){if(JB.q[i]){const t=JB.q.splice(i,1)[0];JB.q.unshift(t);jbNext(true)}}
  jbSend()}
/* playlist: um player escondido carrega a lista só para pegar os vídeos, e eles entram na fila */
function jbExpand(list,by){ytLoad();const go=()=>{if(!(window.YT&&YT.Player)){setTimeout(go,500);return}
  const d=document.createElement('div');d.style.cssText='position:fixed;left:-900px;top:0;width:200px;height:120px;opacity:0.01;pointer-events:none';const inner=document.createElement('div');d.appendChild(inner);document.body.appendChild(d);
  let done=false;const fin=ids=>{if(done)return;done=true;try{pl.destroy()}catch(e){}d.remove();
    if(!ids||!ids.length){toast('Não consegui abrir essa playlist (ela precisa ser pública ou não listada).');return}
    let n=0;for(const id of ids.slice(0,100)){const it={id,by,title:titleCache[id]||''};if(!JB.cur)JB.cur={...it,t0:Date.now()};else if(JB.q.length<100){JB.q.push(it);n++}else break}
    toast('Playlist na fila: '+ids.length+' músicas.');jbTitles();jbSend()};
  const pl=new YT.Player(inner,{width:200,height:120,playerVars:{autoplay:0,listType:'playlist',list},events:{
    onReady:()=>{try{pl.cuePlaylist({listType:'playlist',list})}catch(e){}let k=0;const poll=()=>{let ids=null;try{ids=pl.getPlaylist()}catch(e){}if(ids&&ids.length)fin(ids);else if(++k<30)setTimeout(poll,400);else fin(null)};setTimeout(poll,600)},
    onError:()=>fin(null)}})};go()}
/* nomes das músicas (noembed, sem chave): vai preenchendo aos poucos */
const titleCache={};let titleBusy=false;
function jbTitles(){if(titleBusy||!jbOwner())return;const all=[JB.cur,...JB.q].filter(x=>x&&!x.title);const it=all[0];if(!it)return;
  if(titleCache[it.id]){for(const x of [JB.cur,...JB.q])if(x&&x.id===it.id)x.title=titleCache[it.id];jbSend();setTimeout(jbTitles,50);return}
  titleBusy=true;fetch('https://noembed.com/embed?url='+encodeURIComponent('https://www.youtube.com/watch?v='+it.id)).then(r=>r.json()).then(j=>{titleCache[it.id]=(j&&j.title)||'(sem nome)'}).catch(()=>{titleCache[it.id]='(sem nome)'})
    .finally(()=>{titleBusy=false;for(const x of [JB.cur,...JB.q])if(x&&x.id===it.id)x.title=titleCache[it.id];jbSend();setTimeout(jbTitles,150)})}
function jbNext(send){const n=JB.q.shift();JB.cur=n?{...n,t0:Date.now()}:null;if(send!==true)jbSend()}
function jbUI(){const el=$('jbNow');if(!JB.cur){el.classList.add('hidden');return}el.classList.remove('hidden');el.textContent=''+(JB.cur.title||'tocando...')+(JB.q.length?' · fila: '+JB.q.length:'')}
function jbTick(now){if(jbOwner()&&online&&JB.cur&&now-(jbTick.s||0)>8000){jbTick.s=now;netSend({t:'jb',s:JB})}if(!ytReady||!ytP||!JB.cur)return;if(now-(jbTick.t||0)<400)return;jbTick.t=now;
  const d=Math.hypot(me.x-JUKE.x,me.z-JUKE.z);let v=jbVol*Math.max(0.18,1-d/14);if(inGym(me.x))v*=0.45;if(jbMute)v=0;try{ytP.setVolume(Math.round(v))}catch(e){}
  if(jbLight)jbLight.emissiveIntensity=1+Math.sin(now/180)*0.5}
function nearJuke(){return Math.hypot(me.x-JUKE.x,me.z-JUKE.z)<1.4}
function jukeMenu(){const own=jbOwner();
  const cur=JB.cur?`<p>Tocando: <b>${esc(JB.cur.title||JB.cur.id)}</b> <span class="mute">(${esc(JB.cur.by||'')})</span></p>`:'<p class="mute">Nada tocando.</p>';
  const q=JB.q.length?'<div class="jbList">'+JB.q.map((x,i)=>`<div class="jbIt"><span>${i+1}. ${esc(x.title||x.id)} <small>${esc(x.by||'')}</small></span>${own?`<span class="jbB"><button data-m="now:${i}">tocar</button><button data-m="mv:${i}:-1">subir</button><button data-m="mv:${i}:1">descer</button><button data-m="rm:${i}">tirar</button></span>`:''}</div>`).join('')+'</div>':'<p class="mute">Fila vazia.</p>';
  barMenu(`<h3>Jukebox</h3>${cur}<p>Cole o link de um vídeo <b>ou de uma playlist</b> do YouTube:</p><input id="jbIn" placeholder="https://www.youtube.com/watch?v=...  ou  ...playlist?list=..." style="width:100%;padding:9px;border-radius:8px;border:1px solid #445;background:#0e1218;color:#fff;font-size:14px">
    <button data-m="add" class="gold">Pôr na fila</button><p><b>Fila</b> (${JB.q.length})${own?'':' <span class="mute">quem criou a sala pode mudar a ordem e tirar músicas</span>'}</p>${q}
    <div class="bxRow" style="grid-template-columns:1fr 1fr 1fr">${own?'<button data-m="skip">Pular</button><button data-m="stop">Parar tudo</button>':'<span></span><span></span>'}<button data-m="mute">${jbMute?'Ligar som':'Mudo (só eu)'}</button></div>
    <p>Volume (só para você): <input id="jbV" type="range" min="0" max="100" value="${jbVol}" style="width:60%"></p><p class="mute">Todo mundo da sala ouve a mesma música. Mais longe da jukebox, mais baixo.</p>`,
    v=>{if(v==='add'){const raw=$('jbIn').value,list=ytList(raw),id=ytId(raw);if(list){jbReq('list',list);toast('Abrindo a playlist...')}else if(id){jbReq('add',id);toast('Música na fila!')}else{toast('Link do YouTube não reconhecido.');return false}}
      else if(v==='skip')jbReq('skip');else if(v==='stop')jbReq('stop');else if(v==='mute'){jbMute=!jbMute}
      else{const [a,i,d]=v.split(':');jbReq(a,null,null,+i,+(d||0));setTimeout(jukeMenu,120);return false}});
  setTimeout(()=>{const i=$('jbIn');if(i)i.focus();const r=$('jbV');if(r)r.oninput=()=>{jbVol=+r.value;localStorage.setItem('s3d_jbvol',jbVol)}},50)}
// a lista aberta atualiza quando a fila muda
function jbMenuRefresh(){const el=$('bxMenu');if(!el.classList.contains('hidden')&&el.querySelector('#jbIn')&&document.activeElement!==el.querySelector('#jbIn'))jukeMenu()}

/* ---------------- BRAÇO DE FERRO ---------------- */
const AW={x:-2.7,z:2.3,h:0.98};const AWLV={facil:{nome:'Fácil',rate:4.2,acc:0.3,prize:30},medio:{nome:'Médio',rate:6,acc:0.5,prize:60},dificil:{nome:'Difícil',rate:7.6,acc:0.68,prize:120},impossivel:{nome:'Impossível',rate:9.5,acc:0.85,prize:240}};
let AWS={owner:null,a:null,b:null,phase:'idle',p:0,t:0,seq:0,w:null},awLast=0,awPaid='';const AWAV={};
{const g=new THREE.Group();g.position.set(AW.x,0,AW.z);scene.add(g);const wood=mat(0x4a2a14,0.55),dark=mat(0x1c120a,0.7);
  cyl(0.42,0.42,0.05,wood,0,AW.h-0.025,0,g,24);cyl(0.05,0.06,AW.h-0.05,dark,0,(AW.h-0.05)/2,0,g,10);cyl(0.28,0.3,0.04,dark,0,0.02,0,g,20);
  for(const dx of [-0.2,0.2]){cyl(0.05,0.055,0.03,mat(0x7a1f18,0.6),dx,AW.h+0.015,0,g,14)}
  const pegs=mat(0xb8b8b8,0.3,{metalness:0.8});for(const dx of [-0.3,0.3])cyl(0.012,0.012,0.12,pegs,dx,AW.h+0.06,-0.12,g,8);
  collider(AW.x-0.42,AW.x+0.42,0,AW.h,AW.z-0.42,AW.z+0.42);
  const sg=canvasTex(256,96,(c,w,h)=>{c.fillStyle='#1b120a';c.fillRect(0,0,w,h);c.fillStyle='#ffd27a';c.font='bold 30px Georgia';c.textAlign='center';c.textBaseline='middle';c.fillText('BRAÇO DE FERRO',w/2,h/2)});
  for(const ry of [0,Math.PI]){const sm=new THREE.Mesh(new THREE.PlaneGeometry(0.62,0.23),new THREE.MeshBasicMaterial({map:sg}));sm.position.set(AW.x,1.85,AW.z);sm.rotation.y=ry;scene.add(sm)} /* duas faces de costas uma pra outra: o texto lê certo dos dois lados */cyl(0.006,0.006,ROOM.h-1.96,dark,AW.x,(ROOM.h+1.96)/2,AW.z,scene,6)}
function awSide(id){return AWS.a&&AWS.a.id===id?-1:1}
function awSpot(id){const s=awSide(id);return {x:AW.x+s*0.5,z:AW.z+s*-0.12,yaw:s<0?-Math.PI/2:Math.PI/2}} // yaw no padrão do me.yaw
function nearArm(){return Math.hypot(me.x-AW.x,me.z-AW.z)<1.3}
function awIn(){return mode==='arm'}
function awSendS(){AWS.seq++;awLast=performance.now();netSend({t:'awS',s:AWS})}
function awMenu(){const busy=AWS.phase!=='idle'&&AWS.phase!=='wait';const waitOther=AWS.phase==='wait'&&AWS.a&&AWS.a.id!==myId;
  if(busy){toast('Tem uma disputa rolando. Espere acabar.');return}
  let h='<h3>Braço de ferro</h3><p>Aperte <b>ESPAÇO</b> o mais rápido que puder. Apertar quando o anel fica <b style="color:#2ecc71">verde</b> vale o dobro.</p>';
  if(waitOther)h+=`<button data-m="join" class="gold">Encarar ${esc(AWS.a.name)}</button>`;
  else{h+='<div class="bxRow">'+Object.entries(AWLV).map(([k,v])=>`<button data-m="bot:${k}">${v.nome}<small>+${v.prize} fichas</small></button>`).join('')+'</div>';if(online)h+='<button data-m="wait">Esperar um amigo (+100 fichas)</button>'}
  h+='<p class="mute">Perder custa 20 fichas.</p>';
  barMenu(h,v=>{if(v==='join'){netSend({t:'awJoin',id:myId,name:myName,color:myColorIdx()});return}if(v==='wait'){awOpen(null);return}if(v.startsWith('bot:'))awOpen(v.slice(4))})}
function awOpen(lv){if(miniBusy()){toast('Termine o que está fazendo antes.');return}AWS={owner:myId,a:{id:myId,name:myName,color:myColorIdx()},b:null,phase:'wait',p:0,t:0,seq:AWS.seq,w:null};awEnter();
  if(lv){AWS.b={id:'AW_'+myId,name:['Braço de Aço','Tonhão','Zé Bigorna','Zé do Gás'][Math.floor(Math.random()*4)]+' ('+AWLV[lv].nome+')',color:(myColorIdx()+2)%PCOL.length,bot:lv};AWS.phase='ready';AWS.t=3}awSendS()}
function awEnter(){mode='arm';myGun.has=false;dartMode=false;if(me.held)dropHeld();const s=awSpot(myId);me.x=s.x;me.z=s.z;me.yaw=s.yaw;me.vx=me.vz=0;$('awHud').classList.remove('hidden')}
function awLeave(){if(mode==='arm'){mode='walk';const s=awSpot(myId);me.x=AW.x+awSide(myId)*1.05;me.z=AW.z;me.yaw=s.yaw+Math.PI;}$('awHud').classList.add('hidden');const av=avatars[myId];if(av)av.arm=null}
function awReset(){if(mode==='arm')awLeave();for(const k in AWAV){scene.remove(AWAV[k].root);delete AWAV[k]}for(const id in avatars)avatars[id].arm=null;AWS={owner:null,a:null,b:null,phase:'idle',p:0,t:0,seq:AWS.seq,w:null};$('awHud').classList.add('hidden')}
function awPush(id,mult){if(AWS.phase!=='go')return;const s=awSide(id);AWS.p=clamp(AWS.p+s*0.028*mult,-1,1)} // p>0: lado B ganhando
function awRing(now){return 0.5+0.5*Math.sin(now/1000*5.2)} // anel de força: verde perto de 1
function awKey(e){if(e.code==='Space'&&!e.repeat){e.preventDefault();const now=performance.now();const good=awRing(now)>0.8;const mult=good?2:1;
    if(AWS.owner===myId)awPush(myId,mult);else netSend({t:'awPush',id:myId,m:mult});$('awHud').classList.toggle('good',good);sfx(good?'soco':'soco_ar',4);return}
  if(e.code==='KeyE'&&!e.repeat){if(AWS.owner===myId){if(AWS.phase==='wait'||!AWS.b){AWS.phase='idle';awSendS();awReset();return}awEnd(AWS.a.id===myId?AWS.b.id:AWS.a.id)}else netSend({t:'awLeave',id:myId})}
  if(e.code==='KeyT'){e.preventDefault();openChat()}}
function awEnd(w){AWS.w=w;AWS.phase='over';AWS.t=3.5;awSendS();awOnOver()}
function awOnOver(){const w=AWS.w;sfx('sino',10);const meIn=(AWS.a&&AWS.a.id===myId)||(AWS.b&&AWS.b.id===myId);const key=AWS.seq+'|'+w;
  const wn=w&&(AWS.a.id===w?AWS.a.name:AWS.b.name);$('awMsg').textContent=wn?wn+' VENCEU!':'EMPATE — ninguém paga';
  if(meIn&&awPaid!==key){awPaid=key;const opp=AWS.a.id===myId?AWS.b:AWS.a;const prize=opp&&opp.bot?AWLV[opp.bot].prize:100;if(!w)toast('Empate no braço de ferro. Ninguém paga.');else if(w===myId){Carteira.add(prize,'braço');toast('Ganhou no braço de ferro! +'+prize+' fichas.')}else{Carteira.add(-20,'braço');toast('Perdeu no braço de ferro. -20 fichas.')}}}
function awNet(m){switch(m.t){
  case 'awS':{const old=AWS.phase;AWS=m.s;awLast=performance.now();if(AWS.phase==='idle'){if(old!=='idle')awReset();return}
    const meIn=(AWS.a&&AWS.a.id===myId)||(AWS.b&&AWS.b.id===myId);if(meIn&&mode!=='arm')awEnter();if(AWS.phase==='over'&&old!=='over')awOnOver();break}
  case 'awJoin':if(AWS.owner===myId&&AWS.phase==='wait'&&!AWS.b){AWS.b={id:m.id,name:m.name,color:m.color||1};AWS.phase='ready';AWS.t=3;awSendS()}break;
  case 'awPush':if(AWS.owner===myId)awPush(m.id,m.m===2?2:1);break;
  case 'awLeave':if(AWS.owner===myId){if(AWS.phase==='go'||AWS.phase==='ready')awEnd(AWS.a.id===m.id?AWS.b.id:AWS.a.id);else if(AWS.b&&AWS.b.id===m.id){AWS.b=null;AWS.phase='wait';awSendS()}}break}}
function awTick(dt,now){
  if(AWS.phase!=='idle'&&AWS.owner!==myId&&now-awLast>6000)awReset();
  if(AWS.owner===myId&&AWS.phase!=='idle'&&AWS.phase!=='wait'){AWS.t-=dt;
    if(AWS.phase==='ready'&&AWS.t<=0){AWS.phase='go';AWS.t=25;AWS.p=0;sfx('sino',10);awSendS()}
    else if(AWS.phase==='go'){for(const F of [AWS.a,AWS.b])if(F&&F.bot){const L=AWLV[F.bot];F.acc=(F.acc||0)+dt*L.rate*(0.8+Math.random()*0.4);while(F.acc>=1){F.acc-=1;awPush(F.id,Math.random()<L.acc?2:1)}}
      if(Math.abs(AWS.p)>=1)awEnd(AWS.p>0?AWS.b.id:AWS.a.id);else if(AWS.t<=0)awEnd(Math.abs(AWS.p)<0.05?null:(AWS.p>0?AWS.b.id:AWS.a.id));else if(now-awLast>66)awSendS()}
    else if(AWS.phase==='over'&&AWS.t<=0){AWS.phase='idle';awSendS();awReset();return}}
  // bonecos
  const inv=[AWS.a,AWS.b].filter(Boolean);
  for(const id in avatars){const av=avatars[id];const f=inv.find(x=>x.id===id);av.arm=f&&AWS.phase!=='idle'&&AWS.phase!=='wait'||f&&AWS.phase==='wait'?{side:awSide(id),p:AWS.p}:null;
    if(av.arm&&id!==myId){const s=awSpot(id);av.tx=s.x;av.tz=s.z;av.tyaw=s.yaw}}
  for(const id in AWAV)if(!inv.some(f=>f.id===id&&f.bot)){scene.remove(AWAV[id].root);delete AWAV[id]}
  for(const f of inv){if(!f.bot)continue;let av=AWAV[f.id];if(!av){av=AWAV[f.id]=npcAvatar({id:f.id,name:f.name,color:f.color,sub:'braço de ferro'})}
    const s=awSpot(f.id);av.x=s.x;av.z=s.z;av.yaw=s.yaw;av.arm={side:awSide(f.id),p:AWS.p};npcTick(av,dt,now)}
  if(awIn()){me.x=awSpot(myId).x;me.z=awSpot(myId).z}
  // tela
  const show=AWS.phase!=='idle'&&(awIn()||Math.hypot(me.x-AW.x,me.z-AW.z)<4);$('awHud').classList.toggle('hidden',!show);if(!show)return;
  const mk=$('awBar').querySelector('b');mk.style.left=(50+AWS.p*50)+'%';
  $('awA').textContent=AWS.a?AWS.a.name:'';$('awB').textContent=AWS.b?AWS.b.name:'esperando...';
  const r=awRing(now);$('awRingI').style.transform='scale('+(0.6+r*0.6)+')';$('awRingI').style.borderColor=r>0.8?'#2ecc71':'#e9b84a';
  if(AWS.phase==='ready')$('awMsg').textContent=Math.max(1,Math.ceil(AWS.t))+'';else if(AWS.phase==='go'&&AWS.t>23.6)$('awMsg').textContent='JÁ!';else if(AWS.phase==='go')$('awMsg').textContent='';else if(AWS.phase==='wait')$('awMsg').textContent='Esperando adversário';
  else if(AWS.phase==='over'){const wn=AWS.w&&AWS.a&&AWS.b?(AWS.a.id===AWS.w?AWS.a.name:AWS.b.name):'';$('awMsg').textContent=wn?wn+' VENCEU!':'EMPATE — ninguém paga'}
  $('awRing').classList.toggle('hidden',!awIn()||AWS.phase!=='go')}
function awCam(cam){if(!awIn())return false;const s=awSide(myId);cam.position.set(AW.x+s*0.55,1.55,AW.z+1.05);cam.lookAt(AW.x-s*0.05,AW.h+0.18,AW.z);return true}
// IK: mão direita no meio da mesa, cotovelo apoiado; os braços tombam para o lado de quem está perdendo
function armWrestIK(av,mc,m){if(!av.arm)return;const s=av.arm.side,ang=clamp(av.arm.p,-1,1)*1.2,L=0.25;
  const cx=AW.x,cz=AW.z,cy=AW.h+0.03;const hx=cx+s*0.035,hy=cy+Math.cos(ang)*L,hz=cz+Math.sin(ang)*L;
  m.updateMatrixWorld(true);const inv=new THREE.Matrix4().copy(m.matrixWorld).invert();const T=new THREE.Vector3(hx,hy,hz).applyMatrix4(inv);
  armIK(mc,m,'N',T,new THREE.Vector3(-0.25,-1,-0.35))}

/* ---------------- quem está perto (E) e dicas ---------------- */
function barE(){if(nearRing())return bxMenu;if(nearArm())return awMenu;if(nearJuke())return jukeMenu;if(nearCans())return canStart;if(nearCounter())return drinkMenu;return null}
function barHint(){if(nearRing())return 'E: subir no ringue (lutar contra robô ou amigo)';if(nearArm())return 'E: braço de ferro';if(nearJuke())return 'E: jukebox (músicas do YouTube)';if(nearCans())return 'E: tiro às latinhas (30 segundos)';if(nearCounter())return 'E: balcão do Seu Zé (bebidas e lojinha)';return ''}
function barNet(m){if(m.t.startsWith('aw'))return awNet(m);
  if(m.t==='jb'){const qn=JSON.stringify(JB.q);JB=m.s;jbApply();if(JSON.stringify(JB.q)!==qn)jbMenuRefresh();return}
  if(m.t==='jbReq'){if(jbOwner())jbReq(m.act,m.id,m.by,m.i,m.d);return}
  if(m.t==='can'){canKnock(m.i,m.d,m.from);return}
  if(m.t==='canReset'){canReset(false);return}}
const soloPaused=()=>!online&&!$('pause').classList.contains('hidden'); // jogando sozinho com o menu de pausa aberto: luta e braço de ferro param
function barTick(dt,now){drunkTick(dt,now);canTick(dt,now);jbTick(now);if(!soloPaused())try{awTick(dt,now)}catch(e){console.warn('braço',e)}
  if(!waiterAv&&inGame){waiterAv=npcAvatar({id:'garcom',name:'Seu Zé',colHex:'#f2f2f2',color:2,sub:'garçom · E para pedir'});waiterAv.x=WAITER.x;waiterAv.z=WAITER.z;waiterAv.yaw=Math.PI*0.5}
  if(waiterAv){const d=Math.hypot(me.x-WAITER.x,me.z-WAITER.z);const want=d<4?Math.atan2(-(me.x-WAITER.x),-(me.z-WAITER.z)):Math.PI*0.75;let dy=want-waiterAv.yaw;dy=Math.atan2(Math.sin(dy),Math.cos(dy));waiterAv.yaw+=dy*Math.min(1,dt*3);npcTick(waiterAv,dt,now)}}
// quem entra na sala recebe a música que está tocando
function jbOnJoin(){if(jbOwner()&&JB.cur)netSend({t:'jb',s:JB})}
