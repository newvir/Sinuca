/* ================= LOJINHA DO BALCÃO (só visual: não muda a física) ================= */
const LOJA={
  cue:{nome:'Tacos',itens:[['classico','Taco da casa',0],['vinho','Taco da casa pintado de vinho',250],['noite','Taco da casa azul-noite',400],['jade','Taco da casa jade',600],['carbono','Taco da casa cor de carbono',900],['ouro','Taco da casa dourado',2000],
    ['m:boteco','Boteco',300],['m:classico','Clássico de torneio',300],['m:snooker','Snooker',400],['m:chita','Chita (festa junina)',500],['m:brasil','Verde-amarelo',600],['m:camuflado','Camuflado',600],['m:quadriculado','Bandeirada (corrida)',600],
    ['m:jacaranda','Jacarandá',700],['m:zebrano','Zebrano',700],['m:marmore','Mármore',700],['m:neon','Neon',800],['m:chamas','Chamas',800],['m:carbono','Carbono',900],['m:pixel','Pixel 8-bit',900],
    ['m:madreperola','Madrepérola',1000],['m:galaxia','Galáxia',1200],['m:ouro','Ouro',1200],['m:mascote','Mascote do Bar',1500],['m:couro_cangaco','Couro de cangaço',1500],['m:mascote_acao','Mascote em ação',2000],['m:mascote_relax','Mascote relax',2000]]},
  shirt:{nome:'Camisas',itens:[['','Cor do jogador',0],['branca','Branca',150],['preta','Preta',150],['rosa','Rosa',200],['ciano','Ciano',200],['vinho','Vinho',250],['dourada','Dourada',1200]]},
  cap:{nome:'Boné',itens:[['','Sem boné',0],['preto','Boné preto',200],['vermelho','Boné vermelho',200],['azul','Boné azul',200],['dourado','Boné dourado',900]]},
  chain:{nome:'Corrente',itens:[['','Sem corrente',0],['prata','Corrente de prata',500],['ouro','Corrente de ouro',1500]]},
  chalk:{nome:'Giz (enfeite)',itens:[['','Sem giz',0],['azul','Giz azul',50],['verde','Giz verde',50],['vermelho','Giz vermelho',80]]},
  felt:{nome:'Feltro da sua mesa',itens:[['roxo','Roxo',400],['preto','Preto',600],['rosa','Rosa',500],['mostarda','Mostarda',500]]}};
const CUE_SKIN={vinho:{c:0xb04848,m:0.1,r:0.35},noite:{c:0x5468a8,m:0.2,r:0.3},jade:{c:0x6cc79a,m:0.1,r:0.25},carbono:{c:0x3a3a3a,m:0.55,r:0.3},ouro:{c:0xffd27a,m:0.85,r:0.22}};
const SHIRT_HEX={branca:'#eeeeee',preta:'#1c1c1c',rosa:'#ff6fa8',ciano:'#18c0d0',vinho:'#6a1a24',dourada:'#d4a017'};
const CAP_HEX={preto:0x161616,vermelho:0xb51d1d,azul:0x1d3fa8,dourado:0xd9a521};
const CHALK_HEX={azul:0x3d7be0,verde:0x27a55a,vermelho:0xd0342c};
Object.assign(FELTS,{roxo:0x4a2470,preto:0x1d1d22,rosa:0xa8456e,mostarda:0x9a7a1c});
let myCos={cue:'classico',shirt:'',cap:'',chain:'',chalk:'',pants:'',shoes:'',gun:''},myOwned=['cue:classico'];
try{const c=JSON.parse(localStorage.getItem('s3d_cos')||'null');if(c)Object.assign(myCos,c);const o=JSON.parse(localStorage.getItem('s3d_owned')||'null');if(Array.isArray(o))myOwned=o}catch(e){}
const owns=(cat,k)=>!k||(LOJA[cat]&&LOJA[cat].itens.some(i=>i[0]===k&&i[2]===0))||myOwned.includes(cat+':'+k);
function cosSave(){localStorage.setItem('s3d_cos',JSON.stringify(myCos));localStorage.setItem('s3d_owned',JSON.stringify(myOwned))}
/* bots: visual fixo pelo nome, igual em todos os computadores */
function botCos(id){let h=0;for(const ch of String(id))h=(h*31+ch.charCodeAt(0))>>>0;const pick=(a)=>a[(h=(h*1103515245+12345)>>>0)%a.length];
  return {cue:pick(['classico','classico','vinho','noite','m:boteco','m:snooker','m:jacaranda']),shirt:'',cap:pick(['','','preto','vermelho','azul']),chain:pick(['','','','prata','ouro']),chalk:pick(['','azul'])}}
