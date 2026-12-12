/* ================= ESTAMPAS (skins) do CJ e do revólver =================
   Cada estampa é uma imagem quadrada (de preferência sem emenda, que repete) em modelos/skins/, listada em
   modelos/skins/skins.json:  {"id":"camuflado","nome":"Camuflado","parte":"camisa","img":"camuflado.jpg","preco":600}
   parte: camisa | calca | tenis | arma.  A imagem é aplicada só na peça certa da textura original e escurecida
   pela luz e sombra que já estavam lá (dobras da camisa, costuras da calça, detalhes do revólver). */
LOJA.pants={nome:'Calça',itens:[['','Jeans de sempre',0]]};
LOJA.shoes={nome:'Tênis',itens:[['','Tênis de sempre',0]]};
LOJA.gun={nome:'Revólver',itens:[['','Revólver de sempre',0]]};
const EST={};               // id -> {nome,parte,img,preco}
const EST_CAT={camisa:['shirt','s:'],calca:['pants','p:'],tenis:['shoes','t:'],arma:['gun','g:']};
/* só entra na loja a estampa cuja imagem existe de verdade na pasta (aceita .jpg, .jpeg, .png ou .webp com o mesmo nome) */
function estAcha(base){const nome=base.replace(/\.(png|jpe?g|webp)$/i,''),exts=[base.match(/\.(png|jpe?g|webp)$/i)?base.slice(nome.length):'.jpg','.jpg','.png','.jpeg','.webp'];
  const tenta=i=>i>=exts.length?Promise.resolve(null):fetch('modelos/skins/'+nome+exts[i],{method:'HEAD',cache:'no-cache'}).then(r=>r.ok?'modelos/skins/'+nome+exts[i]:tenta(i+1)).catch(()=>tenta(i+1));
  return tenta(0)}
fetch('modelos/skins/skins.json',{cache:'no-cache'}).then(r=>r.ok?r.json():[]).then(list=>Promise.all((Array.isArray(list)?list:[]).map(e=>{
  const c=EST_CAT[e&&e.parte];if(!c||!e.id||!e.img)return null;
  return estAcha(e.img).then(url=>{if(!url)return;const key=c[1]+e.id;EST[key]={nome:e.nome||e.id,parte:e.parte,img:url,preco:Math.max(0,e.preco|0)};
    if(!LOJA[c[0]].itens.some(i=>i[0]===key))LOJA[c[0]].itens.push([key,(e.parte==='camisa'?'Estampa: ':'')+(e.nome||e.id),EST[key].preco])})})))
.then(()=>{for(const c of ['shirt','pants','shoes','gun'])LOJA[c].itens.sort((x,y)=>(x[0].includes(':')?1:0)-(y[0].includes(':')?1:0)||(x[0].includes(':')?x[2]-y[2]:0));for(const id in avatars){const av=avatars[id];if(av){av.outfitK='?';av.cosSeen=''}}})   // quem já estava de estampa reaplica
.catch(()=>{});

const estImg={};
function estLoad(key){if(estImg[key])return estImg[key];const e=EST[key];if(!e)return Promise.resolve(null);
  return estImg[key]=new Promise(ok=>{const im=new Image();im.onload=()=>ok(im);im.onerror=()=>{console.warn('estampa não abriu',e.img);ok(null)};im.src=e.img})}

