/* ================= BOTS (3D) ================= */
const BOTS={};let botPoseT=0;
function isBot(id){return !!(S&&S.bots&&S.bots[id])}
function botAct(id,m){m.from=id;if(online)netSend(m);onNet(m,null,true)}
function adapter3d(id){const st0=C.S;
  const lowest=st=>{if(st.mode==='8'||st.mode==='br')return C.targetsFor(id);let m=99;for(const b of st.balls)if(!b.in&&b.n>0&&b.n<m)m=b.n;return m===99?[]:[m]};
  return {W:C.W,H:C.H,R:C.R,POCKETS:C.POCKETS,MAXV:C.MAXV,HEAD_X:C.HEAD_X,foulCost:900,
    balls:()=>st0.balls.map(b=>({n:b.n,x:b.x,y:b.y,in:b.in})),targets:()=>lowest(st0),isBreak:()=>st0.isBreak,ballInHand:()=>st0.ballInHand,
    canPlace:(x,y)=>C.canPlace(x,y,st0.kitchen),
    sim(cx,cy,vx,vy,sp){const saved=C.S,hk={...C.hooks};C.hooks.pocket=C.hooks.ball=C.hooks.rail=null;
      try{C.setState(JSON.parse(JSON.stringify(saved)));C.startShot(cx,cy,vx,vy,sp,true,tableObstacles());let f=0;while(C.physicsFrame()&&f<4000)f++;
        const pk=C.shot.pocketed.length,r=C.evaluate(),st=C.S,cue=st.balls.find(b=>b.n===0);const my=C.teamOf(id);
        let mt=lowest(st),ot=mt;if(st.mode==='8'){mt=C.targetsFor(id);const opp=st.order.find(o=>C.teamOf(o)!==my);ot=opp?C.targetsFor(opp):mt}
        return {foul:r.foul,cont:r.cont,rackOver:r.rackOver&&!r.foul,win:!!(st.over&&st.mode==='8'&&st.teamWinner===my),lose:!!(st.over&&st.mode==='8'&&st.teamWinner!==my),potted:pk,cue:{x:cue.x,y:cue.y},
          balls:st.balls.map(b=>({n:b.n,x:b.x,y:b.y,in:b.in})),myTargets:mt,oppTargets:ot}}
      catch(e){return null}finally{C.setState(saved);C.clearShot();Object.assign(C.hooks,hk)}}}}
const BOT_SPOTS=[[-3.2,-2.6],[-2.2,-2.9],[3.6,-2.9],[4.0,-1.0],[3.2,2.6],[-3.4,2.4],[0,2.9],[1.6,3.9],[-1.5,-2.4],[2.4,-2.4],[-4.0,0.5],[0.0,-2.8]];
function botInit(id,i){const a=i*1.7+1.2;BOTS[id]={x:Math.cos(a)*2.4,z:Math.sin(a)*1.9,yaw:0,goal:null,mode:'walk',aim:0,pull:0,wait:2+Math.random()*4,emoteT:8+Math.random()*12,throwT:25+Math.random()*30,job:null}}
function botWalk(B,tx,tz,dt,sp){const dx=tx-B.x,dz=tz-B.z,d=Math.hypot(dx,dz);if(d<0.12)return true;
  let mx=dx/d,mz=dz/d;const ex=OUT_L+0.35,ez=OUT_W+0.35;
  let blocked=false;for(let k=1;k<=10;k++){const px=B.x+dx*k/10,pz=B.z+dz*k/10;if(Math.abs(px)<OUT_L+0.05&&Math.abs(pz)<OUT_W+0.05){blocked=true;break}} /* só contorna se o caminho reto cruza a mesa */
  if(blocked){ // contorna a mesa
    const ang=Math.atan2(B.z/ez,B.x/ex),tg=Math.atan2(tz/ez,tx/ex);let da=Math.atan2(Math.sin(tg-ang),Math.cos(tg-ang));const s=da>=0?1:-1;
    const a2=ang+s*0.35,ca=Math.cos(a2),sa=Math.sin(a2),k=1/Math.max(Math.abs(ca)/(ex+0.2),Math.abs(sa)/(ez+0.2));const px=ca*k,pz=sa*k;/* contorno retangular: a elipse cortava as quinas */const qx=px-B.x,qz=pz-B.z,ql=Math.hypot(qx,qz)||1;mx=qx/ql;mz=qz/ql}
  B.x+=mx*sp*Math.min(dt,d/sp);B.z+=mz*sp*Math.min(dt,d/sp);
  {const L=OUT_L+0.12,Wd=OUT_W+0.12;if(Math.abs(B.x)<L&&Math.abs(B.z)<Wd){if(L-Math.abs(B.x)<Wd-Math.abs(B.z))B.x=Math.sign(B.x||1)*L;else B.z=Math.sign(B.z||1)*Wd}} /* nunca entra na mesa */let dy=Math.atan2(mx,mz)+Math.PI-B.yaw;dy=Math.atan2(Math.sin(dy),Math.cos(dy));B.yaw+=dy*Math.min(1,dt*8);B.spd=sp;return false}