function cosOf(id){if(id===myId)return myCos;if(isBot(id))return window.__cosBot||botCos(id);const av=avatars[id];return (av&&av.cos)||{}}
/* tacos da lojinha com modelo próprio (modelos/tacos/taco_<nome>.glb): só baixa quando alguém usa */
const cueTpls={};
function loadCueTpl(name,cb){const c=cueTpls[name];if(c&&c!=='...'){cb&&cb(c);return}if(c==='...'){(loadCueTpl.w[name]=loadCueTpl.w[name]||[]).push(cb);return}
  cueTpls[name]='...';(loadCueTpl.w[name]=loadCueTpl.w[name]||[]).push(cb);
  gltfLoader.load('modelos/tacos/taco_'+name+'.glb',g=>{cueTpls[name]=g.scene;const w=loadCueTpl.w[name]||[];loadCueTpl.w[name]=[];w.forEach(f=>{try{f&&f(g.scene)}catch(e){console.warn('taco pronto',e)}})},undefined,()=>{delete cueTpls[name];console.warn('taco '+name+' não carregou')})}
loadCueTpl.w={};
function cueFromTpl(tpl){const g=new THREE.Group(),m=tpl.clone();m.traverse(o=>{if(o.isMesh)o.castShadow=Q.shadow>0});
  const inner=new THREE.Group();inner.add(m);inner.rotation.y=-Math.PI/2;inner.scale.setScalar(0.97);inner.position.z=-0.754*0.97;g.add(inner);return g}
/* monta o taco de um visual: modelo da loja (se já baixou) ou o taco da casa pintado */
function cueBuild(cos,colorIdx,onReady){cos=cos||{};const k=cos.cue||'';
  if(k.startsWith('m:')){const nm=k.slice(2),t=cueTpls[nm];if(t&&t!=='...')return cueSkin(cueFromTpl(t),{chalk:cos.chalk});loadCueTpl(nm,onReady);return cueSkin(makeCueMesh(colorIdx),{chalk:cos.chalk})}
  return cueSkin(makeCueMesh(colorIdx),cos)}
/* taco: pinta o modelo e põe o giz na ponta */
function cueSkin(g,cos){cos=cos||{};const sk=CUE_SKIN[cos.cue];
  if(sk)g.traverse(o=>{if(!o.isMesh)return;const bb=o.geometry.boundingBox||(o.geometry.computeBoundingBox(),o.geometry.boundingBox);
    o.material=o.material.clone();o.material.color&&o.material.color.multiply(new THREE.Color(sk.c));if('metalness' in o.material){o.material.metalness=sk.m;o.material.roughness=sk.r}});
  if(CHALK_HEX[cos.chalk]){const t=new THREE.Mesh(new THREE.CylinderGeometry(0.0071,0.0071,0.007,10),new THREE.MeshStandardMaterial({color:CHALK_HEX[cos.chalk],roughness:1}));t.rotation.x=Math.PI/2;t.position.z=-0.003;g.add(t)}
  return g}
