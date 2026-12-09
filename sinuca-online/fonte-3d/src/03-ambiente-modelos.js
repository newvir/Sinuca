/* ================= OTIMIZAÇÃO, AMBIENTE E EFEITOS ================= */
let BGU=null;import('three/addons/utils/BufferGeometryUtils.js').then(m=>BGU=m).catch(()=>{});
// os GLBs vêm comprimidos (KHR_mesh_quantization: posições int16, normais int8); antes de juntar, volta para float
function toFloat(g){for(const k in g.attributes){const at=g.attributes[k];if(at.array instanceof Float32Array&&!at.isInterleavedBufferAttribute)continue;
  const n=at.count,is=at.itemSize,f=new Float32Array(n*is),get=[at.getX,at.getY,at.getZ,at.getW];
  for(let i=0;i<n;i++)for(let c=0;c<is;c++)f[i*is+c]=get[c].call(at,i);g.setAttribute(k,new THREE.BufferAttribute(f,is))}}
function mergeStatic(obj){if(!BGU||!BGU.mergeGeometries)return;try{obj.updateMatrixWorld(true);const groups=new Map();
  obj.traverse(o=>{if(!o.isMesh||o.isSkinnedMesh||o.isInstancedMesh||Array.isArray(o.material))return;const k=o.material.uuid;if(!groups.has(k))groups.set(k,[]);groups.get(k).push(o)});
  for(const ms of groups.values()){if(ms.length<2)continue;
    const geos=ms.map(m=>{let g=m.geometry.clone();if(g.index)g=g.toNonIndexed();toFloat(g);g.applyMatrix4(m.matrixWorld);return g});
    const names=Object.keys(geos[0].attributes).sort().join();if(geos.some(g=>Object.keys(g.attributes).sort().join()!==names))continue;
    const merged=BGU.mergeGeometries(geos,false);if(!merged)continue;
    const mm=new THREE.Mesh(merged,ms[0].material);mm.castShadow=ms[0].castShadow;mm.receiveShadow=ms[0].receiveShadow;scene.add(mm);
    for(const m of ms)m.parent.remove(m)}}catch(e){console.warn('merge',e)}}
