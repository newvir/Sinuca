/* Sinuca da Roleta 3D — mundo 3D, controles, rede. por Derivan */
import * as THREE from 'three';
import {FBXLoader} from 'three/addons/loaders/FBXLoader.js';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';
import {Reflector} from 'three/addons/objects/Reflector.js';

const C=window.CORE;
const $=id=>document.getElementById(id);
const S2M=2.54/C.W, TOP=0.80, BR=C.R*S2M, BALLY=TOP+BR;
const TW=C.W*S2M, TD=C.H*S2M, CUSH=0.04, RAILW=0.13;
const OUT_L=TW/2+CUSH+RAILW, OUT_W=TD/2+CUSH+RAILW;
const ROOM={x:5.6,z:4.6,h:3.2}, EYE=1.62;
const PCOL=['#d62828','#1d5ad6','#18934a','#f5c518','#8e44ad','#f57c12'];
const BALLCOL=['#f3efe6','#f5c518','#1d5ad6','#e0262b','#6b2fa3','#f57c12','#18934a','#8a1e1e','#111111'];
const FELTS={cinza:0x6f6369,azul:0x1f5a94,verde:0x1a6a3a,vinho:0x6a1a24};
const NETKIND=new URLSearchParams(location.search).get('net')==='bc'?'bc':'peer';
const PREFIX='sinuca3d-dv-';
const t2w=(x,y)=>({x:(x-C.W/2)*S2M,z:(y-C.H/2)*S2M});
const w2t=(x,z)=>({x:x/S2M+C.W/2,y:z/S2M+C.H/2});
const clamp=(v,a,b)=>v<a?a:v>b?b:v;
const rid=()=>Math.random().toString(36).slice(2,8);
let cueTpl=null; // modelo do taco (carregado depois)

/* ================= RENDER BASE ================= */
const canvas=$('c3d');
const QUAL=localStorage.getItem('s3d_qual')||'media';
const DPR=window.devicePixelRatio||1;
/* Baixa: leve. Média: sombras melhores, brilho e cor de cinema. Alta: tudo no máximo (sombra 4096, resolução acima da tela,
   oclusão de ambiente, feixes de luz com poeira, mais luzes com sombra, reflexo do ambiente em 512) */
const Q={baixa:{pr:Math.min(DPR,1),aa:false,shadow:512,seg:[20,14],points:2,env:128,fx:0},
  media:{pr:Math.min(DPR,1.25),aa:true,shadow:2048,seg:[32,20],points:3,env:256,fx:1},
  alta:{pr:Math.min(DPR,1.5),aa:true,shadow:2048,seg:[48,32],points:4,env:512,fx:2}}[QUAL]||{pr:1,aa:false,shadow:1024,seg:[24,16],points:2,env:256,fx:1};
const renderer=new THREE.WebGLRenderer({canvas,antialias:Q.aa,powerPreference:'high-performance'});
renderer.setPixelRatio(Q.pr);
renderer.setSize(window.innerWidth,window.innerHeight);
renderer.shadowMap.enabled=Q.shadow>0;renderer.shadowMap.type=Q.fx?THREE.PCFSoftShadowMap:THREE.PCFShadowMap;
renderer.debug.checkShaderErrors=false;renderer.shadowMap.autoUpdate=false; /* sombra refeita só quando precisa (ver frame) */ /* conferir erro de shader trava a primeira carga */
renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;
const cfg={mirror:localStorage.getItem('s3d_mirror')!=null?localStorage.getItem('s3d_mirror')==='1':QUAL!=='baixa',bright:+(localStorage.getItem('s3d_bright')||1),sens:+(localStorage.getItem('s3d_sens')||1),vol:+(localStorage.getItem('s3d_vol')||0.8),guide:localStorage.getItem('s3d_guide')!=='0'};
renderer.toneMappingExposure=cfg.bright;
cfg.fx=localStorage.getItem('s3d_fx')!=='0';
const MAXANI=Math.max(1,+renderer.capabilities.getMaxAnisotropy()||1),ANI=QUAL==='alta'?Math.min(16,MAXANI):QUAL==='baixa'?Math.min(2,MAXANI):Math.min(8,MAXANI);
const scene=new THREE.Scene();scene.background=new THREE.Color(0x0b0705);scene.fog=new THREE.Fog(0x0b0705,8,19);
const camera=new THREE.PerspectiveCamera(70,window.innerWidth/window.innerHeight,0.02,60);
camera.position.set(0,EYE,3);camera.layers.enable(1); // camada 1: nomes, feixes de luz e poeira (fora da oclusão de ambiente)
window.addEventListener('resize',()=>{renderer.setSize(window.innerWidth,window.innerHeight);camera.aspect=window.innerWidth/window.innerHeight;camera.updateProjectionMatrix();
  if(composer)composer.setSize(window.innerWidth,window.innerHeight);if(fatGuide)fatGuide.mt.resolution.set(window.innerWidth,window.innerHeight)});