function botsTick(dt,now){
  if(!S||!S.bots||!inGame||(online&&!isHost)||typeof SinucaIA==='undefined'||RP.play)return;
  let i=0;
  for(const id of S.order){if(!isBot(id))continue;i++;const p=S.players[id];if(!BOTS[id])botInit(id,i);const B=BOTS[id];B.spd=0;
    const av=avatars[id];
    if(!p.alive||p.left){B.mode='walk';continue}
    const myTurn=S.turn===id&&!S.over&&!moving&&!rqCur&&!rq.length;
    if(myTurn){
      const key=S.turn+'|'+S.shotNo+'|'+S.rackNo;
      if(!B.job||B.job.key!==key){B.job=SinucaIA.plan(adapter3d(id),S.bots[id]);B.job.key=key;B.job.t0=now;B.mode='walk';B.pull=0}
      const J=B.job;
      if(!J.done){J.step(14)}
      else{let sh=J.shot;const c=C.getBall(0);
        if(!sh)sh=J.shot={cx:c.x,cy:c.y,ang:Math.random()*Math.PI*2,power:0.5,spin:{x:0,y:0}};
        if(S.ballInHand&&!J.placed){J.placed=true;c.in=false;c.x=sh.cx;c.y=sh.cy;botAct(id,{t:'place',x:c.x,y:c.y})}
        const w=t2w(sh.cx,sh.cy),dx=Math.cos(sh.ang),dz=Math.sin(sh.ang),spot=stanceSpot(w,dx,dz);
        if(!J.there){if(botWalk(B,spot.x,spot.z,dt,1.9)){J.there=true;J.tAt=now}}
        else{B.mode='stance';B.aim=sh.ang;B.yaw=Math.atan2(dx,dz)+Math.PI;const lv=SinucaIA.LEVELS[S.bots[id]],T=lv.think,el=now-J.tAt;
          B.pull=el<T*0.5?0:Math.min(1,(el-T*0.5)/(T*0.35))*sh.power*0.8;
          if(el>T){const v=Math.max(0.8,Math.pow(sh.power,1.15)*C.MAXV),vx=Math.cos(sh.ang)*v,vy=Math.sin(sh.ang)*v,obs=tableObstacles();
            if(online)netSend({t:'shot',from:id,cx:c.x,cy:c.y,vx,vy,spin:sh.spin,obs});
            const brk=S.isBreak&&sh.power>0.55;C.setState(S);C.startShot(c.x,c.y,vx,vy,sh.spin,true,obs);moving=true;
            if(S.meme&&Math.random()<0.35){B.gunT=now+1200;sfx('bang',16);playAnim(id,'shoot')}else sfx(brk&&sndBuf.abertura?'abertura':'cue',v); // modo meme: o robô às vezes taca no tiro
            B.mode='walk';B.pull=0;B.job=null;B.after=now}}}
    }else{
      if(B.mode==='stance'){B.mode='walk';B.pull=0}
      B.wait-=dt;
      if(B.goal){if(botWalk(B,B.goal[0],B.goal[1],dt,1.3)){B.goal=null;B.wait=3+Math.random()*6}}
      else if(B.wait<=0){const s=BOT_SPOTS[Math.floor(Math.random()*BOT_SPOTS.length)];B.goal=[s[0]+(Math.random()-.5)*0.6,s[1]+(Math.random()-.5)*0.6]}
      else if(S.turn&&S.turn!==id&&!moving){const w=cueW();let dy=Math.atan2(w.x-B.x,w.z-B.z)+Math.PI-B.yaw;dy=Math.atan2(Math.sin(dy),Math.cos(dy));B.yaw+=dy*Math.min(1,dt*3)} // olha a jogada
      B.emoteT-=dt;if(B.emoteT<=0&&!B.goal){B.emoteT=10+Math.random()*18;const E=['aplaudir','mao','joinha','beber','rir','dancar','dancar2','provocar','conversar','pose','pose2','dedo'];botAct(id,{t:'emote',kind:E[Math.floor(Math.random()*E.length)]})}
      B.throwT-=dt;if(B.throwT<=0){B.throwT=30+Math.random()*40;
        let best=null,bd=3;for(const pid in props){const pr=props[pid];if(pr.holder||pr.broken||!pr.resting)continue;const d=Math.hypot(pr.p.x-B.x,pr.p.z-B.z);if(d<bd){bd=d;best=pr}}
        if(best&&!moving){const a=B.yaw+Math.PI+(Math.random()-.5)*1.2,sp=3+Math.random()*3;
          botAct(id,{t:'throw',id:best.id,p:[best.p.x,best.p.y+0.3,best.p.z],v:[Math.sin(a)*sp,2.5+Math.random()*2,Math.cos(a)*sp],s:[Math.random()*10,Math.random()*10,Math.random()*10]});botAct(id,{t:'anim',kind:'throw'})}}
    }
  }
  // não encosta nos outros (nem em você): empurra para o lado
  for(const id in BOTS){if(!isBot(id))continue;const B=BOTS[id];if(B.mode==='stance'||B.job||S.turn===id)continue;
    for(const oid in avatars){if(oid===id)continue;const o=oid===myId?me:(BOTS[oid]||avatars[oid]);const dx=B.x-o.x,dz=B.z-o.z,d=Math.hypot(dx,dz);
      const R=oid===myId?0.75:0.6,f=oid===myId?1:0.5;if(d<R&&d>1e-4){const k=(R-d)/d;B.x+=dx*k*f;B.z+=dz*k*f}else if(d<=1e-4){B.x+=0.3}}
    {const dx=B.x-camera.position.x,dz=B.z-camera.position.z,d=Math.hypot(dx,dz);if(d<0.7&&d>1e-4&&camera.position.y<2.2){const k=(0.7-d)/d;B.x+=dx*k;B.z+=dz*k}}
    {const L=OUT_L+0.12,Wd=OUT_W+0.12;if(Math.abs(B.x)<L&&Math.abs(B.z)<Wd){if(L-Math.abs(B.x)<Wd-Math.abs(B.z))B.x=Math.sign(B.x||1)*L;else B.z=Math.sign(B.z||1)*Wd}}}
  if(now-botPoseT>90){botPoseT=now;for(const id in BOTS){if(!isBot(id))continue;const B=BOTS[id];
    botAct(id,{t:'pose',x:+B.x.toFixed(3),z:+B.z.toFixed(3),yaw:+B.yaw.toFixed(3),pitch:0,mode:B.mode,aim:B.aim,pull:B.pull||0,darts:false,gun:(typeof rqCur!=='undefined'&&rqCur&&rqCur.id===id)?'self':(B.gunT>performance.now()?'aim':''),cards:''})}}
}
function botReact(ev){ // reage a acontecimentos (roleta)
  if(!S||!S.bots||(online&&!isHost))return;
  for(const id in S.bots){if(!S.players[id]||!S.players[id].alive||id===ev.id)continue;if(Math.random()<0.45)botAct(id,{t:'emote',kind:ev.bang?(Math.random()<0.5?'rir':'provocar'):(Math.random()<0.5?'aplaudir':'rir')})}}

