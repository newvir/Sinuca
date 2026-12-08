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
  const rt=new THREE.WebGLCubeRenderTarget(256,{type:THREE.HalfFloatType});
  const cc=new THREE.CubeCamera(0.05,30,rt);cc.position.set(0,TOP+0.45,0);scene.add(cc);
  const hid=[];for(const o of [myCue,guideLine,ghost,ghostBall,placeRing,fatGuide&&fatGuide.ln])if(o&&o.visible){o.visible=false;hid.push(o)}
  const sv=shades.map(o=>o.visible);for(const o of shades)o.visible=true;
  scene.environment=null;cc.update(renderer,scene);
  const env=pmrem.fromCubemap(rt.texture);scene.remove(cc);rt.dispose();
  if(envRT)envRT.dispose();envRT=env;scene.environment=env.texture;
  hid.forEach(o=>o.visible=true);shades.forEach((o,i)=>o.visible=sv[i]);
}catch(e){console.warn('ambiente',e)}}
setTimeout(()=>{if(!scene.environment)captureEnv()},7000);
// pós-processamento (Alta): brilho leve só nas lâmpadas (bloom) e vinheta
async function setupFX(){if(QUAL!=='alta'||composer)return;try{
  const base='https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/postprocessing/'; /* não vem na pasta lib: carrega do CDN (se falhar, roda sem efeitos) */
  const [EC,RP,UB,OP,SP]=await Promise.all(['EffectComposer','RenderPass','UnrealBloomPass','OutputPass','ShaderPass'].map(n=>import(base+n+'.js')));
  const rt=new THREE.WebGLRenderTarget(window.innerWidth,window.innerHeight,{type:THREE.HalfFloatType,samples:4});
  const c=new EC.EffectComposer(renderer,rt);c.addPass(new RP.RenderPass(scene,camera));
  /* sem GTAO: desenhava retângulos onde ficam os nomes dos jogadores */
  c.addPass(new UB.UnrealBloomPass(new THREE.Vector2(window.innerWidth,window.innerHeight),0.12,0.3,0.98));
  c.addPass(new SP.ShaderPass({uniforms:{tDiffuse:{value:null},amount:{value:0.3}},
    vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
    fragmentShader:'uniform sampler2D tDiffuse;uniform float amount;varying vec2 vUv;void main(){vec4 c=texture2D(tDiffuse,vUv);c.rgb*=1.0-amount*smoothstep(0.35,0.85,distance(vUv,vec2(0.5)));gl_FragColor=c;}'}));
  c.addPass(new OP.OutputPass());c.setPixelRatio(renderer.getPixelRatio());c.setSize(window.innerWidth,window.innerHeight);composer=c;
}catch(e){console.warn('pós-processamento indisponível',e);composer=null}}
setupFX();
// resolução dinâmica: se o FPS cair, reduz a resolução interna (e volta quando der)
const dyn={pr:Q.pr,frames:0,acc:0,t0:performance.now(),good:0,lastDrop:0};
function dynRes(dtMs){if(document.hidden)return;dyn.frames++;dyn.acc+=dtMs;if(dyn.acc<2000)return;const fps=dyn.frames*1000/dyn.acc;dyn.frames=0;dyn.acc=0;
  if(performance.now()-dyn.t0<6000)return;let np=dyn.pr;
  // só muda com folga, para não ficar subindo e descendo (cada troca dá uma travadinha)
  if(fps<38){np=Math.max(Q.pr*0.6,dyn.pr-0.1);dyn.good=0;dyn.lastDrop=performance.now()}else if(fps>58){dyn.good++;if(dyn.good>=4&&performance.now()-dyn.lastDrop>30000){np=Math.min(Q.pr,dyn.pr+0.05);dyn.good=0}}else dyn.good=0;
  if(Math.abs(np-dyn.pr)>0.001){dyn.pr=np;renderer.setPixelRatio(np);if(composer)composer.setPixelRatio(np)}}

/* ================= MODELOS 3D (mesa, taco, revólver) ================= */
const LM=new THREE.LoadingManager();
LM.onProgress=(url,done,total)=>{const el=$('loadBar');if(!el)return;el.classList.remove('hidden');el.querySelector('i').style.width=Math.round(done/total*100)+'%';$('loadTxt').textContent='Carregando o bar: '+done+'/'+total};
LM.onLoad=()=>{const el=$('loadBar');if(el)el.classList.add('hidden');$('loadTxt').textContent='';setTimeout(captureEnv,200);setTimeout(warmShaders,600)};
function warmShaders(){try{const cam=camera.clone();cam.layers.enableAll();renderer.compile(scene,cam);if(gunScene)renderer.compile(gunScene,gunCam)}catch(e){}}
const gltfLoader=new GLTFLoader(LM);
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
  modelsOk.revolver=true;
  vm=new THREE.Group();const vh=holder.clone();vh.rotation.y=VM_ROT;vm.add(vh);vm.scale.setScalar(0.32);vm.visible=false;gunScene.add(vm);
  vmFlash=new THREE.Mesh(new THREE.SphereGeometry(0.09,8,6),new THREE.MeshBasicMaterial({color:0xffd27a,transparent:true,opacity:0.9}));vmFlash.visible=false;gunScene.add(vmFlash);
},undefined,()=>{});
let vm=null,vmFlash=null,vmKick=0,vmAim=0;const VM_ROT=Math.PI/2;
window.addEventListener('resize',()=>{gunCam.aspect=window.innerWidth/window.innerHeight;gunCam.updateProjectionMatrix()});