// mapa de ambiente: fotografa o próprio bar (360°) a partir da mesa e usa como reflexo/luz indireta.
// As bolas passam a refletir as luminárias e o salão em vez de parecerem plástico fosco.
let envRT=null,pmrem=null;
function captureEnv(){try{
  if(!pmrem)pmrem=new THREE.PMREMGenerator(renderer);
  const rt=new THREE.WebGLCubeRenderTarget(Q.env||128,{type:THREE.HalfFloatType});
  const cc=new THREE.CubeCamera(0.05,30,rt);cc.position.set(0,TOP+0.45,0);scene.add(cc);
  const hid=[];for(const o of [myCue,guideLine,ghost,ghostBall,placeRing,fatGuide&&fatGuide.ln,mirror])if(o&&o.visible){o.visible=false;hid.push(o)}
  const sv=shades.map(o=>o.visible);for(const o of shades)o.visible=true;
  scene.environment=null;cc.update(renderer,scene);
  const env=pmrem.fromCubemap(rt.texture);scene.remove(cc);rt.dispose();
  if(envRT)envRT.dispose();envRT=env;scene.environment=env.texture;
  hid.forEach(o=>o.visible=true);shades.forEach((o,i)=>o.visible=sv[i]);
}catch(e){console.warn('ambiente',e)}}
setTimeout(()=>{if(!assetsReady)startWarm()},25000); // internet lenta: prepara com o que já chegou, mas prepara (antes pulava e tudo compilava no meio do jogo)
// pós-processamento: Média = brilho leve + cor de cinema + vinheta; Alta = isso + oclusão de ambiente (GTAO) + MSAA + granulado de filme
let aoCam=null;
/* peças extras do three.js: primeiro da pasta lib (rode baixar-three.sh uma vez), senão do CDN */
function addon(path){return import('./lib/three/jsm/'+path).catch(()=>import('https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/'+path))}
async function setupFX(){if(!Q.fx||composer)return;try{
  const names=['EffectComposer','RenderPass','UnrealBloomPass','OutputPass','ShaderPass'].concat(Q.fx>1?['GTAOPass']:[]);
  const M=await Promise.all(names.map(n=>addon('postprocessing/'+n+'.js')));const [EC,RP,UB,OP,SP]=M;
  const rt=new THREE.WebGLRenderTarget(window.innerWidth,window.innerHeight,{type:THREE.HalfFloatType,samples:Q.fx>1?4:2});
  const c=new EC.EffectComposer(renderer,rt);c.addPass(new RP.RenderPass(scene,camera));
  if(Q.fx>1){try{aoCam=camera.clone();aoCam.layers.set(0); // a oclusão não vê os nomes nem os feixes (eram eles que viravam retângulos)
      const G=M[5];const ao=new G.GTAOPass(scene,aoCam,window.innerWidth,window.innerHeight);ao.output=G.GTAOPass.OUTPUT.Default;ao.blendIntensity=0.6;
      ao.updateGtaoMaterial({radius:0.18,distanceExponent:1.4,thickness:1.2,scale:1.0,samples:12,distanceFallOff:1,screenSpaceRadius:false});ao.updatePdMaterial({lumaPhi:10,depthPhi:2,normalPhi:3,radius:6,rings:2,samples:16});c.addPass(ao)}catch(e){console.warn('GTAO',e);aoCam=null}}
  c.addPass(new UB.UnrealBloomPass(new THREE.Vector2(window.innerWidth/2,window.innerHeight/2),Q.fx>1?0.12:0.08,0.3,0.97));
  c.addPass(new OP.OutputPass());
  /* cor final (depois do tone mapping, já em 0..1): leve calor, vinheta e granulado só no Alta */
  c.addPass(new SP.ShaderPass({uniforms:{tDiffuse:{value:null},amount:{value:0.28},grain:{value:Q.fx>1?0.018:0.0},time:{value:0}},
    vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
    fragmentShader:`uniform sampler2D tDiffuse;uniform float amount,grain,time;varying vec2 vUv;
      float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233))+time)*43758.5453);}
      void main(){vec2 d=vUv-0.5;vec4 c=texture2D(tDiffuse,vUv);vec3 x=clamp(c.rgb,0.0,1.0);
        x*=vec3(1.02,1.0,0.97);x*=1.0-amount*smoothstep(0.4,0.9,length(d)*1.3);x+=(h(vUv*vec2(1920.,1080.))-0.5)*grain;gl_FragColor=vec4(clamp(x,0.0,1.0),c.a);}`}));
  window.__gradePass=c.passes[c.passes.length-1];
  c.setPixelRatio(renderer.getPixelRatio());c.setSize(window.innerWidth,window.innerHeight);composer=c;
}catch(e){console.warn('pós-processamento indisponível',e);composer=null}}
function fxTick(now){if(aoCam){aoCam.position.copy(camera.position);aoCam.quaternion.copy(camera.quaternion);aoCam.fov=camera.fov;aoCam.aspect=camera.aspect;aoCam.near=camera.near;aoCam.far=camera.far;aoCam.updateProjectionMatrix();aoCam.updateMatrixWorld()}
  if(window.__gradePass)window.__gradePass.uniforms.time.value=(now%10000)/1000}
/* feixes de luz e poeira no ar (Média e Alta) */
const beams=[];
/* feixe de luz suave: some nas bordas do cone (olhando de lado) e vai sumindo para baixo */
const beamMat=(col,op)=>new THREE.ShaderMaterial({uniforms:{col:{value:new THREE.Color(col)},op:{value:op}},transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide,
  vertexShader:'varying vec3 vN;varying vec3 vV;varying float vY;void main(){vec4 mv=modelViewMatrix*vec4(position,1.0);vN=normalize(normalMatrix*normal);vV=normalize(-mv.xyz);vY=uv.y;gl_Position=projectionMatrix*mv;}',
  fragmentShader:'uniform vec3 col;uniform float op;varying vec3 vN;varying vec3 vV;varying float vY;void main(){float f=pow(abs(dot(normalize(vN),normalize(vV))),2.0);float g=smoothstep(0.0,1.0,vY)*0.85+0.15;gl_FragColor=vec4(col*op*f*g,1.0);}'});