function cueRefresh(id){const cos=cosOf(id),nm=(cos.cue||'').startsWith('m:')?cos.cue.slice(2):'',ready=!nm||!!(cueTpls[nm]&&cueTpls[nm]!=='...'),key=JSON.stringify([cos.cue,cos.chalk,ready,!!cueTpl]);
  const again=()=>cueRefresh(id);
  const av=avatars[id];if(av&&av.cueKey!==key){av.cueKey=key;const v=av.cue.visible;scene.remove(av.cue);av.cue=cueBuild(cos,S&&S.players[id]?S.players[id].color:0,again);av.cue.visible=v;scene.add(av.cue)}
  if(id===myId&&myCue.userData.key!==key){const v=myCue.visible;scene.remove(myCue);myCue=cueBuild(cos,0,again);myCue.userData.key=key;myCue.visible=v;scene.add(myCue)}}
/* boné e corrente: presos nos ossos da cabeça e do pescoço do boneco */
function accRemove(av){for(const o of av.acc||[]){if(o.parent)o.parent.remove(o)}av.acc=[]}
function accApply(av){const cos=cosOf(av.id),key=JSON.stringify([cos.cap,cos.chain]);const m=av.model,mc=m&&m.userData.mc;
  if(!mc||av.accKey===key+'|'+m.uuid)return;av.accKey=key+'|'+m.uuid;accRemove(av);
  m.updateMatrixWorld(true);const box=new THREE.Box3().setFromObject(m,true),mq=m.getWorldQuaternion(new THREE.Quaternion());
  const fw=new THREE.Vector3(0,0,1).applyQuaternion(mc.Rf).applyQuaternion(mq).setY(0).normalize(),up=new THREE.Vector3(0,1,0);
  const sc=(box.max.y-box.min.y)/1.75,lay=av.layer>0?av.layer:0;
  const head=mc.slot.head||mc.slot.neck,neck=mc.slot.neck||mc.slot.chest;
  if(CAP_HEX[cos.cap]&&head){const hp=head.getWorldPosition(new THREE.Vector3()),cm=new THREE.MeshStandardMaterial({color:CAP_HEX[cos.cap],roughness:0.7,metalness:cos.cap==='dourado'?0.6:0});
    const cap=new THREE.Group();const dome=new THREE.Mesh(new THREE.SphereGeometry(0.1,22,12,0,Math.PI*2,0,Math.PI/2),cm);dome.scale.set(1,0.82,1.1);cap.add(dome); // copa: meia esfera
    const btn=new THREE.Mesh(new THREE.SphereGeometry(0.012,8,6),cm);btn.position.y=0.082;cap.add(btn);
    const vis=new THREE.Mesh(new THREE.CylinderGeometry(0.095,0.095,0.007,20,1,false,-Math.PI/2.6,Math.PI/1.3),cm);vis.scale.set(0.95,1,1.45);vis.position.set(0,0.002,0.045);vis.rotation.x=0.12;cap.add(vis); // aba separada, levemente caída
    cap.scale.setScalar(sc);cap.position.set(hp.x,box.max.y-0.04*sc,hp.z).addScaledVector(fw,0.004*sc);cap.lookAt(cap.position.clone().add(fw));
    cap.traverse(o=>{o.layers.set(lay);if(o.isMesh)o.castShadow=true});head.attach(cap);av.acc.push(cap)}
  if((cos.chain==='prata'||cos.chain==='ouro')&&neck&&(mc.slot.neck||mc.slot.head)){const np=(mc.slot.neck||mc.slot.head).getWorldPosition(new THREE.Vector3());
    const gm=new THREE.MeshStandardMaterial({color:cos.chain==='ouro'?0xffcf4a:0xdfe3e8,metalness:1,roughness:0.22});
    const ch=new THREE.Group(); // corrente em "U": sai dos lados do pescoço e cai no peito
    const cv=new THREE.CatmullRomCurve3([new THREE.Vector3(-0.07,0.05,-0.02),new THREE.Vector3(-0.085,0,0.05),new THREE.Vector3(-0.06,-0.08,0.115),new THREE.Vector3(0,-0.12,0.135),new THREE.Vector3(0.06,-0.08,0.115),new THREE.Vector3(0.085,0,0.05),new THREE.Vector3(0.07,0.05,-0.02)]);
    ch.add(new THREE.Mesh(new THREE.TubeGeometry(cv,48,0.0055,6,false),gm));
    const pend=new THREE.Mesh(new THREE.CylinderGeometry(0.016,0.016,0.005,14),gm);pend.rotation.x=Math.PI/2-0.3;pend.position.set(0,-0.14,0.137);ch.add(pend);
    ch.scale.setScalar(sc);ch.position.copy(np).addScaledVector(up,-0.01*sc);ch.lookAt(ch.position.clone().add(fw));
    ch.traverse(o=>{o.layers.set(lay);if(o.isMesh)o.castShadow=true});(mc.slot.neck||mc.slot.chest).attach(ch);av.acc.push(ch)}}