let composer=null,fatGuide=null; // pós-processamento (só no Alta) e linha guia grossa: carregados depois

function mat(color,rough,extra){return new THREE.MeshStandardMaterial(Object.assign({color,roughness:rough==null?0.7:rough,metalness:0},extra||{}))}
function canvasTex(w,h,draw,rep){const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=ANI;if(rep){t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(rep[0],rep[1])}return t}
function box(w,h,d,m,x,y,z,parent,shadow){const o=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);o.position.set(x||0,y||0,z||0);if(shadow!==false){o.castShadow=true;o.receiveShadow=true}if(parent)parent.add(o);return o}
function cyl(rt,rb,h,m,x,y,z,parent,seg){const o=new THREE.Mesh(new THREE.CylinderGeometry(rt,rb,h,seg||20),m);o.position.set(x||0,y||0,z||0);o.castShadow=true;o.receiveShadow=true;if(parent)parent.add(o);return o}

/* ================= LUZES ================= */
// luz ambiente baixa: o resto vem do mapa de ambiente capturado do próprio bar (captureEnv), o que dá contraste ao redor da mesa
scene.add(new THREE.AmbientLight(0x9a7058,0.35));
scene.add(new THREE.HemisphereLight(0xd0a080,0x2a1408,0.45));
const lamps=[],shades=[];
for(const lx of [-0.62,0.62]){
  const sp=new THREE.SpotLight(0xffe2b8,10,6,0.95,0.6,1.6);sp.position.set(lx,TOP+1.25,0);sp.target.position.set(lx,TOP,0);
  sp.castShadow=Q.shadow>0;sp.shadow.mapSize.set(Q.shadow||512,Q.shadow||512);sp.shadow.bias=-0.0005;sp.shadow.radius=Q.fx>1?3:2;sp.shadow.normalBias=0.01;sp.shadow.camera.near=0.2;sp.shadow.camera.far=4;
  scene.add(sp,sp.target);lamps.push(sp);
  const shade=new THREE.Mesh(new THREE.CylinderGeometry(0.1,0.32,0.2,24,1,true),mat(0x1d3a24,0.5,{side:THREE.DoubleSide}));shade.position.set(lx,TOP+1.32,0);scene.add(shade);shades.push(shade);
  const bulb=new THREE.Mesh(new THREE.SphereGeometry(0.05,12,8),new THREE.MeshBasicMaterial({color:new THREE.Color(0xfff1cc).multiplyScalar(6)}));bulb.position.set(lx,TOP+1.27,0);scene.add(bulb);shades.push(bulb);
  shades.push(cyl(0.004,0.004,ROOM.h-(TOP+1.42),mat(0x111111),lx,(ROOM.h+TOP+1.42)/2,0,scene));
}
for(const [x,y,z,i] of [[0,2.7,-3.2,60],[-4,2.8,2.8,40],[4,2.8,2.8,40],[3.4,2.6,-3,30],[-4.2,2.8,-1.6,30]].slice(0,Q.points+1)){const pl=new THREE.PointLight(0xffb070,i*0.8,12,1.6);pl.position.set(x,y,z);scene.add(pl)}