/* mistura a estampa com a textura original: só nos pixels da peça (máscara), mantendo a luz e sombra originais */
const estCache={};
function estTex(base,key,parte){const img=base&&base.image;if(!img||!img.width)return Promise.resolve(null);
  const ck=(base.uuid||'')+'|'+key;if(estCache[ck])return estCache[ck];
  return estCache[ck]=estLoad(key).then(pat=>{if(!pat)return null;
    const W=img.width,H=img.height,cv=document.createElement('canvas');cv.width=W;cv.height=H;const x=cv.getContext('2d');x.drawImage(img,0,0);
    const d=x.getImageData(0,0,W,H),a=d.data;
    const pc=document.createElement('canvas');pc.width=W;pc.height=H;const px=pc.getContext('2d');
    if(parte==='arma'){const t=Math.max(1,Math.round(W/256));for(let i=0;i<t;i++)for(let j=0;j<t;j++)px.drawImage(pat,i*W/t,j*H/t,W/t,H/t)} // revólver: peças pequenas, estampa repetida
    else px.drawImage(pat,0,0,W,H);
    const p=px.getImageData(0,0,W,H).data;
    const inMask=i=>{const r=a[i],g=a[i+1],b=a[i+2],mx=Math.max(r,g,b),mn=Math.min(r,g,b);
      if(parte==='camisa')return mx>120&&mx-mn<28;                 // camiseta branca (a pele fica igual)
      if(parte==='arma')return mx>10&&!(r-b>45&&r>=g);              // metal (o cabo de madeira amarelado fica igual)
      return true};
    let sum=0,n=0;for(let i=0;i<a.length;i+=4)if(inMask(i)){sum+=Math.max(a[i],a[i+1],a[i+2]);n++}
    const ref=n?sum/n:128;
    for(let i=0;i<a.length;i+=4){if(!inMask(i))continue;const k=Math.min(1.25,Math.max(0.3,Math.max(a[i],a[i+1],a[i+2])/ref));
      a[i]=Math.min(255,p[i]*k);a[i+1]=Math.min(255,p[i+1]*k);a[i+2]=Math.min(255,p[i+2]*k)}
    x.putImageData(d,0,0);const t=new THREE.CanvasTexture(cv);t.colorSpace=base.colorSpace;t.flipY=base.flipY;t.wrapS=base.wrapS;t.wrapT=base.wrapT;t.anisotropy=base.anisotropy;
    return t})}

/* roupa do CJ: camisa (body_upper), calça (legs) e tênis (shoes) */
function outfitApply(m,cos){if(!m||!cos)return;
  const want={camisa:(cos.shirt||'').startsWith('s:')?cos.shirt:'',calca:cos.pants||'',tenis:cos.shoes||''};
  m.traverse(o=>{if(!o.isMesh||!o.material||Array.isArray(o.material))return;const nm=((o.name||'')+' '+(o.material.name||'')).toLowerCase();
    const parte=/body.?upper|shirt|camisa/.test(nm)?'camisa':/legs|calca|pants/.test(nm)?'calca':/shoe|tenis/.test(nm)?'tenis':'';const key=parte&&want[parte];
    if(!key||!EST[key]||!o.material.map)return;
    const base=(o.material.map.userData&&o.material.map.userData.orig)||o.material.userData.map0||o.material.map;
    if(!o.userData.ownMat){o.material=o.material.clone();o.userData.ownMat=true}o.material.userData.map0=base;
    estTex(base,key,parte).then(t=>{if(t&&o.parent){o.material.map=t;o.material.needsUpdate=true}})})}

/* revólver: o da mão de cada boneco e, para você, o da primeira pessoa */
function gunSkinRoot(root,key){if(!root)return;if((root.userData.gunSkin||'')===key)return;root.userData.gunSkin=key;
  root.traverse(o=>{if(!o.isMesh||!o.material||Array.isArray(o.material))return;
    if(!o.userData.ownMat){o.material=o.material.clone();o.userData.ownMat=true}
    const base=o.material.userData.map0||o.material.map;if(!base)return;o.material.userData.map0=base;
    if(!key||!EST[key]){o.material.map=base;o.material.needsUpdate=true;return}
    estTex(base,key,'arma').then(t=>{if(t&&root.userData.gunSkin===key){o.material.map=t;o.material.needsUpdate=true}})})}
