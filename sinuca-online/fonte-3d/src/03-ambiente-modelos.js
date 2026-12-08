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
// pós-processamento (Alta): oclusão de ambiente (GTAO), brilho das lâmpadas (bloom) e vinheta
async function setupFX(){if(QUAL!=='alta'||composer)return;try{
  const base='three/addons/postprocessing/';
  const [EC,RP,UB,OP,SP]=await Promise.all(['EffectComposer','RenderPass','UnrealBloomPass','OutputPass','ShaderPass'].map(n=>import(base+n+'.js')));
  const rt=new THREE.WebGLRenderTarget(window.innerWidth,window.innerHeight,{type:THREE.HalfFloatType,samples:4});
  const c=new EC.EffectComposer(renderer,rt);c.addPass(new RP.RenderPass(scene,camera));
  try{const G=await import(base+'GTAOPass.js');const ao=new G.GTAOPass(scene,camera,window.innerWidth,window.innerHeight);
    if(ao.updateGtaoMaterial)ao.updateGtaoMaterial({radius:0.3,distanceExponent:1.5,thickness:1,scale:1,samples:12});if('blendIntensity' in ao)ao.blendIntensity=0.7;c.addPass(ao)}catch(e){console.warn('GTAO indisponível',e)}
  c.addPass(new UB.UnrealBloomPass(new THREE.Vector2(window.innerWidth,window.innerHeight),0.3,0.45,0.92));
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
  if(cyl){const cb=new THREE.Box3().setFromObject(cyl),cc=cb.getCenter(new THREE.Vector3());const pivot=new THREE.Group();
    holder.worldToLocal(cc);pivot.position.copy(cc);holder.add(pivot);pivot.updateMatrixWorld(true);pivot.attach(cyl);gunCyl=pivot;
    /* eixo do tambor: o eixo comprido da malha do cilindro, levado para o espaço do revólver */
    /* o tambor gira em volta do eixo do cano, que é o lado mais comprido do revólver */
    const ax=new THREE.Vector3();{const k=sz.x>=sz.y&&sz.x>=sz.z?'x':sz.y>=sz.z?'y':'z';ax.set(k==='x'?1:0,k==='y'?1:0,k==='z'?1:0)}
    {const hq=pivot.getWorldQuaternion(new THREE.Quaternion()).invert(),hw=holder.getWorldQuaternion(new THREE.Quaternion());ax.applyQuaternion(hw).applyQuaternion(hq).normalize()}
    pivot.userData.axis=ax;pivot.userData.q0=pivot.quaternion.clone()}
  modelsOk.revolver=true;
  vm=new THREE.Group();const vh=holder.clone();vh.rotation.y=VM_ROT;vm.add(vh);vm.scale.setScalar(0.32);vm.visible=false;gunScene.add(vm);
  vmFlash=new THREE.Mesh(new THREE.SphereGeometry(0.09,8,6),new THREE.MeshBasicMaterial({color:0xffd27a,transparent:true,opacity:0.9}));vmFlash.visible=false;gunScene.add(vmFlash);
},undefined,()=>{});
let vm=null,vmFlash=null,vmKick=0,vmAim=0;const VM_ROT=Math.PI/2;
window.addEventListener('resize',()=>{gunCam.aspect=window.innerWidth/window.innerHeight;gunCam.updateProjectionMatrix()});