/* aplica tudo de um jogador: taco, camisa (refaz o boneco), boné e corrente */
function cosApply(id){const av=avatars[id];if(!av||!S||!S.players[id])return;try{cueRefresh(id)}catch(e){console.warn('taco',e)}
  const cos=cosOf(id),sh=SHIRT_HEX[cos.shirt]||'',ok=[sh,cos.shirt||'',cos.pants||'',cos.shoes||''].join('|');
  if((av.outfitK||'')!==ok&&av.model){av.shirt=sh;av.outfitK=ok;avRebuild(id)}else{av.shirt=sh;try{accApply(av)}catch(e){console.warn('acessório',e)}}
  try{gunSkinAv(av,cos.gun||'')}catch(e){console.warn('arma',e)}}
function avRebuild(id){const av=avatars[id],p=S&&S.players[id];if(!av||!p)return;let skin=id===myId&&mySkinLocal?mySkinLocal:p.skin;if(!SKINS[skin]||skin==='personagem')skin='cj';
  loadSkin(skin).then(tpl=>{if(!tpl||avatars[id]!==av)return;const sk=SKINS[skin]||{};if(!sk.rigged)return;try{accRemove(av);av.accKey='';
    const m=buildSkinned(tpl,av.shirt||PCOL[p.color%PCOL.length],sk.norm);m.visible=false;m.userData.born=performance.now();if(av.model)av.body.remove(av.model);av.body.add(m);av.model=m;av.suit=m;av.layer=-1;accApply(av);try{outfitApply(m,cosOf(id))}catch(e){console.warn('roupa',e)}}catch(e){console.warn(e)}})}
function cosTick(now){if(!S||!inGame)return;if(now-(window.__cosT||0)<700)return;window.__cosT=now;
  for(const id in avatars){const av=avatars[id];if(!av.model)continue;const cos=cosOf(id),k=JSON.stringify(cos);if(av.cosSeen!==k+'|'+av.model.uuid){av.cosSeen=k+'|'+av.model.uuid;cosApply(id)}}}
function cosPose(){const now=performance.now();if(now-(window.__cosS||0)<3000)return undefined;window.__cosS=now;return myCos}
function cosRecv(id,c){const av=avatars[id];if(!av||!c||typeof c!=='object')return;const ok={};for(const k of ['cue','shirt','cap','chain','chalk','pants','shoes','gun'])if(typeof c[k]==='string'&&LOJA[k]&&LOJA[k].itens.some(i=>i[0]===c[k]))ok[k]=c[k];av.cos=ok}
/* ---------- prévia do taco na lojinha: gira devagar, inteiro em cima e o cabo de perto embaixo ---------- */
let PV=null;
function pvInit(){if(PV)return PV;const r=new THREE.WebGLRenderer({antialias:true,alpha:true});r.setPixelRatio(Math.min(2,window.devicePixelRatio||1));r.setSize(440,150,false);
  r.outputColorSpace=THREE.SRGBColorSpace;r.toneMapping=THREE.ACESFilmicToneMapping;r.toneMappingExposure=1.15;r.setScissorTest(true);r.domElement.className='cuePrev';
  const sc=new THREE.Scene();sc.add(new THREE.HemisphereLight(0xfff6e8,0x8a7050,2.2));const d=new THREE.DirectionalLight(0xffffff,2.4);d.position.set(0.4,1.2,1.5);sc.add(d);const d2=new THREE.DirectionalLight(0xffd8a0,0.9);d2.position.set(-1,-0.4,0.6);sc.add(d2);
  const spin=new THREE.Group(),turn=new THREE.Group();turn.rotation.y=Math.PI/2;spin.add(turn);sc.add(spin);
  PV={r,sc,spin,turn,cam:new THREE.OrthographicCamera(-1,1,1,-1,0.1,10),obj:null,key:'',raf:0};PV.cam.position.set(0,0,3);return PV}
