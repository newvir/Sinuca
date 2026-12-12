/* Sinuca da Roleta 3D — núcleo (física + regras). por Derivan */
'use strict';
window.CORE=(function(){
const W=900,H=450,R=11,CG=34,SG=22,MAXV=36,SUB=8,HEAD_X=W*0.19,FOOT_X=W*0.75; // linha de saída alinhada com a mesa 3D
const POCKETS=[{x:-6,y:-6,r:26},{x:W/2,y:-20,r:22},{x:W+6,y:-6,r:26},{x:-6,y:H+6,r:26},{x:W/2,y:H+20,r:22},{x:W+6,y:H+6,r:26}];
const SEGS=[];
function seg(x1,y1,x2,y2){SEGS.push({x1,y1,x2,y2})}
seg(CG,0,W/2-SG,0);seg(W/2+SG,0,W-CG,0);seg(CG,H,W/2-SG,H);seg(W/2+SG,H,W-CG,H);
seg(0,CG,0,H-CG);seg(W,CG,W,H-CG);
seg(CG,0,CG-16,-20);seg(0,CG,-20,CG-16);seg(W-CG,0,W-CG+16,-20);seg(W,CG,W+20,CG-16);
seg(CG,H,CG-16,H+20);seg(0,H-CG,-20,H-CG+16);seg(W-CG,H,W-CG+16,H+20);seg(W,H-CG,W+20,H-CG+16);
seg(W/2-SG,0,W/2-SG+6,-22);seg(W/2+SG,0,W/2+SG-6,-22);seg(W/2-SG,H,W/2-SG+6,H+22);seg(W/2+SG,H,W/2+SG-6,H+22);
const MODES={'4':{name:'4 bolas',balls:[1,2,3,9],rows:[1,2,1]},'6':{name:'6 bolas',balls:[1,2,3,4,5,9],rows:[1,2,3]},'9':{name:'9 bolas',balls:[1,2,3,4,5,6,7,8,9],rows:[1,2,3,2,1]},'8':{name:'8 bolas (sem roleta)',balls:[1,2,3,4,5,6,7,8,9,10,11,12,13,14,15],rows:[1,2,3,4,5],eight:true},'br':{name:'Sinuca brasileira',balls:[21,22,23,24,25,26,27],br:true}};
/* sinuca brasileira: bolas 21..27 = vermelha(1) amarela(2) verde(3) marrom(4) azul(5) rosa(6) preta(7) */
const BRV=n=>n-20,BRN=['','vermelha','amarela','verde','marrom','azul','rosa','preta'];
const BRSPOT={21:{x:600,y:H/2-62},22:{x:HEAD_X,y:H/2+75},23:{x:HEAD_X,y:H/2-75},24:{x:HEAD_X,y:H/2},25:{x:W/2,y:H/2},26:{x:FOOT_X,y:H/2},27:{x:W-81,y:H/2}};
const brName=n=>'a '+BRN[BRV(n)]+' ('+BRV(n)+')';
let S=null,shot=null;
const hooks={pocket:null,ball:null,rail:null};

function shuffle(a){for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
function mkBall(n,x,y){return {n,x,y,vx:0,vy:0,in:false}}
function getBall(n){return S.balls.find(b=>b.n===n)}
function lowestOnTable(){let m=99;for(const b of S.balls)if(!b.in&&b.n>0&&b.n<m)m=b.n;return m===99?null:m}
function P(id){return S.players[id]}
function pn(id){return S.players[id]?S.players[id].name:'?'}

/* ---------- física ---------- */
function collideSeg(b,s){
  const ex=s.x2-s.x1,ey=s.y2-s.y1,L2=ex*ex+ey*ey;
  let t=((b.x-s.x1)*ex+(b.y-s.y1)*ey)/L2;t=t<0?0:t>1?1:t;
  const qx=s.x1+ex*t,qy=s.y1+ey*t,dx=b.x-qx,dy=b.y-qy,d2=dx*dx+dy*dy;
  if(d2>=R*R||d2===0)return 0;
  const d=Math.sqrt(d2),nx=dx/d,ny=dy/d;b.x=qx+nx*R;b.y=qy+ny*R;
  const vn=b.vx*nx+b.vy*ny;
  if(vn<0){const tx=-ny,ty=nx,vt=b.vx*tx+b.vy*ty;
    // tacada forte perde mais energia na tabela (como no jogo original)
    const e=vn<-14?0.68:0.78;
    b.vx=tx*vt*0.97-nx*vn*e;b.vy=ty*vt*0.97-ny*vn*e;return -vn}
  return 0;
}
function pocketBall(b,p){
  if(hooks.pocket)hooks.pocket(b,p);
  b.in=true;b.vx=0;b.vy=0;
  if(shot){if(b.n===0)shot.cueIn=true;else shot.pocketed.push(b.n);if(shot.first!==null)shot.rail=true}
  if(b.n!==0)S.potted.push(b.n);
}
function nearestPocket(b){let best=POCKETS[0],bd=1e9;for(const p of POCKETS){const d=Math.hypot(b.x-p.x,b.y-p.y);if(d<bd){bd=d;best=p}}return best}
function physicsFrame(){
  const B=S.balls,n=B.length;
  // efeito lateral faz a branca fazer uma leve curva antes de bater na primeira bola
  if(shot&&shot.spinX&&shot.first===null){const c=B.find(b=>b.n===0);if(c&&!c.in){const sp=Math.hypot(c.vx,c.vy);if(sp>0.5){const ang=-shot.spinX*0.0011*Math.min(1,sp/12)*Math.exp(-(shot.travel||0)/700),co=Math.cos(ang),si=Math.sin(ang),vx=c.vx*co-c.vy*si;c.vy=c.vx*si+c.vy*co;c.vx=vx}}}
  for(let s=0;s<SUB;s++){
    for(const b of B){if(b.in)continue;b.x+=b.vx/SUB;b.y+=b.vy/SUB;if(b.n===0&&shot&&shot.first===null)shot.travel=(shot.travel||0)+Math.hypot(b.vx,b.vy)/SUB}
    for(let i=0;i<n;i++){const a=B[i];if(a.in)continue;
      for(let j=i+1;j<n;j++){const c=B[j];if(c.in)continue;
        let dx=c.x-a.x,dy=c.y-a.y;const d2=dx*dx+dy*dy;if(d2>=4*R*R)continue;
        let d=Math.sqrt(d2);if(d<1e-6){dx=1;dy=0;d=1}
        const nx=dx/d,ny=dy/d,ov=(2*R-d)/2;a.x-=nx*ov;a.y-=ny*ov;c.x+=nx*ov;c.y+=ny*ov;
        const dv=(a.vx-c.vx)*nx+(a.vy-c.vy)*ny;
        if(dv>0){const imp=dv*0.975;a.vx-=imp*nx;a.vy-=imp*ny;c.vx+=imp*nx;c.vy+=imp*ny;
          if(shot&&shot.first===null&&(a.n===0||c.n===0)){shot.first=a.n===0?c.n:a.n;const cue=a.n===0?a:c;
            const dk=Math.exp(-(shot.travel||0)/520);if(shot.spinY){cue.vx+=Math.cos(shot.dir)*shot.spinY*imp*0.8*dk;cue.vy+=Math.sin(shot.dir)*shot.spinY*imp*0.8*dk}
              if(shot.spinX){const ob=cue===a?c:a,th=-shot.spinX*0.035*dk,ct=Math.cos(th),st=Math.sin(th),ovx=ob.vx*ct-ob.vy*st,ovy=ob.vx*st+ob.vy*ct;ob.vx=ovx;ob.vy=ovy}}
          if(hooks.ball)hooks.ball(dv,a,c)}}}
    for(const b of B){if(b.in)continue;
      for(const sg of SEGS){const hit=collideSeg(b,sg);
        if(hit>0){if(shot&&shot.first!==null)shot.rail=true;
          if(b.n===0&&shot&&shot.spinX&&(shot.sideLeft==null?1:shot.sideLeft)>0.05){const sl=shot.sideLeft==null?1:shot.sideLeft;shot.sideLeft=sl*0.55;const ang=shot.spinX*0.24*sl,c=Math.cos(ang),si=Math.sin(ang);const vx=b.vx*c-b.vy*si,vy=b.vx*si+b.vy*c;b.vx=vx;b.vy=vy}
          if(hooks.rail)hooks.rail(hit,b)}}}
    if(shot&&shot.obs.length)for(const b of B){if(b.in||(!b.vx&&!b.vy))continue;
      for(const o of shot.obs){const dx=b.x-o.x,dy=b.y-o.y,d=Math.hypot(dx,dy),m=R+o.r;if(d>=m||d<1e-6)continue;
        const nx=dx/d,ny=dy/d;b.x=o.x+nx*m;b.y=o.y+ny*m;const vn=b.vx*nx+b.vy*ny;if(vn<0){b.vx-=1.55*vn*nx;b.vy-=1.55*vn*ny;if(hooks.rail)hooks.rail(-vn,b)}}}
    for(const b of B){if(b.in)continue;
      for(const p of POCKETS){const dx=b.x-p.x,dy=b.y-p.y;if(dx*dx+dy*dy<p.r*p.r){pocketBall(b,p);break}}
      if(!b.in&&(b.x<-45||b.x>W+45||b.y<-45||b.y>H+45))pocketBall(b,nearestPocket(b));}
  }
  let any=false;
  for(const b of B){if(b.in)continue;const sp=Math.hypot(b.vx,b.vy);if(sp===0)continue;
    if(sp<0.06){b.vx=0;b.vy=0;continue}
    const ns=sp*0.9935-0.022,k=ns>0?ns/sp:0; /* atrito: tacada forte vai mais longe (antes morria em 3,7 s) */b.vx*=k;b.vy*=k;if(k>0)any=true;else{b.vx=0;b.vy=0}}
  return any;
}

/* ---------- mesa / rack ---------- */
function rackPositions(rows){const pos=[],dx=R*2*0.8660254+0.25;
  rows.forEach((cnt,i)=>{for(let j=0;j<cnt;j++)pos.push({x:FOOT_X+i*dx,y:H/2+(j-(cnt-1)/2)*(2*R+0.25)})});return pos}
function newRack(){
  const m=MODES[S.mode];
  if(m.br){S.balls=[mkBall(0,HEAD_X-60,H/2+30)].concat(m.balls.map(n=>mkBall(n,BRSPOT[n].x,BRSPOT[n].y)));S.free=false;
    S.ballInHand=true;S.kitchen=true;S.isBreak=true;S.potted=[];S.rackShooters=[];S.prevShooter=null;S.rackNo++;return}
  const pos=rackPositions(m.rows),order=new Array(pos.length);
  if(m.eight){order[4]=8;const so=shuffle([1,2,3,4,5,6,7]),st=shuffle([9,10,11,12,13,14,15]);const a=so.pop(),b=st.pop();if(Math.random()<.5){order[10]=a;order[14]=b}else{order[10]=b;order[14]=a}
    const rest=shuffle(so.concat(st));for(let i=0;i<order.length;i++)if(order[i]===undefined)order[i]=rest.pop();
    S.groups=[null,null];S.balls=[mkBall(0,HEAD_X,H/2)].concat(order.map((n,i)=>mkBall(n,pos[i].x,pos[i].y)));
    S.ballInHand=true;S.kitchen=true;S.isBreak=true;S.potted=[];S.rackShooters=[];S.prevShooter=null;S.rackNo++;return}
  order[0]=1;
  const nineAt=S.mode==='9'?4:S.mode==='6'?4:3;order[nineAt]=9;
  const rest=shuffle(m.balls.filter(n=>n!==1&&n!==9));
  for(let i=0;i<order.length;i++)if(order[i]===undefined)order[i]=rest.pop();
  S.balls=[mkBall(0,HEAD_X,H/2)].concat(order.map((n,i)=>mkBall(n,pos[i].x,pos[i].y)));
  S.ballInHand=true;S.kitchen=true;S.isBreak=true;S.potted=[];S.rackShooters=[];S.prevShooter=null;S.rackNo++;
}
function newGame(plist,opts){
  opts=opts||{};
  const order=opts.keepOrder?plist.map(p=>p.id):shuffle(plist.map(p=>p.id));
  const players={};
  plist.forEach((p,i)=>{players[p.id]={id:p.id,name:String(p.name||'Jogador').slice(0,16),skin:p.skin||'terno',color:p.color!=null?p.color:i,
    alive:true,left:false,pulls:0,bullet:1+Math.floor(Math.random()*6),wins:0}});
  S={mode:MODES[opts.mode]?opts.mode:'9',race:(['9','6','4'].includes(opts.mode||'9')?Math.max(0,opts.race|0):0),fb:!!opts.fb&&!(opts.race|0),practice:!!opts.practice,timer:opts.timer||0,felt:opts.felt||'azul',
    order,players,turn:order[0],prevShooter:null,winner:null,over:false,events:[],evSeq:0,shotNo:0,rackNo:0,
    msg:'',balls:[],potted:[],rackShooters:[],ballInHand:true,kitchen:true,isBreak:true,turnStart:0};
  if(S.mode==='br'){S.pts={};for(const id of order)S.pts[id]=0}
  newRack();
  S.msg=pn(S.turn)+' abre a primeira rodada.';
  return S;
}

/* ---------- regras ---------- */
function canPlace(x,y,kitchen){
  if(x<R||x>W-R||y<R||y>H-R)return false;if(kitchen&&x>HEAD_X)return false;
  for(const b of S.balls){if(b.n===0||b.in)continue;if((b.x-x)**2+(b.y-y)**2<(2*R+0.5)**2)return false}return true;
}
function freeSpot(x0,y0,kitchen){
  for(let r=0;r<600;r+=3)for(let a=0;a<16;a++){const ang=a/16*Math.PI*2,x=x0+(r?Math.cos(ang)*r:0),y=y0+(r?Math.sin(ang)*r:0);
    if(canPlace(x,y,kitchen))return {x,y};if(!r)break}
  return {x:x0,y:y0};
}
function spotFree(x,y,skip){for(const b of S.balls){if(b.in||b.n===skip)continue;if((b.x-x)**2+(b.y-y)**2<(2*R+0.5)**2)return false}return true}
function respot(n){const b=getBall(n);b.in=false;b.vx=b.vy=0;b.x=-999;b.y=-999;
  const i=S.potted.lastIndexOf(n);if(i>=0)S.potted.splice(i,1);
  if(BRSPOT[n]){const sp=BRSPOT[n];if(spotFree(sp.x,sp.y,n)){b.x=sp.x;b.y=sp.y;return} // volta pra marca dela; ocupada: a marca livre mais alta, senão perto da dela
    for(let k=27;k>=21;k--){const q=BRSPOT[k];if(spotFree(q.x,q.y,n)){b.x=q.x;b.y=q.y;return}}
    for(let d=2*R;d<W;d+=2){for(const s of [1,-1]){const x=sp.x+s*d;if(x>R&&x<W-R&&spotFree(x,sp.y,n)){b.x=x;b.y=sp.y;return}}}}
  for(let x=FOOT_X;x<=W-R;x++)if(spotFree(x,H/2,n)){b.x=x;b.y=H/2;return}
  for(let x=FOOT_X;x>=R;x--)if(spotFree(x,H/2,n)){b.x=x;b.y=H/2;return}
}
function aliveIds(){return S.order.filter(id=>P(id).alive)}
function nextAlive(id){const o=S.order,i=o.indexOf(id);
  for(let k=1;k<=o.length;k++){const c=o[(i+k+o.length)%o.length];if(P(c).alive)return c}
  return null}
function prevAlive(id){const o=S.order,i=o.indexOf(id);
  for(let k=1;k<o.length;k++){const c=o[(i-k+o.length*2)%o.length];if(P(c).alive)return c}return null}
const groupOf=n=>n===0?'cue':n<8?'solid':n===8?'eight':'stripe';
function teamOf(id){const i=S.order.indexOf(id);return i<0?0:i%2}
function groupLeft(g){return S.balls.filter(b=>!b.in&&groupOf(b.n)===g).length}
function legalFirst(n,who){if(S.mode==='br')return n===lowestOnTable()||(!!S.free&&!S.isBreak);
  if(!MODES[S.mode]||!MODES[S.mode].eight)return n===lowestOnTable();
  const g=S.groups[teamOf(who||S.turn)];if(!g)return n!==8||S.isBreak;if(n===8)return groupLeft(g)===0;return groupOf(n)===g}
function targetsFor(who){return S.balls.filter(b=>!b.in&&b.n>0&&legalFirst(b.n,who)).map(b=>b.n)}
function evaluate8(){ // 8 bolas: lisas x listradas, sem roleta
  const me=S.turn,t=teamOf(me),pk=shot.pocketed,g=S.groups[t];let foul=false,why='',win=null;const msgs=[];
  if(shot.timeout){foul=true;why='tempo esgotado'}else if(shot.cueIn){foul=true;why='a branca caiu'}else if(shot.first===null){foul=true;why='não acertou nenhuma bola'}
  else if(!legalFirst(shot.first,me)){foul=true;why=g?(shot.first===8?'tocou a 8 antes da hora':'tocou primeiro na bola do adversário'):'mesa aberta: não pode tocar a 8 primeiro'}
  if(!foul&&!S.isBreak&&pk.length===0&&!shot.rail){foul=true;why='nenhuma bola tocou a tabela'}
  if(pk.includes(8)){if(S.isBreak){respot(8);msgs.push('A 8 caiu na abertura e voltou.')}else if(foul||!g||groupLeft(g)>0)win=1-t;else win=t}
  if(win===null){const non8=pk.filter(n=>n!==8);
    if(!g&&!S.isBreak&&!foul&&non8.length){const gg=groupOf(non8[0]);S.groups[t]=gg;S.groups[1-t]=gg==='solid'?'stripe':'solid';msgs.push(pn(me)+(S.order.length>2?' e dupla ficam':' fica')+' com as '+(gg==='solid'?'lisas':'listradas')+'.')}}
  const g2=S.groups[t],cont=win===null&&!foul&&pk.filter(n=>n!==8).some(n=>!g2||groupOf(n)===g2);
  S.shotNo++;S.why=foul?why:'';S.isBreak=false;S.kitchen=false;const cue=getBall(0);
  if(win!==null){S.over=true;const ids=S.order.filter(id=>teamOf(id)===win&&P(id)&&!P(id).left);S.winner=ids.includes(me)?me:ids[0]||null;S.teamWinner=win;
    msgs.push(win===t?pn(me)+' encaçapou a 8 e venceu!':pn(me)+' encaçapou a 8 '+(foul?'com falta':'antes da hora')+' e perdeu.');if(S.winner)msgs.push(pn(S.winner)+' venceu a partida!')}
  else if(foul){msgs.unshift('Falta de '+pn(me)+': '+why+'.');const nx=nextAlive(me);S.turn=nx;S.ballInHand=true;msgs.push(pn(nx)+' joga com bola na mão.')}
  else if(cont)msgs.push(pn(me)+' continua jogando.');
  else{const nx=nextAlive(me);S.turn=nx;msgs.push('Vez de '+pn(nx)+'.')}
  if(cue.in){cue.in=false;const p=freeSpot(HEAD_X,H/2,false);cue.x=p.x;cue.y=p.y}
  S.msg=msgs.join(' ');shot=null;S.turnStart=Date.now();
  return {foul,cont,punish:[],rackOver:false,died:[],win}}
function startShot(cx,cy,vx,vy,sp,byMe,obs){
  const cue=getBall(0);cue.in=false;cue.x=cx;cue.y=cy;cue.vx=vx;cue.vy=vy;
  shot={first:null,rail:false,pocketed:[],cueIn:false,lowest:lowestOnTable(),spinY:sp?sp.y:0,spinX:sp?sp.x:0,sideUsed:false,
    dir:Math.atan2(vy,vx),byMe:!!byMe,shooter:S.turn,timeout:false,obs:Array.isArray(obs)?obs:[]};
  S.ballInHand=false;S.rackShooters.push(S.turn);
}
function timeoutShot(){ // tempo esgotado: falta sem tacada
  shot={first:null,rail:false,pocketed:[],cueIn:false,lowest:lowestOnTable(),byMe:true,shooter:S.turn,timeout:true};
  S.rackShooters.push(S.turn);
}
function punishOne(id,msgs){const p=P(id);if(!p||!p.alive)return;if(S.race)return false; // modo sem revólver: ninguém é punido nem eliminado
  if(S.practice){msgs.push('(treino: sem roleta)');return false}p.pulls++;const bang=p.pulls>=p.bullet;if(bang)p.alive=false;
  S.events.push({seq:++S.evSeq,type:'roleta',id,bang,pulls:p.pulls});
  msgs.push(p.name+(bang?' foi eliminado na roleta.':' puxou o gatilho e sobreviveu ('+p.pulls+'/6).'));return bang}
function checkOver(){
  const al=aliveIds();
  if(S.order.length>1&&al.length<=1){S.over=true;S.winner=al[0]||null}
  if(S.order.length===1&&al.length===0){S.over=true;S.winner=null}
}
function evaluateBR(){ // sinuca brasileira: pontos, bola da vez livre, numerada com castigo de 7
  const me=S.turn,pk=shot.pocketed.filter(n=>n>0),da=shot.lowest,first=shot.first,free=!!S.free&&!S.isBreak,msgs=[];
  let foul=false,why='',pen=0,gain=0,cont=false;
  if(shot.timeout){foul=true;why='tempo esgotado'}else if(shot.cueIn){foul=true;why='a branca caiu'}else if(first===null){foul=true;why='não acertou nenhuma bola'}
  else if(S.isBreak&&first!==da){foul=true;why='na saída tem que tocar primeiro na bola da vez'}
  if(foul){pen=Math.max(4,first?BRV(first):0,da?BRV(da):0);for(const n of pk)respot(n);if(pk.length)msgs.push('As bolas encaçapadas na falta voltaram.');S.free=false}
  else{
    for(const n of pk.slice().sort((a,b)=>a-b)){gain+=BRV(n)}
    const castigo=first!==da&&!free;
    if(castigo&&!pk.includes(first)){pen=7;why='castigo: jogou na '+BRN[BRV(first)]+' e não matou'}
    cont=pk.length>0&&!pen;
    // numerada encaçapada volta pra mesa enquanto houver bola menor em jogo
    for(const n of pk){if(S.balls.some(b=>!b.in&&b.n>0&&b.n<n))respot(n)}
    S.free=cont&&pk.includes(da)&&first===da;
  }
  S.pts[me]=(S.pts[me]||0)+gain-pen;
  if(gain)msgs.push(pn(me)+' fez '+gain+' ponto'+(gain>1?'s':'')+(pk.length===1?' com '+brName(pk[0]):'')+'.');
  if(foul)msgs.unshift('Falta de '+pn(me)+': '+why+' (−'+pen+').');else if(pen)msgs.push(pn(me)+' levou '+why+' (−7).');
  S.shotNo++;S.why=foul?why:(pen?'castigo':'');S.isBreak=false;S.kitchen=false;const cue=getBall(0);
  const left=S.balls.filter(b=>!b.in&&b.n>0).length;
  if(!left){const al=aliveIds(),best=Math.max(...al.map(id=>S.pts[id]||0)),top=al.filter(id=>(S.pts[id]||0)===best);
    if(top.length>1){respot(27);msgs.push('Empate em '+best+'! A preta volta para o desempate.');const nx=nextAlive(me);S.turn=nx;S.ballInHand=true;S.kitchen=true;S.free=false}
    else{S.over=true;S.winner=top[0];msgs.push(pn(top[0])+' venceu com '+best+' pontos!')}}
  else if(foul||!cont){const nx=nextAlive(me);if(nx!==me)S.prevShooter=me;S.turn=nx;S.free=false;
    if(cue.in){S.ballInHand=true;S.kitchen=true;msgs.push(pn(nx)+' joga com a branca na mão (atrás da linha).')}else msgs.push('Vez de '+pn(nx)+'.')}
  else msgs.push(pn(me)+' continua'+(S.free?': pode jogar em qualquer numerada, sem castigo.':'.'));
  if(cue.in){cue.in=false;const p=freeSpot(HEAD_X-60,H/2,true);cue.x=p.x;cue.y=p.y}
  S.msg=msgs.join(' ');shot=null;S.turnStart=Date.now();
  return {foul,cont,punish:[],rackOver:false,died:[],pen,gain}}
function evaluate(){
  if(S.mode==='br')return evaluateBR();
  if(MODES[S.mode]&&MODES[S.mode].eight)return evaluate8();
  const me=S.turn,pk=shot.pocketed,scratch=shot.cueIn;
  let foul=false,why='';
  if(shot.timeout){foul=true;why='tempo esgotado'}
  else if(scratch){foul=true;why='a branca caiu'}
  else if(shot.first===null){foul=true;why='não acertou nenhuma bola'}
  else if(shot.first!==shot.lowest){foul=true;why='a primeira bola atingida não foi a '+shot.lowest}
  if(!foul&&!S.isBreak&&pk.length===0&&!shot.rail){foul=true;why='nenhuma bola tocou a tabela'}
  const msgs=[];let punish=[],rackOver=false,kind='';
  if(pk.includes(9)){
    if(foul){respot(9);msgs.push('A 9 voltou pra mesa.')}
    else{rackOver=true;const others=aliveIds().filter(id=>id!==me);
      if(S.isBreak){punish=others;kind='golden';msgs.push(pn(me)+' encaçapou a 9 na abertura (golden break)! '+(S.race?'':'Todos os outros são punidos.'))}
      else if(S.rackShooters.every(id=>id===me)){punish=others;kind='run';msgs.push(pn(me)+' limpou a mesa sozinho (break and run)! '+(S.race?'':'Todos os outros são punidos.'))}
      else{kind='nine';msgs.push(pn(me)+' encaçapou a 9!');
        const prev=S.prevShooter&&S.prevShooter!==me&&P(S.prevShooter)&&P(S.prevShooter).alive?S.prevShooter:null;
        if(prev&&!S.race){punish=[prev];msgs.push(pn(prev)+', que jogou antes, será punido.')}}
      P(me).wins++;if(S.race){punish=[];msgs.push(pn(me)+' venceu a rodada ('+P(me).wins+'/'+S.race+').');if(P(me).wins>=S.race){S.over=true;S.winner=me}}}
  }
  if(foul){msgs.unshift('Falta de '+pn(me)+': '+why+'.');if(!punish.includes(me))punish.push(me)}
  const cont=!foul&&pk.length>0&&!rackOver;
  const died=[];for(const id of punish)if(punishOne(id,msgs))died.push(id);
  if(S.events.length>40)S.events.splice(0,S.events.length-40);
  S.shotNo++;S.why=foul?why:'';S.isBreak=false;S.kitchen=false;
  // modo FB: acaba na primeira eliminação
  if(S.fb&&died.length&&S.order.length>1){
    S.over=true;
    if(foul&&died.includes(me)){const onRun=S.rackShooters.length>=2&&S.rackShooters.every(id=>id===me);S.winner=onRun?null:(prevAlive(me)||null);}
    else S.winner=me;
  }else if(!S.race)checkOver();
  const cue=getBall(0);
  if(S.over){msgs.push(S.winner?pn(S.winner)+' venceu a partida!':'Ninguém venceu.');}
  else if(rackOver){
    const br=P(me).alive?me:nextAlive(me);
    const i=S.order.indexOf(br);S.order=S.order.slice(i).concat(S.order.slice(0,i)); // vencedor vira o 1º
    newRack();S.turn=br;msgs.push('Nova rodada: '+pn(br)+' abre.');
  }else if(foul||!P(me).alive){const nx=nextAlive(me);if(nx!==me)S.prevShooter=me;S.turn=nx;S.ballInHand=true;
    if(cue.in){cue.in=false;const p=freeSpot(HEAD_X,H/2,false);cue.x=p.x;cue.y=p.y}
    msgs.push(pn(nx)+' joga com bola na mão.')}
  else if(cont)msgs.push(pn(me)+' continua jogando.');
  else{const nx=nextAlive(me);if(nx!==me)S.prevShooter=me;S.turn=nx;msgs.push('Vez de '+pn(nx)+'.')}
  if(cue.in){cue.in=false;const p=freeSpot(HEAD_X,H/2,false);cue.x=p.x;cue.y=p.y}
  S.msg=msgs.join(' ');shot=null;S.turnStart=Date.now();
  return {foul,cont,punish,rackOver,died};
}
function removePlayer(id){
  const p=P(id);if(!p)return;const wasAlive=p.alive;p.alive=false;p.left=true;
  if(S.over)return;
  checkOver();
  if(!S.over&&wasAlive&&S.turn===id){const nx=nextAlive(id);S.turn=nx;S.ballInHand=true;S.prevShooter=null;S.msg=p.name+' saiu. Vez de '+pn(nx)+'.'}
  else S.msg=p.name+' saiu da partida.'+(S.over?(S.winner?' '+pn(S.winner)+' venceu!':''):'');
}

/* ---------- guia ---------- */
function computeGuide(cx,cy,a){
  const dx=Math.cos(a),dy=Math.sin(a);let best=Infinity,hb=null;
  for(const b of S.balls){if(b.in||b.n===0)continue;const ox=b.x-cx,oy=b.y-cy,proj=ox*dx+oy*dy;if(proj<=0)continue;
    const p2=ox*ox+oy*oy-proj*proj;if(p2>=4*R*R)continue;const t=proj-Math.sqrt(4*R*R-p2);if(t<best){best=t;hb=b}}
  let tw=Infinity;
  if(dx>1e-9)tw=Math.min(tw,(W-R-cx)/dx);if(dx<-1e-9)tw=Math.min(tw,(R-cx)/dx);
  if(dy>1e-9)tw=Math.min(tw,(H-R-cy)/dy);if(dy<-1e-9)tw=Math.min(tw,(R-cy)/dy);
  const ball=best<=tw?hb:null,t=Math.max(0,ball?best:tw),gx=cx+dx*t,gy=cy+dy*t;let od=null,cd=null,dot=0;
  if(ball){const nx=ball.x-gx,ny=ball.y-gy,l=Math.hypot(nx,ny)||1;od={x:nx/l,y:ny/l};dot=dx*od.x+dy*od.y;cd={x:dx-dot*od.x,y:dy-dot*od.y}}
  return {gx,gy,ball,t,od,cd,dot};
}

/* ---------- previsão da tacada (para a câmera): roda a física numa cópia e devolve as posições de cada quadro ---------- */
function predict(maxF){maxF=maxF||1800;const saved={S,shot},hk={...hooks},out={f:[],pots:[],firstF:-1,first:null};
  try{S=JSON.parse(JSON.stringify(S));shot=shot?JSON.parse(JSON.stringify(shot)):null;hooks.ball=hooks.rail=null;
    hooks.pocket=(b,p)=>out.pots.push({n:b.n,f:out.f.length,p:{x:p.x,y:p.y,r:p.r}});
    out.f.push(S.balls.map(b=>[b.n,b.x,b.y,b.in?1:0]));
    for(let k=0;k<maxF;k++){const any=physicsFrame();out.f.push(S.balls.map(b=>[b.n,b.x,b.y,b.in?1:0]));
      if(out.firstF<0&&shot&&shot.first!==null){out.firstF=out.f.length-1;out.first=shot.first}if(!any)break}}
  finally{S=saved.S;shot=saved.shot;Object.assign(hooks,hk)}
  return out}

/* ---------- autoteste ---------- */
function runTests(opt){
  opt=opt||{};const fuzzN=opt.fuzz||300;const saved={S,shot},res=[],hk={...hooks};hooks.pocket=hooks.ball=hooks.rail=null;
  const T=(name,fn)=>{try{const r=fn();res.push({name,ok:r===true,detail:r===true?'':String(r)})}catch(e){res.push({name,ok:false,detail:'EXCEÇÃO: '+e.message})}};
  const pl=n=>Array.from({length:n},(_,i)=>({id:'p'+i,name:'J'+i}));
  const setup=(n,list,extra)=>{newGame(pl(n),{mode:'9',keepOrder:true});S.balls=list.map(([b,x,y])=>mkBall(b,x,y));
    for(const k of MODES['9'].balls)if(!S.balls.find(b=>b.n===k)){const b=mkBall(k,-999,-999);b.in=true;S.balls.push(b);S.potted.push(k)}
    S.isBreak=false;S.kitchen=false;S.ballInHand=false;S.rackShooters=['p9'];Object.assign(S,extra||{})};
  const run=(ang,v,sp)=>{const c=getBall(0);startShot(c.x,c.y,Math.cos(ang)*v,Math.sin(ang)*v,sp||{x:0,y:0},true);let f=0;
    while(physicsFrame()){if(++f>20000)throw new Error('simulação não termina')}
    const info={first:shot.first,pocketed:shot.pocketed.slice(),cueIn:shot.cueIn,rail:shot.rail};return Object.assign(info,evaluate())};
  const D=Math.PI/4;
  for(const m of ['4','6','9'])T('Rack '+MODES[m].name+': bolas certas, 1 na frente, sem sobreposição',()=>{newGame(pl(3),{mode:m});
    const ns=S.balls.map(b=>b.n).filter(n=>n).sort((a,b)=>a-b).join();if(ns!==MODES[m].balls.join())return ns;
    const front=S.balls.filter(b=>b.n).reduce((a,b)=>b.x<a.x?b:a);if(front.n!==1)return 'frente='+front.n;return noOverlap()});
  T('Falta: o próprio jogador puxa o gatilho e o próximo ganha bola na mão',()=>{setup(3,[[0,300,225],[3,420,225],[2,300,80],[9,600,400]]);
    P('p0').bullet=6;const r=run(0,8);if(!r.foul)return 'sem falta';if(P('p0').pulls!==1)return 'pulls='+P('p0').pulls;if(S.turn!=='p1'||!S.ballInHand)return 'turno '+S.turn;
    const e=S.events[S.events.length-1];if(!e||e.id!=='p0'||e.bang)return 'evento errado';return true});
  T('9 legal: quem jogou antes é punido e nova rodada começa com o vencedor',()=>{setup(3,[[0,900-210,450-210],[9,900-60,450-60]],{turn:'p1',prevShooter:'p0',rackShooters:['p0','p1']});
    P('p0').bullet=6;const r=run(D,13);if(!r.pocketed.includes(9))return '9 não caiu';if(r.foul)return 'falta '+S.why;
    if(P('p0').pulls!==1||P('p1').pulls!==0||P('p2').pulls!==0)return 'punição errada';if(S.turn!=='p1'||S.order[0]!=='p1')return 'ordem '+S.order;
    if(!S.isBreak||S.balls.filter(b=>!b.in).length!==10)return 'rack não reiniciou';return true});
  T('Break and run: todos os outros são punidos',()=>{setup(3,[[0,900-210,450-210],[9,900-60,450-60]],{turn:'p0',rackShooters:['p0','p0']});
    for(const id of S.order)P(id).bullet=6;run(D,13);if(P('p1').pulls!==1||P('p2').pulls!==1||P('p0').pulls!==0)return 'pulls '+S.order.map(i=>P(i).pulls);return true});
  T('Golden break: 9 na abertura pune todos os outros',()=>{setup(3,[[0,900-210,450-210],[9,900-60,450-60]],{turn:'p2',isBreak:true,rackShooters:[]});
    for(const id of S.order)P(id).bullet=6;run(D,13);if(P('p0').pulls!==1||P('p1').pulls!==1||P('p2').pulls!==0)return 'pulls';return true});
  T('Bala na câmara: jogador é eliminado e sai da ordem',()=>{setup(3,[[0,300,225],[3,420,225],[2,300,80],[9,600,400]]);P('p0').bullet=1;
    run(0,8);if(P('p0').alive)return 'continua vivo';if(S.turn!=='p1')return 'turno';if(nextAlive('p2')!=='p1')return 'ordem não pulou eliminado';return true});
  T('Último vivo vence a partida',()=>{setup(2,[[0,300,225],[3,420,225],[2,300,80],[9,600,400]]);P('p0').bullet=1;run(0,8);
    if(!S.over||S.winner!=='p1')return 'over='+S.over+' w='+S.winner;return true});
  T('Modo FB: acaba na primeira eliminação e vence quem encaçapou a 9',()=>{setup(3,[[0,900-210,450-210],[9,900-60,450-60]],{fb:true,turn:'p1',prevShooter:'p0',rackShooters:['p0','p1']});
    P('p0').bullet=1;run(D,13);if(!S.over||S.winner!=='p1')return 'w='+S.winner;return true});
  T('Modo FB: eliminado por falta própria, vence quem jogou antes',()=>{setup(3,[[0,300,225],[3,420,225],[2,300,80],[9,600,400]],{fb:true,turn:'p1'});
    P('p1').bullet=1;run(0,8);if(!S.over||S.winner!=='p0')return 'w='+S.winner;return true});
  T('9 com falta volta pra mesa',()=>{setup(3,[[0,900-210,450-210],[9,900-60,450-60],[2,300,100]]);P('p0').bullet=6;const r=run(D,13);
    if(!r.pocketed.includes(9))return 'não caiu';if(getBall(9).in)return 'não voltou';if(!r.foul)return 'sem falta';return true});
  T('Tempo esgotado conta como falta',()=>{setup(2,[[0,300,225],[2,420,225],[9,600,400]]);P('p0').bullet=6;timeoutShot();const r=evaluate();
    if(!r.foul||S.turn!=='p1'||P('p0').pulls!==1)return 'estado';return true});
  T('Jogador sai no meio: vez passa e jogo continua',()=>{newGame(pl(3),{keepOrder:true});removePlayer('p0');if(S.turn!=='p1')return 'turno';if(S.over)return 'acabou';
    removePlayer('p1');if(!S.over||S.winner!=='p2')return 'vencedor';return true});
  T('Objeto em cima da mesa desvia a bola em movimento (e não mexe nas paradas)',()=>{setup(2,[[0,200,225],[3,800,60],[9,800,400]]);
    const c0=getBall(0);startShot(200,225,10,0,{x:0,y:0},true,[{x:420,y:228,r:15}]);let f=0;while(physicsFrame()&&f<20000)f++;
    const b3=getBall(3);shot=null;if(Math.abs(c0.y-225)<5)return 'branca não desviou (y='+c0.y.toFixed(1)+')';if(b3.x!==800||b3.y!==60)return 'mexeu bola parada';return true});
  T('Mira: bola prevista é a mesma que a branca acerta (200 casos, tolera 1% de raspão)',()=>{let bad=0;for(let k=0;k<200;k++){randomLayout();const c=getBall(0),a=Math.random()*Math.PI*2,gd=computeGuide(c.x,c.y,a);
    startShot(c.x,c.y,Math.cos(a)*MAXV,Math.sin(a)*MAXV,{x:0,y:0},true);let f=0;while(shot.first===null&&!shot.cueIn&&physicsFrame()&&f<4000)f++;
    if(gd.ball&&!shot.cueIn&&shot.first!==gd.ball.n)bad++;shot=null}return bad>2?bad+' divergências':true});
  /* ---------- bola 8 ---------- */
  const setup8=(list,extra)=>{newGame(pl(2),{mode:'8',keepOrder:true});S.balls=list.map(([b,x,y])=>mkBall(b,x,y));
    for(const k of MODES['8'].balls)if(!S.balls.find(b=>b.n===k)){const b=mkBall(k,-999,-999);b.in=true;S.balls.push(b);S.potted.push(k)}
    S.isBreak=false;S.kitchen=false;S.ballInHand=false;Object.assign(S,extra||{})};
  T('Bola 8: tocar primeiro na bola do adversário é falta',()=>{setup8([[0,300,225],[12,420,225],[3,600,80],[8,600,400]]);S.groups=['solid','stripe'];
    const r=run(0,8);if(!r.foul)return 'sem falta ('+S.why+')';if(S.turn!=='p1'||!S.ballInHand)return 'vez/bola na mão';return true});
  T('Bola 8: matar a 8 antes de acabar o grupo perde',()=>{setup8([[0,900-210,450-210],[8,900-60,450-60],[3,300,80]]);S.groups=['solid','stripe'];
    run(D,13);if(!S.over||S.winner!=='p1')return 'over='+S.over+' w='+S.winner;return true});
  /* ---------- sinuca brasileira ---------- */
  T('Sinuca brasileira: 7 bolas nas marcas, sem sobreposição, vermelha com tacada direta da saída',()=>{newGame(pl(2),{mode:'br'});
    const ns=S.balls.map(b=>b.n).filter(n=>n).sort((a,b)=>a-b).join();if(ns!=='21,22,23,24,25,26,27')return ns;const ov=noOverlap();if(ov!==true)return ov;
    const red=getBall(21);for(let y=H/2-70;y<=H/2+70;y+=35){const x=HEAD_X-40;let free=true;
      for(const b of S.balls){if(b.n===0||b.n===21||b.in)continue;const dx=red.x-x,dy=red.y-y,L=Math.hypot(dx,dy),t=Math.max(0,Math.min(1,((b.x-x)*dx+(b.y-y)*dy)/(L*L)));
        if(Math.hypot(x+dx*t-b.x,y+dy*t-b.y)<2*R+0.5)free=false}if(free)return true}return 'nenhuma linha livre para a vermelha'});
  const setupBR=()=>{newGame(pl(2),{mode:'br',keepOrder:true});S.isBreak=false;S.kitchen=false;S.ballInHand=false};
  const potBR=n=>{const t=getBall(n);for(const b of S.balls)if(b.n!==n&&b.n>0&&!b.in&&Math.hypot(b.x-820,b.y-80)<60){b.x=200;b.y=60+b.n*8}
    t.x=820;t.y=80;const dx=906-t.x,dy=-6-t.y,l=Math.hypot(dx,dy),c=getBall(0);c.in=false;c.x=t.x-dx/l*60;c.y=t.y-dy/l*60;return run(Math.atan2(dy,dx),14)};
  T('Sinuca brasileira: matar a da vez soma pontos e libera qualquer numerada',()=>{setupBR();const r=potBR(21);
    if(!r.pocketed.includes(21))return 'não caiu';if(S.pts.p0!==1)return 'pts '+S.pts.p0;if(!S.free||S.turn!=='p0')return 'livre/vez';return true});
  T('Sinuca brasileira: numerada encaçapada volta para a marca enquanto houver bola menor',()=>{setupBR();potBR(21);const r=potBR(25);
    if(!r.pocketed.includes(25))return 'azul não caiu';const b=getBall(25);if(b.in||Math.hypot(b.x-BRSPOT[25].x,b.y-BRSPOT[25].y)>1)return 'não voltou';if(S.pts.p0!==6)return 'pts '+S.pts.p0;return true});
  T('Sinuca brasileira: jogar na numerada e errar = castigo de 7',()=>{setupBR();const c=getBall(0),b=getBall(25);c.x=b.x-150;c.y=b.y;run(0,4);
    if(S.pts.p0!==-7)return 'pts '+S.pts.p0;if(S.turn!=='p1')return 'vez';return true});
  T('Sinuca brasileira: empate no fim volta a preta',()=>{setupBR();for(const b of S.balls)if(b.n>0&&b.n<27){b.in=true}S.pts={p0:5,p1:12};potBR(27);
    if(S.over)return 'acabou com empate';if(getBall(27).in)return 'preta não voltou';return true});
  T('Fuzz: '+fuzzN+' tacadas com 4 jogadores, roleta e todos os modos',()=>{let k=0;
    for(;k<fuzzN;k++){
      if(!S||S.over||k%40===0)newGame(pl(4),{mode:['4','6','9'][k%3],fb:k%80===0});
      const c=getBall(0);if(S.ballInHand)for(let t=0;t<60;t++){const x=R+Math.random()*(W-2*R),y=R+Math.random()*(H-2*R);if(canPlace(x,y,S.kitchen)){c.x=x;c.y=y;break}}
      const before=S.turn;let r;
      if(Math.random()<0.6){const t=S.balls.find(b=>b.n===lowestOnTable());r=run(Math.atan2(t.y-c.y,t.x-c.x)+(Math.random()-.5)*0.1,3+Math.random()*25)}
      else r=run(Math.random()*Math.PI*2,0.5+Math.random()*MAXV,{x:Math.random()-.5,y:Math.random()*2-1});
      const e=inv();if(e!==true)return 'tacada '+k+': '+e;
      if(!S.over&&!P(S.turn).alive)return 'vez com jogador morto';
      if(r.foul&&!S.over&&S.turn===before&&P(before).alive&&aliveIds().length>1)return 'falta sem troca de vez';
    }return true});
  function noOverlap(){const B=S.balls.filter(b=>!b.in);for(let i=0;i<B.length;i++)for(let j=i+1;j<B.length;j++)if(Math.hypot(B[i].x-B[j].x,B[i].y-B[j].y)<2*R-0.6)return 'sobreposição '+B[i].n+'/'+B[j].n;return true}
  function inv(){for(const b of S.balls){if(!isFinite(b.x)||!isFinite(b.y))return 'NaN '+b.n;
      if(!b.in&&(b.x<R-1||b.x>W-R+1||b.y<R-1||b.y>H-R+1)&&!POCKETS.some(p=>Math.hypot(b.x-p.x,b.y-p.y)<p.r+28))return 'bola '+b.n+' fora';
      if(!b.in&&(b.vx||b.vy))return 'andando'}
    const o=noOverlap();if(o!==true)return o;if(getBall(0).in)return 'branca fora';
    if(!S.over&&getBall(9).in)return '9 caiu e rodada não reiniciou';
    for(const id of S.order){const p=P(id);if(p.pulls>6||p.pulls<0)return 'pulls inválido';if(!p.alive&&p.pulls<p.bullet&&!p.left)return 'morto sem bala'}
    if(S.potted.length!==S.balls.filter(b=>b.in&&b.n).length)return 'canaleta';return true}
  function randomLayout(){newGame(pl(2),{mode:'9'});S.isBreak=false;const placed=[];
    for(const b of S.balls){if(b.n&&Math.random()<.25){b.in=true;continue}
      for(let t=0;t<200;t++){const x=R+Math.random()*(W-2*R),y=R+Math.random()*(H-2*R);if(placed.every(p=>Math.hypot(p.x-x,p.y-y)>2*R+1)){b.x=x;b.y=y;placed.push(b);break}}}
    S.potted=S.balls.filter(b=>b.in).map(b=>b.n)}
  S=saved.S;shot=saved.shot;Object.assign(hooks,hk);
  const okc=res.filter(r=>r.ok).length;return {ok:okc===res.length,passed:okc,total:res.length,results:res};
}

return {W,H,R,MAXV,HEAD_X,FOOT_X,POCKETS,MODES,hooks,
  get S(){return S},setState(s){S=s},get shot(){return shot},clearShot(){shot=null},
  newGame,newRack,physicsFrame,predict,startShot,timeoutShot,evaluate,removePlayer,canPlace,freeSpot,computeGuide,legalFirst,lowestOnTable,
  getBall,nextAlive,aliveIds,runTests,targetsFor,groupOf,teamOf,groupLeft,BRV,BRN,BRSPOT};
})();