function gunSkinAv(av,key){if(!av||!av.model)return;av.model.traverse(o=>{if(o.userData&&o.userData.rev)gunSkinRoot(o,key)});
  if(av.id===myId||(avatars[myId]===av)){gunSkinRoot(gun,key);gunSkinRoot(vm,key)}}

/* ================= CÓDIGO SECRETO (aba "Código" da lojinha) =================
   O código não fica escrito no jogo: só o "resumo" dele (hash). */
function codHash(s){s=String(s||'').trim().toUpperCase().replace(/\s+/g,'');let h=0x811c9dc5;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,0x01000193)>>>0}return h.toString(36)}
const CODIGOS={'10y6t23':'tudo'};
function codigoMenu(){
  barMenu(`<h3>Código</h3><p>Digite o código:</p><input id="codIn" autocomplete="off" spellcheck="false" style="width:90%;text-transform:uppercase">
    <p><button data-m="usar">Usar código</button></p><p><button data-m="voltar">Voltar para a lojinha</button></p>`,v=>{
    if(v==='voltar'){setTimeout(()=>lojaMenu(),0);return false}
    if(v!=='usar')return false;const c=CODIGOS[codHash($('codIn').value)];
    if(!c){toast('Código errado.');sfx('click',2);return false}
    if(c==='tudo'){let novos=0;for(const cat in LOJA)for(const [k] of LOJA[cat].itens){if(k&&!myOwned.includes(cat+':'+k)){myOwned.push(cat+':'+k);novos++}}
      cosSave();lojaFelts();const ant=Carteira.get();if(ant<1000000)Carteira.add(1000000-ant,'código');
      sfx('sino',4);toast(`Código aceito! ${novos} itens liberados e fichas no máximo (1.000.000).`)}
    setTimeout(()=>lojaMenu(),0);return false});
  setTimeout(()=>{const el=$('codIn');if(el){el.focus();el.addEventListener('keydown',e=>{e.stopPropagation();if(e.key==='Enter'){const b=$('bxMenu').querySelector('[data-m="usar"]');b&&b.click()}})}},50)}

/* ================= ÍCONES DA LOJINHA =================
   1) Se existir modelos/loja/<aba>_<item>.png (ou .jpg/.webp), usa a imagem (ex.: cap_vermelho.png, shirt_padrao.png).
   2) Estampas usam a própria imagem da estampa.  3) Tacos: desenha o taco 3D na hora (cabo na diagonal).
   4) O resto: amostra da cor.  Abas: modelos/loja/aba_<aba>.png */
const icoUrl={};
function icoNome(cat,k){return cat+'_'+(k?k.replace(/^[a-z]:/,m=>m[0]+'_').replace(/[^a-z0-9_]/gi,'_'):'padrao')}
function icoFile(base){if(base in icoUrl)return Promise.resolve(icoUrl[base]);
  const exts=['.png','.jpg','.webp','.jpeg'];return new Promise(ok=>{const t=i=>{if(i>=exts.length){icoUrl[base]=null;ok(null);return}
    const im=new Image();im.onload=()=>{icoUrl[base]='modelos/loja/'+base+exts[i];ok(icoUrl[base])};im.onerror=()=>t(i+1);im.src='modelos/loja/'+base+exts[i]};t(0)})}