function pvShow(k){const P=pvInit(),cos={cue:k,chalk:myCos.chalk},key=k+'|'+myCos.chalk;
  const nm=k.startsWith('m:')?k.slice(2):'',ready=!nm||!!(cueTpls[nm]&&cueTpls[nm]!=='...');
  if(P.key===key+ready)return;P.key=key+ready;if(P.obj)P.turn.remove(P.obj);P.obj=cueBuild(cos,0,()=>{if(P.key===key+false)pvShow(k)});P.turn.add(P.obj);P.spin.rotation.x=0;P.sc.updateMatrixWorld(true);{const b=new THREE.Box3().setFromObject(P.obj);P.x0=b.min.x;P.x1=b.max.x}
  const it=LOJA.cue.itens.find(i=>i[0]===k),el=$('pvName');if(el&&it)el.textContent=it[1]+(nm&&!ready?' (baixando...)':'');
  if(!P.raf)pvLoop()}
function pvLoop(){const P=PV;P.raf=0;const c=P.r.domElement;if(!document.body.contains(c)||$('bxMenu').classList.contains('hidden'))return;
  P.spin.rotation.x=performance.now()/1400;const r=P.r,cam=P.cam,W=440;
  const view=(y,h,cx,w)=>{r.setViewport(0,y,W,h);r.setScissor(0,y,W,h);const hh=w*h/W/2;cam.left=-w/2;cam.right=w/2;cam.top=hh;cam.bottom=-hh;cam.position.set(cx,0.02,3);cam.lookAt(cx,0,0);cam.updateProjectionMatrix();r.render(P.sc,cam)};
  r.setClearColor(0x000000,0);r.clear();const x0=isFinite(P.x0)?P.x0:-1.5,x1=isFinite(P.x1)?P.x1:0,L=x1-x0;view(80,70,(x0+x1)/2,L*1.05);view(0,80,x0+L*0.2,L*0.42);P.raf=requestAnimationFrame(pvLoop)}