function lightBeam(x,yTop,z,rTop,rBot,h,col,op,parent){
  const m=new THREE.Mesh(new THREE.CylinderGeometry(rTop,rBot,h,40,1,true),beamMat(col,op*0.75));
  m.position.set(x,yTop-h/2,z);m.layers.set(1);m.renderOrder=5;(parent||scene).add(m);beams.push(m);return m}
let dust=null;
function makeDust(){const n=Q.fx>1?900:Q.fx?450:160,pos=new Float32Array(n*3),zone=[[0,0,1.5,1.0],[-8.9,0,2.0,1.6]];
  for(let i=0;i<n;i++){const z=zone[i%2];pos[i*3]=z[0]+(Math.random()-.5)*z[2]*2;pos[i*3+1]=0.9+Math.random()*1.9;pos[i*3+2]=z[1]+(Math.random()-.5)*z[3]*2}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(pos,3));
  const t=canvasTex(32,32,(c,w,h)=>{const gr=c.createRadialGradient(16,16,0,16,16,16);gr.addColorStop(0,'rgba(255,240,210,1)');gr.addColorStop(1,'rgba(255,240,210,0)');c.fillStyle=gr;c.fillRect(0,0,w,h)});
  dust=new THREE.Points(g,new THREE.PointsMaterial({size:0.012,map:t,transparent:true,opacity:0.55,depthWrite:false,blending:THREE.AdditiveBlending,sizeAttenuation:true,fog:false}));dust.layers.set(1);scene.add(dust);dust.userData.base=pos.slice()}
function dustTick(now){if(!dust)return;const p=dust.geometry.attributes.position,b=dust.userData.base,t=now/1000;for(let i=0;i<p.count;i+=1){p.array[i*3]=b[i*3]+Math.sin(t*0.13+i)*0.05;p.array[i*3+1]=b[i*3+1]+Math.sin(t*0.09+i*1.7)*0.06;p.array[i*3+2]=b[i*3+2]+Math.cos(t*0.11+i)*0.05}p.needsUpdate=true}
for(const lx of [-0.62,0.62])lightBeam(lx,TOP+1.24,0,0.1,0.62,1.2,0xffe2b8,Q.fx>1?0.09:Q.fx?0.07:0.06);
makeDust();
const fxReady=setupFX();
// resolução dinâmica: se o FPS cair, reduz a resolução interna (e volta quando der)
const dyn={pr:Q.pr,frames:0,acc:0,t0:performance.now(),good:0,lastDrop:0};
function dynRes(dtMs){if(document.hidden)return;dyn.frames++;dyn.acc+=dtMs;if(dyn.acc<2000)return;const fps=dyn.frames*1000/dyn.acc;dyn.frames=0;dyn.acc=0;
  if(performance.now()-dyn.t0<6000)return;let np=dyn.pr;
  // só muda com folga, para não ficar subindo e descendo (cada troca dá uma travadinha)
  if(fps<38){np=Math.max(Math.min(1,Q.pr)*0.85,dyn.pr-0.1);dyn.good=0;dyn.lastDrop=performance.now()}else if(fps>58){dyn.good++;if(dyn.good>=4&&performance.now()-dyn.lastDrop>30000){np=Math.min(Q.pr,dyn.pr+0.05);dyn.good=0}}else dyn.good=0;
  if(Math.abs(np-dyn.pr)>0.001){dyn.pr=np;renderer.setPixelRatio(np);if(composer)composer.setPixelRatio(np)}}

/* ================= MODELOS 3D (mesa, taco, revólver) ================= */
const LM=new THREE.LoadingManager();
LM.onProgress=(url,done,total)=>{const el=$('loadBar');if(!el)return;el.classList.remove('hidden');el.querySelector('i').style.width=Math.round(done/total*100)+'%';$('loadTxt').textContent='Carregando o bar: '+done+'/'+total};
/* primeira carga sem travar o menu: enquanto carrega, o fundo 3D não é desenhado; no fim os shaders são compilados
   em segundo plano (compileAsync), as texturas sobem para a placa aos poucos e só então o bar aparece atrás do menu */