const icoCue={};let icoR=null;
function icoCueDraw(k){if(icoCue[k])return Promise.resolve(icoCue[k]);
  return new Promise(ok=>{const go=()=>{try{const P=pvInit();if(!icoR){icoR=new THREE.WebGLRenderer({antialias:true,alpha:true,preserveDrawingBuffer:true});icoR.setSize(128,128,false);icoR.outputColorSpace=THREE.SRGBColorSpace;icoR.toneMapping=THREE.ACESFilmicToneMapping;icoR.toneMappingExposure=1.15}
      const obj=cueBuild({cue:k},0,()=>{}),inner=new THREE.Group(),g=new THREE.Group();inner.rotation.y=Math.PI/2;inner.add(obj);g.add(inner);P.sc.add(g);g.updateMatrixWorld(true);
      // acha o lado do cabo (ponta mais grossa) olhando os vértices ao longo do comprimento (eixo x depois do giro)
      const inv=new THREE.Matrix4().copy(g.matrixWorld).invert(),v=new THREE.Vector3(),pts=[];let x0=Infinity,x1=-Infinity;
      obj.traverse(o=>{if(!o.isMesh)return;const pa=o.geometry.attributes.position,st=Math.max(1,Math.floor(pa.count/800));for(let q=0;q<pa.count;q+=st){v.fromBufferAttribute(pa,q).applyMatrix4(o.matrixWorld).applyMatrix4(inv);pts.push([v.x,Math.hypot(v.y,v.z)]);x0=Math.min(x0,v.x);x1=Math.max(x1,v.x)}});
      const L=Math.max(x1-x0,0.01);let r0=0,r1=0;for(const [x,r] of pts){if(x<x0+L*0.08)r0=Math.max(r0,r);if(x>x1-L*0.08)r1=Math.max(r1,r)}
      const bx=r0>=r1?x0+L*0.27:x1-L*0.27,pt=new THREE.Vector3(bx,0,0);
      g.rotation.z=Math.PI/4;g.updateMatrixWorld(true);pt.applyMatrix4(g.matrixWorld);
      const hw=L*0.2,cam=new THREE.OrthographicCamera(-hw,hw,hw,-hw,0.1,10);cam.position.set(pt.x,pt.y,3);cam.lookAt(pt.x,pt.y,0);
      const vis=P.turn.visible;P.turn.visible=false;icoR.render(P.sc,cam);P.turn.visible=vis;P.sc.remove(g);
      icoCue[k]=icoR.domElement.toDataURL();ok(icoCue[k])}catch(e){console.warn('ícone do taco',e);ok(null)}};
    const nm=k.startsWith('m:')?k.slice(2):'';if(nm)loadCueTpl(nm,()=>go());else go()})}
function icoSwatch(cat,k){const hx=cat==='shirt'?(SHIRT_HEX[k]||'#'+new THREE.Color(PCOL[(S&&S.players[myId]?S.players[myId].color:0)%PCOL.length]).getHexString()):
    cat==='cap'?(CAP_HEX[k]!=null?'#'+CAP_HEX[k].toString(16).padStart(6,'0'):''):cat==='chalk'?(CHALK_HEX[k]!=null?'#'+CHALK_HEX[k].toString(16).padStart(6,'0'):''):
    cat==='felt'?(FELTS[k]!=null?'#'+FELTS[k].toString(16).padStart(6,'0'):''):cat==='chain'?({prata:'#c9ced6',ouro:'#e3b23c'}[k]||''):cat==='pants'?'#2f4f7a':cat==='shoes'?'#e8e8e8':cat==='gun'?'#6a6f78':'';
  return hx?`<i class="sw" style="background:${hx}"></i>`:'<i class="sw nada">—</i>'}
function lojaIcons(){const box=$('bxMenu');
  box.querySelectorAll('.tic[data-tab]').forEach(el=>{icoFile('aba_'+el.dataset.tab).then(u=>{if(u)el.innerHTML=`<img src="${u}" alt="">`})});
  box.querySelectorAll('.lic[data-ic]').forEach(el=>{const [cat,...kr]=el.dataset.ic.split('|'),k=kr.join('|');el.innerHTML=icoSwatch(cat,k);
    icoFile(icoNome(cat,k)).then(u=>{if(u){el.innerHTML=`<img src="${u}" alt="">`;return}
      if(EST[k]){el.innerHTML=`<img class="est" src="${EST[k].img}" alt="">`;return}
      if(cat==='cue')icoCueDraw(k||'classico').then(d=>{if(d&&el.isConnected)el.innerHTML=`<img src="${d}" alt="">`})})})}