/* ---------- menu ---------- */
function lojaMenu(cat){cat=cat||window.__lojaCat||'cue';window.__lojaCat=cat;const L=LOJA[cat];
  const tabs=Object.keys(LOJA).map(k=>`<button data-m="tab:${k}" class="${k===cat?'on':''}"><span class="tic" data-tab="${k}"></span>${LOJA[k].nome}</button>`).join('')+'<button data-m="codigo:x" class="cod">🔑 Código</button>';
  const cur=cat==='felt'?null:myCos[cat];
  const rows=L.itens.map(([k,n,p])=>{const have=owns(cat,k),using=cat!=='felt'&&cur===k;
    return `<button data-m="${have?'use':'buy'}:${cat}:${k}" class="lojaCard ${using?'on':''} ${have?'':'nao'}"><span class="lic" data-ic="${cat}|${k}"></span><b>${n}</b><small>${using?'usando':have?(cat==='felt'?'já é seu: escolha em "Cor da mesa"':'usar'):window.__buyArm===cat+':'+k?'clique de novo para comprar por '+p+' fichas':p+' fichas'}</small></button>`}).join('');
  const pv=cat==='cue'?'<div class="pvBox"><div id="pvSlot"></div><div id="pvName"></div><small class="mute">passe o mouse num taco para ver</small></div>':'';
  barMenu(`<h3>Lojinha de tacos</h3><p class="mute">Só muda o visual. Os outros jogadores veem o que você usa.</p><div class="lojaTabs">${tabs}</div>${pv}<div class="lojaList">${rows}</div><p class="mute">Suas fichas: ${Carteira.get()}</p>`,v=>{
    const [a,c,...kr]=v.split(':'),k=kr.join(':');
    if(a==='drinks'){setTimeout(drinkMenu,0);return false}
    if(a==='tab'){setTimeout(()=>lojaMenu(c),0);return false}
    if(a==='codigo'){setTimeout(codigoMenu,0);return false}
    const it=LOJA[c]&&LOJA[c].itens.find(i=>i[0]===(k||''));if(!it)return false;
    if(a==='buy'&&window.__buyArm!==c+':'+it[0]){window.__buyArm=c+':'+it[0];if(c==='cue')window.__pvK=it[0];setTimeout(()=>lojaMenu(c),0);return false} // 1º clique: mostra e pede confirmação
    if(a==='buy'){window.__buyArm=null;if(!Carteira.pay(it[2],'loja')){toast('Fichas insuficientes.');return false}myOwned.push(c+':'+it[0]);sfx('sino',4);toast('Comprou: '+it[1]+'!');if(c==='felt')lojaFelts()}
    if(c!=='felt'){myCos[c]=it[0];window.__cosS=0}cosSave();setTimeout(()=>lojaMenu(c),0);return false});
  try{lojaIcons()}catch(e){console.warn('ícones',e)}
  if(cat==='cue'){try{const P=pvInit();$('pvSlot').appendChild(P.r.domElement);P.key='';pvShow(window.__pvK||myCos.cue);
    $('bxMenu').querySelectorAll('.lojaList [data-m]').forEach(b=>{const k=b.dataset.m.split(':').slice(2).join(':');b.addEventListener('mouseenter',()=>{window.__pvK=k;pvShow(k)});b.addEventListener('focus',()=>{window.__pvK=k;pvShow(k)})})}catch(e){console.warn('prévia',e)}}
  else window.__pvK=null}
/* feltros comprados aparecem na escolha da cor da mesa */
function lojaFelts(){for(const sel of ['soloFelt','sFelt']){const el=$(sel);if(!el)continue;
  for(const [k,n] of LOJA.felt.itens){let o=el.querySelector('option[value="'+k+'"]');const have=owns('felt',k);
    if(!o){o=document.createElement('option');o.value=k;el.appendChild(o)}o.textContent=n+(have?'':' (lojinha)');o.disabled=!have}}}
lojaFelts();

/* a lojinha fica no suporte de tacos da parede do fundo: E perto dele abre direto na aba de tacos */
const RACK={x:-1.2,z:ROOM.z-0.05};
function nearRack(){return mode==='walk'&&Math.hypot(me.x-RACK.x,me.z-(RACK.z-0.45))<0.85}
{const cv=document.createElement('canvas');cv.width=512;cv.height=128;const g=cv.getContext('2d');g.fillStyle='#1a0e06';g.fillRect(0,0,512,128);g.strokeStyle='#e9b84a';g.lineWidth=8;g.strokeRect(6,6,500,116);
  g.fillStyle='#ffd27a';g.font='bold 54px Georgia';g.textAlign='center';g.textBaseline='middle';g.fillText('LOJINHA',256,52);g.font='26px Georgia';g.fillStyle='#f3e2c0';g.fillText('tacos · roupas · E para ver',256,98);
  const t=new THREE.CanvasTexture(cv);t.colorSpace=THREE.SRGBColorSpace;const sg=new THREE.Mesh(new THREE.PlaneGeometry(0.62,0.155),new THREE.MeshBasicMaterial({map:t}));sg.position.set(RACK.x,2.02,RACK.z-0.04);sg.rotation.y=Math.PI;scene.add(sg)}
try{if(typeof barE==='function'){const _be=barE;barE=function(){if(nearRack())return ()=>lojaMenu('cue');return _be()}}}catch(e){console.warn('encaixe barE loja',e)}
try{if(typeof barHint==='function'){const _bh=barHint;barHint=function(){if(nearRack())return 'E: lojinha (comprar ou trocar de taco, roupas e feltro)';return _bh()}}}catch(e){console.warn('encaixe barHint loja',e)}