let assetsReady=false,warming=false;
function startWarm(){if(warming||assetsReady)return;warming=true;$('loadTxt').textContent='Preparando o bar...';warmUp().finally(()=>{assetsReady=true;warming=false;const el=$('loadBar');if(el)el.classList.add('hidden');$('loadTxt').textContent=''})}
LM.onLoad=startWarm;
const idle=ms=>new Promise(r=>(window.requestIdleCallback?requestIdleCallback(()=>r(),{timeout:ms}):setTimeout(r,ms)));
/* Baixa: no máximo 3 luzes pontuais e 2 spots acesas, as que estão mais perto da câmera (o número fica fixo, então não recompila).
   As luminárias continuam brilhando pelo material; só a luz de verdade apaga. */
const LB={pts:[],spots:[],on:QUAL==='baixa'};
function lightBudget(){if(!LB.on)return;const now=performance.now();if(!LB.t||now-LB.t>3000){LB.t=now;LB.pts=[];LB.spots=[];scene.traverse(o=>{if(o.isPointLight&&(o.intensity>0||o.userData.lb))LB.pts.push(o);else if(o.isSpotLight&&!o.castShadow)LB.spots.push(o)})} // os spots da mesa (com sombra) ficam sempre acesos: senão metade do feltro escurecia
  const c=camera.getWorldDirection(new THREE.Vector3()).multiplyScalar(2.5).add(camera.position),v=new THREE.Vector3(), // ponto 2,5 m à frente: luz do que você está vendo
    pick=(L,n)=>{const sc=L.map(l=>{l.getWorldPosition(v);const d=v.distanceToSquared(c),room=(v.x<-5.6)===(camera.position.x<-5.6)?1:0.01;return [l,room*l.intensity/(1+d)]}).sort((a,b)=>b[1]-a[1]);sc.forEach(([l],i)=>l.visible=i<n)};
  pick(LB.pts,3);pick(LB.spots,1)}
if(LB.on)setInterval(()=>{try{lightBudget()}catch(e){}},250);
const wStep=(i,t)=>{const el=$('loadTxt');if(el)el.textContent='Preparando gráficos '+i+'/6: '+t+'...';const b=$('loadBar');if(b){b.classList.remove('hidden');b.querySelector('i').style.width=Math.round(i/6*100)+'%'}};
async function warmUp(){lightBudget();wStep(1,'texturas');
  try{const tex=new Set();scene.traverse(o=>{const m=o.material;if(!m)return;for(const mm of Array.isArray(m)?m:[m])for(const k of ['map','normalMap','roughnessMap','emissiveMap','alphaMap'])if(mm[k])tex.add(mm[k])});
    for(const t of tex){try{renderer.initTexture(t)}catch(e){}await new Promise(r=>requestAnimationFrame(()=>setTimeout(r,0)))}}catch(e){} // uma textura por quadro
  wStep(2,'materiais');await idle(60);await warmShaders();await idle(120);wStep(4,'reflexos');await idle(60);captureEnv();await idle(150);
  wStep(5,'espelho');await idle(60);
  if(cfg.mirror){setMirror(true);await idle(60);try{if(mirror&&renderer.compileAsync)await renderer.compileAsync(mirror,camera)}catch(e){}}await idle(120);
  /* efeitos (AO, bloom) e sombras compilam aqui, com a tela de carregar, e não no primeiro quadro do jogo */
  wStep(6,'efeitos e sombras');await idle(60);
  try{if(Q.fx){await Promise.race([fxReady,new Promise(r=>setTimeout(r,8000))]);await idle(60);
    if(composer){renderer.shadowMap.needsUpdate=true;composer.render(0.016);await idle(150);composer.render(0.016)}}
    else{renderer.shadowMap.needsUpdate=true;renderer.render(scene,camera)}}catch(e){console.warn('pré-aquecer efeitos',e)}await idle(80)}
