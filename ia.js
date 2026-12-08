/* Sinuca Online — bots (IA de tacada) usados no 2D e no 3D. por Derivan
   A IA simula as tacadas candidatas no próprio motor do jogo e escolhe a melhor.
   Cada nível muda quantas tacadas ela testa e quanto erra na hora de bater. */
(function(){
'use strict';
const LEVELS={
  facil:     {name:'Fácil',      budget:8,   ang:2.6, pow:0.25, pick:4, place:false, safety:false, think:1300, def:120},
  medio:     {name:'Médio',      budget:28,  ang:1.0, pow:0.12, pick:2, place:true,  safety:true,  think:1200, def:220},
  dificil:   {name:'Difícil',    budget:80,  ang:0.35,pow:0.05, pick:1, place:true,  safety:true,  think:1100, def:320},
  impossivel:{name:'Impossível', budget:260, ang:0,   pow:0,    pick:1, place:true,  safety:true,  think:1000, def:400}
};
function gauss(){let u=0,v=0;while(!u)u=Math.random();while(!v)v=Math.random();return Math.sqrt(-2*Math.log(u))*Math.cos(2*Math.PI*v)}
function segDist(px,py,ax,ay,bx,by){const dx=bx-ax,dy=by-ay,l=dx*dx+dy*dy;let t=l?((px-ax)*dx+(py-ay)*dy)/l:0;t=Math.max(0,Math.min(1,t));return Math.hypot(px-ax-dx*t,py-ay-dy*t)}
function clear(balls,ax,ay,bx,by,skip,rad){for(const b of balls){if(b.in||skip.includes(b.n))continue;if(segDist(b.x,b.y,ax,ay,bx,by)<rad)return false}return true}
// boca da caçapa um pouco para dentro da mesa
function mouth(A,p){const cx=A.W/2,cy=A.H/2,dx=cx-p.x,dy=cy-p.y,l=Math.hypot(dx,dy);const k=p.r>24?16:10;return {x:p.x+dx/l*k,y:p.y+dy/l*k}}
// lista de tacadas diretas (bola alvo -> caçapa) a partir de uma posição da branca
function shotList(A,cx,cy,balls,targets){
  const R=A.R,out=[];
  for(const n of targets){const t=balls.find(b=>b.n===n&&!b.in);if(!t)continue;
    for(const p of A.POCKETS){const m=mouth(A,p),tx=m.x-t.x,ty=m.y-t.y,tl=Math.hypot(tx,ty);if(tl<1)continue;
      const ux=tx/tl,uy=ty/tl,gx=t.x-ux*2*R,gy=t.y-uy*2*R,vx=gx-cx,vy=gy-cy,vl=Math.hypot(vx,vy);if(vl<1)continue;
      const cos=(vx*ux+vy*uy)/vl;if(cos<0.18)continue;
      // bolas do lado da boca lateral só entram de frente
      if(p.r<=24&&Math.abs(uy)<0.45)continue;
      const c1=clear(balls,cx,cy,gx,gy,[0,n],2*R-0.6),c2=clear(balls,t.x,t.y,m.x,m.y,[0,n],2*R-0.6);
      const q=cos*cos*(c1&&c2?1:0.08)/(1+(vl+tl)/1100);
      out.push({ang:Math.atan2(vy,vx),q,t:n,p,dist:vl+tl,gx,gy,ux,uy})}}
  out.sort((a,b)=>b.q-a.q);return out}
function bestQ(A,cx,cy,balls,targets){const l=shotList(A,cx,cy,balls,targets);return l.length?l[0].q:0}
function powerFor(s){return Math.min(1,Math.max(0.28,0.22+s.dist/1500))}

/* Gera candidatas e simula. Devolve um "trabalho" que roda aos poucos (step) para não travar a tela. */
function plan(A,levelKey){
  const lv=LEVELS[levelKey]||LEVELS.medio,balls=A.balls(),cue=balls.find(b=>b.n===0),targets=A.targets();
  const cands=[];
  const add=(cx,cy,ang,power,spin,tag)=>cands.push({cx,cy,ang,power,spin:spin||{x:0,y:0},tag});
  if(A.isBreak()){
    const tgt=balls.filter(b=>!b.in&&b.n>0).sort((a,b)=>a.x-b.x)[0]||{x:A.W*0.75,y:A.H/2};
    let cx=cue.x,cy=cue.y;
    if(A.ballInHand()){for(const dy of [0,-60,60,-110,110]){const y=A.H/2+dy;if(A.canPlace(A.HEAD_X,y)){cx=A.HEAD_X;cy=y;break}}}
    const base=Math.atan2(tgt.y-cy,tgt.x-cx);
    for(let i=0;i<Math.min(lv.budget,14);i++)add(cx,cy,base+(i?(Math.random()-0.5)*0.03:0),0.88+Math.random()*0.12,{x:0,y:i%3===0?-0.2:0},'break');
  }else{
    // posições da branca (bola na mão)
    const spots=[{x:cue.x,y:cue.y}];
    if(A.ballInHand()){
      spots.length=0;
      if(lv.place){
        const all=[];for(const n of targets){const t=balls.find(b=>b.n===n&&!b.in);if(!t)continue;
          for(const p of A.POCKETS){const m=mouth(A,p),tx=m.x-t.x,ty=m.y-t.y,tl=Math.hypot(tx,ty);const ux=tx/tl,uy=ty/tl;
            if(!clear(balls,t.x,t.y,m.x,m.y,[0,n],2*A.R-0.6))continue;
            for(const d of [55,110,170]){for(const off of [0,0.18,-0.18]){const ca=Math.cos(off),sa=Math.sin(off),dx=ux*ca-uy*sa,dy=ux*sa+uy*ca;
              const x=t.x-ux*2*A.R-dx*d,y=t.y-uy*2*A.R-dy*d;if(A.canPlace(x,y))all.push({x,y,q:1/(1+tl/600)-Math.abs(off)*0.3})}}}}
        all.sort((a,b)=>b.q-a.q);for(const s of all.slice(0,Math.max(3,Math.round(lv.budget/12))))spots.push(s);
      }
      if(A.canPlace(cue.x,cue.y))spots.push({x:cue.x,y:cue.y});
      if(!spots.length)for(let k=0;k<30&&spots.length<3;k++){const x=40+Math.random()*(A.W-80),y=30+Math.random()*(A.H-60);if(A.canPlace(x,y))spots.push({x,y})}
    }
    const per=Math.max(4,Math.floor(lv.budget*0.75/Math.max(1,spots.length)));
    for(const sp of spots){const list=shotList(A,sp.x,sp.y,balls,targets);let k=0;
      for(const s of list){if(k>=per)break;const pw=powerFor(s);
        add(sp.x,sp.y,s.ang,pw,{x:0,y:0},'direta');k++;
        if(k<per){add(sp.x,sp.y,s.ang,Math.min(1,pw*1.35),{x:0,y:0.5},'segue');k++}
        if(k<per){add(sp.x,sp.y,s.ang,Math.min(1,pw*1.25),{x:0,y:-0.5},'puxa');k++}
        if(k<per&&s.q>0.15){add(sp.x,sp.y,s.ang,Math.min(1,pw*0.75),{x:0,y:0},'leve');k++}}
      // tacadas de defesa / tabela (ângulos espalhados)
      const extra=lv.safety?Math.max(4,Math.round(lv.budget*0.25/spots.length)):3;
      const tb=balls.filter(b=>!b.in&&targets.includes(b.n));
      if(lv.safety)for(const t of tb.slice(0,3)){const d=Math.hypot(t.x-sp.x,t.y-sp.y);if(d<1)continue;const base=Math.atan2(t.y-sp.y,t.x-sp.x),off=Math.asin(Math.min(1,(2*A.R*0.92)/d));
        for(const sg of [1,-1])add(sp.x,sp.y,base+sg*off,0.24+Math.random()*0.14,{x:0,y:-0.3},'defesa fina')} // toca de leve e deixa a branca longe
      for(let i=0;i<extra;i++){const t=tb[i%Math.max(1,tb.length)];let ang;
        if(t&&i%2===0){ang=Math.atan2(t.y-sp.y,t.x-sp.x)+(Math.random()-0.5)*0.12}else ang=Math.random()*Math.PI*2;
        add(sp.x,sp.y,ang,0.3+Math.random()*0.5,{x:0,y:0},'defesa')}}
  }
  // ordem: as candidatas boas primeiro, corta no orçamento
  const job={cands:cands.slice(0,lv.budget+12),i:0,results:[],lv,done:false,best:null};
  job.step=(ms)=>{const t0=performance.now();
    while(job.i<job.cands.length&&performance.now()-t0<ms){const c=job.cands[job.i++];
      const pw=Math.max(0.8,Math.pow(c.power,1.15)*A.MAXV);
      const r=A.sim(c.cx,c.cy,Math.cos(c.ang)*pw,Math.sin(c.ang)*pw,c.spin);
      c.score=score(A,r,lv);job.results.push(c)}
    if(job.i>=job.cands.length){job.done=true;job.results.sort((a,b)=>b.score-a.score);
      const top=job.results.slice(0,lv.pick);job.best=top[Math.floor(Math.random()*top.length)]||null;
      if(job.best){const b=Object.assign({},job.best);b.ang+=gauss()*lv.ang*Math.PI/180;b.power=Math.max(0.2,Math.min(1,b.power*(1+gauss()*lv.pow)));job.shot=b}}
    return job.done};
  return job;
}
function score(A,r,lv){const DW=(lv&&lv.def)||220;
  if(!r)return -1e5;
  if(r.win)return 10000;if(r.lose)return -10000;
  let s=0;
  if(r.rackOver)s+=4000;
  if(r.foul)s-=A.foulCost||500;
  if(r.cont){s+=300+(r.potted||1)*40;s+=260*bestQ(A,r.cue.x,r.cue.y,r.balls,r.myTargets||[])}
  else if(!r.foul){s+=(r.potted||0)*30;s-=DW*bestQ(A,r.cue.x,r.cue.y,r.balls,r.oppTargets||[])}
  else s-=150*bestQ(A,r.cue.x,r.cue.y,r.balls,r.oppTargets||[]);
  return s;
}
const NAMES=['Zé Taco','Tonho','Biu','Neguinho da Sinuca','Raimundo','Chico Bola','Dona Lurdes','Seu Lunga','Cabeça','Galego'];
window.SinucaIA={LEVELS,plan,gauss,NAMES,shotList};
})();