async function warmShaders(){const hid=[];let dummy=null;try{const cam=camera.clone();cam.layers.enableAll();
  /* o compile só olha o que está visível: liga tudo (bolas, taco, arma...) e põe um boneco de mentira, assim nada compila na hora do jogo */
  scene.traverse(o=>{if(!o.visible&&!o.isLight){hid.push(o);o.visible=true}});
  try{const tpl=await Promise.race([loadSkin('cj'),new Promise(r=>setTimeout(r,6000))]);if(tpl&&SKINS.cj&&SKINS.cj.rigged){dummy=buildSkinned(tpl,'#888888',SKINS.cj.norm);dummy.visible=true;dummy.position.set(0,-40,0);scene.add(dummy)}}catch(e){}
  if(renderer.compileAsync){await renderer.compileAsync(scene,cam);await idle(60);if(gunScene)await renderer.compileAsync(gunScene,gunCam)}
  else{renderer.compile(scene,cam);if(gunScene)renderer.compile(gunScene,gunCam)}
  /* o espelho (e o reflexo do ambiente) desenham a cena numa textura, sem tone mapping: são outras versões de cada shader.
     Compila essas também agora, senão cada objeto que aparece no espelho pela primeira vez dá uma travada */
  try{const crt=new THREE.WebGLCubeRenderTarget(16),cc=new THREE.CubeCamera(0.05,40,crt);cc.layers.enableAll();scene.add(cc); // olha pros 6 lados: todo objeto entra
    for(const p of [[0,1.4,0],[3.5,1.4,-2.5],[-3.5,1.4,2.5],[-8.9,1.4,0]]){if(cc.coordinateSystem!==renderer.coordinateSystem){cc.coordinateSystem=renderer.coordinateSystem;cc.updateCoordinateSystem()}cc.position.set(p[0],p[1],p[2]);cc.updateMatrixWorld(true);const prt=renderer.getRenderTarget(),xr=renderer.xr.enabled;renderer.xr.enabled=false; // uma face do cubo por vez
      for(let f=0;f<6;f++){renderer.setRenderTarget(crt,f);renderer.render(scene,cc.children[f]);renderer.setRenderTarget(prt);await idle(30)}renderer.xr.enabled=xr}
    scene.remove(cc);crt.dispose()}catch(e){console.warn('pré-compilar reflexo',e)}
  wStep(3,'sombras');await idle(80);renderer.shadowMap.needsUpdate=true;renderer.render(scene,camera); // sombras (inclusive de boneco com esqueleto) também
  /* camisas: a cor de cada jogador é pintada na textura do CJ; faz agora, uma por vez, e não na hora de entrar no bar */
  try{const tpl=await loadSkin('cj');let map=null;tpl&&tpl.traverse(o=>{if(!map&&o.isMesh&&o.material&&o.material.map&&/body.?upper|shirt|camisa/i.test((o.name||'')+' '+(o.material.name||'')))map=o.material.map});
    if(map)for(const c of [...PCOL,...Object.values(SHIRT_HEX||{})]){const t=shirtTex(map,c);if(t&&renderer.initTexture)renderer.initTexture(t);await idle(25)}}catch(e){}
}catch(e){console.warn('pré-compilar',e)}finally{for(const o of hid)o.visible=false;if(dummy)scene.remove(dummy)}}
const gltfLoader=new GLTFLoader(LM);
/* Carregar sem travar o menu: os arquivos baixam todos juntos, mas a "montagem" de cada modelo (a parte pesada, que roda
   na mesma linha que a tela) é feita um por vez, com um quadro livre entre um e outro. */
{const nextFrame=()=>new Promise(r=>requestAnimationFrame(()=>setTimeout(r,0)));const fl=new THREE.FileLoader();fl.setResponseType('arraybuffer');
  const q=[];let busy=false;
  async function pump(){if(busy)return;busy=true;while(q.length){const j=q.shift();await nextFrame();
      await new Promise(done=>{try{gltfLoader.parse(j.buf,THREE.LoaderUtils.extractUrlBase(j.url),g=>{try{j.onLoad&&j.onLoad(g)}catch(e){console.error(e)}done()},e=>{j.onError?j.onError(e):console.warn(j.url,e);done()})}catch(e){j.onError&&j.onError(e);done()}});
      LM.itemEnd('fila:'+j.url)}busy=false}
  gltfLoader.load=function(url,onLoad,onProgress,onError){LM.itemStart('fila:'+url);
    fl.load(url,buf=>{q.push({url,buf,onLoad,onError});pump()},onProgress,e=>{try{onError?onError(e):console.warn(url,e)}finally{LM.itemError('fila:'+url);LM.itemEnd('fila:'+url)}})}}
const procTable=[...tableGroup.children];
gltfLoader.load('modelos/mesa.glb',g=>{
  const m=g.scene;m.traverse(o=>{if(!o.isMesh)return;o.castShadow=Q.shadow>0;o.receiveShadow=Q.shadow>0;
    const nm=(o.material&&o.material.name)||'';
    if(nm==='Material.004')o.material=feltMat;});
  const wrap=new THREE.Group();wrap.add(m);wrap.rotation.y=-Math.PI/2;wrap.scale.setScalar(0.81);wrap.position.set(-0.00486,TOP-0.978*0.81,0);
  for(const c of procTable)c.visible=false;
  tableGroup.add(wrap);modelsOk.mesa=true;
  /* tira os pedacinhos de madeira vermelha do modelo que ficam na base das tabelas, rente ao pano (apareciam como uma barrinha vermelha perto das bolas) */
  try{wrap.updateMatrixWorld(true);const v=new THREE.Vector3();let cut=0;
    m.traverse(o=>{if(!o.isMesh||o.material===feltMat||!o.geometry.attributes.position||!/003/.test(o.material.name||o.name))return;const g=o.geometry,pos=g.attributes.position;
      const idx=g.index?g.index.array:null,n=idx?idx.length:pos.count;if(!idx)return;
      const W=[];for(let i=0;i<pos.count;i++){v.fromBufferAttribute(pos,i).applyMatrix4(o.matrixWorld);W.push([v.x,v.y,v.z])}
      const a=idx.slice();for(let t=0;t<n;t+=3){const P=W[a[t]],Q2=W[a[t+1]],R2=W[a[t+2]],cx=(P[0]+Q2[0]+R2[0])/3,cy=(P[1]+Q2[1]+R2[1])/3,cz=(P[2]+Q2[2]+R2[2])/3;if(cy<TOP+0.03&&cy>TOP-0.05&&Math.abs(cx)<TW/2+0.03&&Math.abs(cz)<TD/2+0.03){a[t+1]=a[t];a[t+2]=a[t];cut++}}
      if(cut){g.setIndex(new THREE.BufferAttribute(a,1))}});
    if(cut)console.log('mesa: '+cut+' triângulos escondidos sob as tabelas')}catch(e){}
},undefined,e=>console.warn('mesa.glb não carregou, usando mesa simples',e));
gltfLoader.load('modelos/taco.glb',g=>{cueTpl=g.scene;modelsOk.taco=true;
  // substitui os tacos já criados
  for(const id in avatars){const av=avatars[id];const v=av.cue.visible;scene.remove(av.cue);av.cue=makeCueMesh(0);av.cue.visible=v;scene.add(av.cue)}
  const v=myCue.visible;scene.remove(myCue);myCue=makeCueMesh(0);myCue.visible=v;scene.add(myCue);
  try{for(const id in avatars){avatars[id].cueKey='';cueRefresh(id)}cueRefresh(myId)}catch(e){} // devolve o visual da lojinha
},undefined,()=>{});
const modelsOk={};
// revólver aparece numa camada própria durante a roleta
const gunScene=new THREE.Scene();const gunCam=new THREE.PerspectiveCamera(35,window.innerWidth/window.innerHeight,0.01,50);gunCam.position.set(0,0,3.2);
gunScene.add(new THREE.AmbientLight(0xffffff,0.8));{const dl=new THREE.DirectionalLight(0xffe2c0,2.2);dl.position.set(1,2,3);gunScene.add(dl)}
const gunFlash=new THREE.PointLight(0xffaa55,0,6,1.5);gunFlash.position.set(-1.2,0.2,0.5);gunScene.add(gunFlash);
let gun=null,gunCyl=null;
gltfLoader.load('modelos/revolver.glb',g=>{
  const root=g.scene;root.updateMatrixWorld(true);const bx=new THREE.Box3().setFromObject(root),sz=bx.getSize(new THREE.Vector3()),c=bx.getCenter(new THREE.Vector3());
  const s=1.5/Math.max(sz.x,sz.y,sz.z);root.position.sub(c);const holder=new THREE.Group();holder.add(root);holder.scale.setScalar(s);
  gun=new THREE.Group();gun.add(holder);gun.position.y=0.3;gunScene.add(gun);gun.visible=false;
  holder.updateMatrixWorld(true);
  const cyl=root.getObjectByName('LP_Cylinde');
  if(cyl){
    /* o tambor gira em volta do eixo do cano (lado mais comprido do revólver). O centro do giro é achado pelo
       contorno redondo do tambor (menor círculo que cobre a malha vista de frente), não pela caixa da malha,
       que fica torta por causa das peças presas nele */
    const ax=new THREE.Vector3();{const k=sz.x>=sz.y&&sz.x>=sz.z?'x':sz.y>=sz.z?'y':'z';ax.set(k==='x'?1:0,k==='y'?1:0,k==='z'?1:0)}
    const P=[],v=new THREE.Vector3(),inv=new THREE.Matrix4().copy(holder.matrixWorld).invert();
    cyl.traverse(o=>{if(!o.isMesh)return;const pa=o.geometry.attributes.position,st=Math.max(1,Math.floor(pa.count/1500));for(let i=0;i<pa.count;i+=st){v.fromBufferAttribute(pa,i).applyMatrix4(o.matrixWorld).applyMatrix4(inv);P.push(v.clone())}});
    const u=new THREE.Vector3(ax.y,ax.z,ax.x),w=new THREE.Vector3().crossVectors(ax,u);
    const pts=P.map(q=>[q.dot(u),q.dot(w),q.dot(ax)]);let lo=Infinity,hi=-Infinity;for(const q of pts){lo=Math.min(lo,q[2]);hi=Math.max(hi,q[2])}
    let cu=pts.reduce((a,q)=>a+q[0],0)/pts.length,cw=pts.reduce((a,q)=>a+q[1],0)/pts.length,step=0;
    for(const q of pts)step=Math.max(step,Math.abs(q[0]-cu),Math.abs(q[1]-cw));step/=2;
    const rmax=(a,b)=>{let m=0;for(const q of pts){const d=(q[0]-a)**2+(q[1]-b)**2;if(d>m)m=d}return m};
    let best=rmax(cu,cw);for(let it=0;it<40;it++){let moved=false;for(const [da,db] of [[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]]){const r=rmax(cu+da*step,cw+db*step);if(r<best){best=r;cu+=da*step;cw+=db*step;moved=true}}if(!moved)step/=2}
    const cc=u.clone().multiplyScalar(cu).add(w.clone().multiplyScalar(cw)).add(ax.clone().multiplyScalar((lo+hi)/2));
    const pivot=new THREE.Group();pivot.position.copy(cc);holder.add(pivot);pivot.updateMatrixWorld(true);pivot.attach(cyl);gunCyl=pivot;
    pivot.userData.axis=ax;pivot.userData.q0=pivot.quaternion.clone()}
  modelsOk.revolver=true;revHolder=holder;
  vm=new THREE.Group();const vh=holder.clone();vh.rotation.y=-VM_ROT; // cano para longe de quem segura (estava virado para a câmera)
  vm.add(vh);vm.scale.setScalar(0.32);vm.visible=false;gunScene.add(vm);
  vmFlash=new THREE.Mesh(new THREE.SphereGeometry(0.09,8,6),new THREE.MeshBasicMaterial({color:0xffd27a,transparent:true,opacity:0.9}));vmFlash.visible=false;gunScene.add(vmFlash);
},undefined,()=>{});
let vm=null,vmFlash=null,vmKick=0,vmAim=0;const VM_ROT=Math.PI/2;
let revHolder=null;
/* troca as caixas do revólver na mão dos bonecos pelo modelo de verdade: cano em +z (o lookAt aponta +z), cabo na mão */
function gunSwap(g){if(!revHolder||!g||g.userData.rev)return;g.userData.rev=true;
  for(const o of g.children.slice()){g.remove(o);if(o.geometry&&o.geometry.dispose)o.geometry.dispose()}
  const h=revHolder.clone(true);h.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=false;o.layers.mask=g.layers.mask}});
  const w=new THREE.Group();w.add(h);h.rotation.y=-VM_ROT;w.scale.setScalar(0.27/1.5);w.position.set(0,-0.025,0.035);g.add(w)}
window.addEventListener('resize',()=>{gunCam.aspect=window.innerWidth/window.innerHeight;gunCam.updateProjectionMatrix()});

