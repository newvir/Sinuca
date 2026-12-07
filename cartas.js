/* Cartas do bar: Texas Hold'em (contra bots de nível intermediário) e 21 (Blackjack).
   Motor sem interface: a interface 3D fica no sinuca3d.html. por Derivan
   Carta = número 0..51  ->  valor = c % 13 (0 = 2 ... 12 = Ás), naipe = floor(c / 13) (0 ♠, 1 ♥, 2 ♦, 3 ♣) */
(function(root){
'use strict';
const RANKS=['2','3','4','5','6','7','8','9','10','J','Q','K','A'];
const SUITS=['♠','♥','♦','♣'];
const RANK_NAMES=['2','3','4','5','6','7','8','9','10','valete','dama','rei','ás'];
const RANK_PLURAL=['2','3','4','5','6','7','8','9','10','valetes','damas','reis','ases'];
const HAND_NAMES=['Carta alta','Par','Dois pares','Trinca','Sequência','Flush','Full house','Quadra','Straight flush','Royal flush'];
const rankOf=c=>c%13, suitOf=c=>(c/13)|0;
const cardTxt=c=>RANKS[rankOf(c)]+SUITS[suitOf(c)];
const isRed=c=>suitOf(c)===1||suitOf(c)===2;

/* ---------- baralho / aleatoriedade ---------- */
function makeRng(seed){ // mulberry32: permite testes repetíveis
  if(seed==null)return Math.random;
  let a=seed>>>0;return function(){a=(a+0x6D2B79F5)>>>0;let t=a;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return((t^(t>>>14))>>>0)/4294967296};
}
function shuffled(n,rng){const a=[];for(let i=0;i<n;i++)a.push(i%52);for(let i=a.length-1;i>0;i--){const j=Math.floor(rng()*(i+1));const t=a[i];a[i]=a[j];a[j]=t}return a}

/* ---------- avaliação de mãos (5 a 7 cartas) ---------- */
const B13=[371293,28561,2197,169,13,1];
function pack(cat,ks){let v=cat*B13[0];for(let i=0;i<ks.length&&i<5;i++)v+=ks[i]*B13[i+1];return v}
function straightHigh(mask){ // maior carta da sequência (3 = sequência até o 5, com Ás baixo), -1 se não houver
  for(let hi=12;hi>=3;hi--){let ok=true;for(let k=0;k<5;k++){const r=hi-k;if(r<0){if(!(mask&(1<<12))){ok=false;break}}else if(!(mask&(1<<r))){ok=false;break}}if(ok)return hi}
  return -1;
}
function topRanks(mask,n,skip){const out=[];for(let r=12;r>=0&&out.length<n;r--)if(mask&(1<<r)&&!(skip&&skip.includes(r)))out.push(r);return out}
function evalHand(cs){
  const rc=new Array(13).fill(0),sc=[0,0,0,0],sm=[0,0,0,0];let mask=0;
  for(const c of cs){const r=c%13,s=(c/13)|0;rc[r]++;sc[s]++;sm[s]|=1<<r;mask|=1<<r}
  let fs=-1;for(let s=0;s<4;s++)if(sc[s]>=5)fs=s;
  if(fs>=0){const st=straightHigh(sm[fs]);if(st>=0)return pack(8,[st])}
  const quads=[],trips=[],pairs=[];
  for(let r=12;r>=0;r--){if(rc[r]===4)quads.push(r);else if(rc[r]===3)trips.push(r);else if(rc[r]===2)pairs.push(r)}
  if(quads.length){const q=quads[0];return pack(7,[q,topRanks(mask,1,[q])[0]])}
  if(trips.length&&(trips.length>1||pairs.length)){const t=trips[0];const p=Math.max(trips[1]!=null?trips[1]:-1,pairs[0]!=null?pairs[0]:-1);return pack(6,[t,p])}
  if(fs>=0)return pack(5,topRanks(sm[fs],5));
  const st=straightHigh(mask);if(st>=0)return pack(4,[st]);
  if(trips.length){const t=trips[0];return pack(3,[t].concat(topRanks(mask,2,[t])))}
  if(pairs.length>=2){const p0=pairs[0],p1=pairs[1];return pack(2,[p0,p1].concat(topRanks(mask,1,[p0,p1])))}
  if(pairs.length){const p=pairs[0];return pack(1,[p].concat(topRanks(mask,3,[p])))}
  return pack(0,topRanks(mask,5));
}
function handCat(score){return Math.floor(score/B13[0])}
function handName(score){
  const cat=handCat(score),k1=Math.floor(score/B13[1])%13,k2=Math.floor(score/B13[2])%13;
  switch(cat){
    case 8:return k1===12?HAND_NAMES[9]:HAND_NAMES[8]+' até '+RANK_NAMES[k1];
    case 7:return 'Quadra de '+RANK_PLURAL[k1];
    case 6:return 'Full house ('+RANK_PLURAL[k1]+' com '+RANK_PLURAL[k2]+')';
    case 5:return 'Flush';
    case 4:return 'Sequência até '+RANK_NAMES[k1];
    case 3:return 'Trinca de '+RANK_PLURAL[k1];
    case 2:return 'Dois pares ('+RANK_PLURAL[k1]+' e '+RANK_PLURAL[k2]+')';
    case 1:return 'Par de '+RANK_PLURAL[k1];
    default:return 'Carta alta '+RANK_NAMES[k1];
  }
}
/* chance de vencer (empate conta meio) contra nOpp mãos aleatórias, por Monte Carlo */
function equity(hole,board,nOpp,iters,rng){
  rng=rng||Math.random;nOpp=Math.max(1,nOpp);iters=iters||300;
  const used=new Set(hole.concat(board)),rest=[];for(let c=0;c<52;c++)if(!used.has(c))rest.push(c);
  const need=5-board.length;let win=0;const deck=rest.slice();
  for(let it=0;it<iters;it++){
    const take=need+nOpp*2;for(let i=0;i<take;i++){const j=i+Math.floor(rng()*(deck.length-i));const t=deck[i];deck[i]=deck[j];deck[j]=t}
    const b=board.concat(deck.slice(0,need));const me=evalHand(hole.concat(b));let best=0,ties=0,lost=false;
    for(let o=0;o<nOpp;o++){const v=evalHand([deck[need+o*2],deck[need+o*2+1]].concat(b));if(v>me){lost=true;break}if(v===me)ties++}
    if(!lost)win+=ties?1/(ties+1):1;
  }
  return win/iters;
}

/* ================= POKER (Texas Hold'em, sem limite) ================= */
const BOT_NAMES=[['Zé do Bar',{tight:0.55,aggr:0.35,bluff:0.06}],['Dona Cida',{tight:0.75,aggr:0.25,bluff:0.03}],['Tião Blefe',{tight:0.35,aggr:0.7,bluff:0.16}],['Neide',{tight:0.5,aggr:0.5,bluff:0.08}],['Juvenal',{tight:0.65,aggr:0.55,bluff:0.07}]];
const STREETS=['pre','flop','turn','river'];
const STREET_NAMES={pre:'Pré-flop',flop:'Flop',turn:'Turn',river:'River',show:'Showdown',done:'Fim da mão'};

class Poker{
  constructor(opt){
    opt=opt||{};this.rng=makeRng(opt.seed);this.sb=opt.sb||10;this.bb=opt.bb||20;this.botStack=opt.botStack||1000;
    const nb=Math.min(5,Math.max(1,opt.bots||3));
    this.seats=[{name:opt.name||'Você',human:true,stack:opt.buyIn||1000}];
    for(let i=0;i<nb;i++)this.seats.push({name:BOT_NAMES[i][0],human:false,persona:BOT_NAMES[i][1],stack:this.botStack});
    for(const s of this.seats)Object.assign(s,{cards:[],bet:0,total:0,folded:true,allin:false,acted:false,last:'',won:0,shown:false,sitout:false});
    this.dealer=Math.floor(this.rng()*this.seats.length);this.board=[];this.street='done';this.handNo=0;this.log=[];this.toAct=-1;this.results=null;
    this.events=[];
  }
  say(t){this.log.push(t);if(this.log.length>60)this.log.shift();this.events.push({type:'log',text:t})}
  activeIdx(){return this.seats.map((s,i)=>i).filter(i=>!this.seats[i].sitout&&this.seats[i].stack>0)}
  nextIdx(i,pred){const n=this.seats.length;for(let k=1;k<=n;k++){const j=(i+k)%n;if(pred(this.seats[j],j))return j}return -1}
  inHand(s){return !s.folded&&!s.sitout}
  canStart(){return this.seats[0].stack>0&&!this.seats[0].sitout}
  newHand(){
    // bots quebrados recompram
    for(const s of this.seats)if(!s.human&&s.stack<this.bb*2){s.stack+=this.botStack;this.say(s.name+' recomprou '+this.botStack+' fichas.')}
    const act=this.activeIdx();if(act.length<2||!this.canStart())return false;
    this.handNo++;this.board=[];this.results=null;this.deck=shuffled(52,this.rng);this.pot=0;
    for(const s of this.seats){s.cards=[];s.bet=0;s.total=0;s.acted=false;s.allin=false;s.last='';s.won=0;s.shown=false;s.folded=s.sitout||s.stack<=0}
    this.dealer=this.nextIdx(this.dealer,s=>!s.folded);
    const live=s=>!s.folded;
    let sbI,bbI;
    if(act.length===2){sbI=this.dealer;bbI=this.nextIdx(this.dealer,live)}else{sbI=this.nextIdx(this.dealer,live);bbI=this.nextIdx(sbI,live)}
    this.say('— Mão #'+this.handNo+' · dealer: '+this.seats[this.dealer].name+' —');
    this.put(sbI,Math.min(this.sb,this.seats[sbI].stack));this.seats[sbI].last='SB';
    this.put(bbI,Math.min(this.bb,this.seats[bbI].stack));this.seats[bbI].last='BB';
    this.sbI=sbI;this.bbI=bbI;
    for(let r=0;r<2;r++){let i=sbI;for(let k=0;k<this.seats.length;k++){const s=this.seats[i];if(!s.folded)s.cards.push(this.deck.pop());i=(i+1)%this.seats.length}}
    this.street='pre';this.curBet=this.bb;this.minRaise=this.bb;this.lastRaiser=bbI;
    this.toAct=this.nextIdx(bbI,s=>!s.folded&&!s.allin);
    this.events.push({type:'deal'});
    if(this.roundDone())this.endRound();
    return true;
  }
  put(i,amt){const s=this.seats[i];amt=Math.max(0,Math.min(amt,s.stack));s.stack-=amt;s.bet+=amt;s.total+=amt;this.pot+=amt;if(s.stack===0&&!s.folded)s.allin=true;return amt}
  legal(i){
    const s=this.seats[i];if(i!==this.toAct||!s||s.folded||s.allin)return null;
    const call=Math.min(this.curBet-s.bet,s.stack);
    const minTo=Math.min(this.curBet+this.minRaise,s.bet+s.stack),maxTo=s.bet+s.stack;
    // reabertura: quem já agiu e só sofreu um all-in curto não pode aumentar
    const canRaise=s.stack>call&&(!s.acted||this.curBet-s.bet>=this.minRaise||this.curBet===0);
    return {canCheck:call===0,call,minTo,maxTo,canRaise,pot:this.pot};
  }
  act(i,action,amount){
    const L=this.legal(i);if(!L)return false;const s=this.seats[i];
    if(action==='allin'){action=(s.bet+s.stack>this.curBet&&L.canRaise)?'raise':'call';amount=s.bet+s.stack}
    if(action==='check'&&!L.canCheck)action='call';
    if(action==='call'&&L.canCheck)action='check';
    if(action==='raise'&&!L.canRaise)action=L.canCheck?'check':'call';
    switch(action){
      case 'fold':s.folded=true;s.last='Desistiu';this.say(s.name+' desiste.');break;
      case 'check':s.last='Mesa';this.say(s.name+' passa.');break;
      case 'call':{const a=this.put(i,L.call);s.last=s.allin?'All-in':'Pagou';this.say(s.name+(s.allin?' paga '+a+' (all-in).':' paga '+a+'.'));break}
      case 'raise':{let to=Math.round(amount);to=Math.max(L.minTo,Math.min(L.maxTo,to));
        const raiseBy=to-this.curBet;const wasBet=this.curBet===0;
        this.put(i,to-s.bet);
        if(raiseBy>=this.minRaise){this.minRaise=raiseBy;for(const o of this.seats)if(o!==s)o.acted=false}
        if(to>this.curBet){this.curBet=to;this.lastRaiser=i}
        s.last=s.allin?'All-in':(wasBet?'Apostou':'Aumentou');
        this.say(s.name+(s.allin?' vai all-in com '+to+'.':wasBet?' aposta '+to+'.':' aumenta para '+to+'.'));
        for(const o of this.seats)if(o!==s&&!o.folded&&!o.allin&&o.bet<this.curBet)o.acted=false;
        break}
      default:return false;
    }
    s.acted=true;this.events.push({type:'act',seat:i,action,last:s.last});
    this.advance();return true;
  }
  live(){return this.seats.filter(s=>!s.folded)}
  roundDone(){
    const live=this.live();if(live.length<=1)return true;
    const canAct=live.filter(s=>!s.allin);
    if(canAct.length===0)return true;
    if(canAct.length===1&&canAct[0].bet>=this.curBet&&(canAct[0].acted||this.curBet===0||canAct[0].bet>=Math.max(...live.map(x=>x.bet))))return true;
    return canAct.every(s=>s.acted&&s.bet===this.curBet);
  }
  advance(){
    if(this.live().length<=1){this.finish();return}
    if(this.roundDone()){this.endRound();return}
    this.toAct=this.nextIdx(this.toAct,s=>!s.folded&&!s.allin&&!(s.acted&&s.bet===this.curBet));
    if(this.toAct<0)this.endRound();
  }
  endRound(){
    if(this.live().length<=1){this.finish();return}
    for(const s of this.seats){s.bet=0;s.acted=false;if(!s.folded&&!s.allin&&s.last!=='Desistiu')s.last=''}
    this.curBet=0;this.minRaise=this.bb;
    const si=STREETS.indexOf(this.street);
    if(si>=3){this.finish();return}
    this.street=STREETS[si+1];
    this.deck.pop(); // carta queimada
    const n=this.street==='flop'?3:1;for(let k=0;k<n;k++)this.board.push(this.deck.pop());
    this.say(STREET_NAMES[this.street]+': '+this.board.map(cardTxt).join(' '));
    this.events.push({type:'street',street:this.street});
    const canAct=this.live().filter(s=>!s.allin);
    if(canAct.length<=1){this.toAct=-1;this.endRound();return} // todo mundo all-in: corre o board
    this.toAct=this.nextIdx(this.dealer,s=>!s.folded&&!s.allin);
  }
  finish(){
    this.toAct=-1;
    // devolve aposta não paga
    const tot=this.seats.map(s=>s.total),mx=Math.max(...tot),cnt=tot.filter(t=>t===mx).length;
    if(cnt===1){const i=tot.indexOf(mx),second=Math.max(...tot.filter((t,k)=>k!==i));const back=mx-second;
      if(back>0){this.seats[i].stack+=back;this.seats[i].total-=back;this.pot-=back}}
    const live=this.live();const res={pots:[],winners:{},showdown:live.length>1};
    if(live.length===1){const w=live[0];w.stack+=this.pot;w.won=this.pot;res.pots.push({amount:this.pot,winners:[this.seats.indexOf(w)],hand:''});
      this.say(w.name+' leva '+this.pot+' fichas.');}
    else{
      while(this.board.length<5)this.board.push(this.deck.pop());
      const score=this.seats.map(s=>s.folded?-1:evalHand(s.cards.concat(this.board)));
      for(const s of live)s.shown=true;
      const levels=[...new Set(live.map(s=>s.total))].sort((a,b)=>a-b);let prev=0;
      for(const L of levels){
        let amt=0;for(const s of this.seats)amt+=Math.max(0,Math.min(s.total,L)-prev);
        const elig=this.seats.map((s,i)=>i).filter(i=>!this.seats[i].folded&&this.seats[i].total>=L);
        prev=L;if(amt<=0)continue;
        const best=Math.max(...elig.map(i=>score[i]));const ws=elig.filter(i=>score[i]===best);
        // fichas ímpares para o primeiro à esquerda do dealer
        ws.sort((a,b)=>((a-this.dealer-1+this.seats.length)%this.seats.length)-((b-this.dealer-1+this.seats.length)%this.seats.length));
        const each=Math.floor(amt/ws.length);let rem=amt-each*ws.length;
        for(const i of ws){const g=each+(rem>0?1:0);if(rem>0)rem--;this.seats[i].stack+=g;this.seats[i].won+=g}
        res.pots.push({amount:amt,winners:ws,hand:handName(best)});
      }
      for(const s of live)this.say(s.name+' mostra '+s.cards.map(cardTxt).join(' ')+' — '+handName(score[this.seats.indexOf(s)]));
      res.pots.forEach((p,k)=>this.say((res.pots.length>1?(k===0?'Pote principal':'Pote lateral '+k)+': ':'')+p.winners.map(i=>this.seats[i].name).join(' e ')+' leva '+p.amount+(p.hand?' com '+p.hand:'')+'.'));
      res.scores=score;
    }
    this.seats.forEach((s,i)=>{if(s.won)res.winners[i]=s.won});
    this.pot=0;this.street='done';this.results=res;this.events.push({type:'end',res});
  }
  /* ---------- bot de nível intermediário ---------- */
  botDecide(i){
    const s=this.seats[i],L=this.legal(i);if(!L)return null;const p=s.persona||{tight:0.5,aggr:0.5,bluff:0.06},r=this.rng;
    const opp=this.live().length-1;
    const eq=equity(s.cards,this.board,opp,this.street==='pre'?220:320,r);
    const pot=this.pot,toCall=L.call,odds=toCall/(pot+toCall||1);
    const lateness=this.street!=='pre'&&i===this.dealer?0.03:0; // agir por último vale um pouco mais
    const fair=1/(opp+1);const strength=eq+lateness+(r()-0.5)*0.06;
    const rel=strength/fair; // >1 = melhor que a média da mesa
    const size=f=>{const to=Math.round((this.curBet+Math.max(this.minRaise,(pot+toCall)*f))/5)*5;return Math.max(L.minTo,Math.min(L.maxTo,to))};
    const lateStreet=this.street==='turn'||this.street==='river';
    if(toCall===0){
      if(rel>1.55-p.aggr*0.25&&L.canRaise){const f=rel>2.2?0.75+r()*0.35:0.45+r()*0.3;return {action:'raise',amount:size(f)}}
      if(L.canRaise&&r()<p.bluff*(lateStreet?1.6:1)*(opp<=2?1.4:0.7)){return {action:'raise',amount:size(0.5+r()*0.25)}}
      return {action:'check'};
    }
    const stackCommit=toCall/(s.stack+s.bet);
    if(rel>2.0+p.tight*0.3&&L.canRaise&&r()<0.45+p.aggr*0.45){const f=rel>2.7?0.9+r()*0.6:0.6+r()*0.4;return {action:'raise',amount:size(f)}}
    const margin=0.02+p.tight*0.07+(stackCommit>0.5?0.08:0);
    if(strength>odds+margin)return {action:'call'};
    if(this.street==='pre'&&toCall<=this.bb&&eq>fair*0.8)return {action:'call'};
    if(L.canRaise&&toCall<pot*0.4&&stackCommit<0.25&&r()<p.bluff*0.6)return {action:'raise',amount:size(0.8)};
    return {action:'fold'};
  }
  botStep(){if(this.toAct<0)return false;const s=this.seats[this.toAct];if(s.human)return false;const d=this.botDecide(this.toAct);if(!d)return false;return this.act(this.toAct,d.action,d.amount)}
  humanTurn(){return this.toAct===0}
  view(){ // estado pronto para a interface
    return {street:this.street,board:this.board.slice(),pot:this.pot+(this.street==='done'?0:0),dealer:this.dealer,toAct:this.toAct,handNo:this.handNo,curBet:this.curBet,
      seats:this.seats.map((s,i)=>({name:s.name,human:s.human,stack:s.stack,bet:s.bet,total:s.total,folded:s.folded,allin:s.allin,last:s.last,won:s.won,
        cards:(s.human||s.shown)?s.cards.slice():s.cards.map(()=>-1),inHand:s.cards.length>0&&!s.folded,sb:i===this.sbI,bb:i===this.bbI})),
      legal:this.legal(0),results:this.results};
  }
}

/* ================= 21 (Blackjack) ================= */
// 6 baralhos, dealer para em 17 (S17), blackjack paga 3:2, dobrar com 2 cartas, 1 divisão (ases recebem 1 carta).
const bjVal=c=>{const r=rankOf(c);return r===12?11:r>=8?10:r+2};
function bjTotal(cards){let t=0,aces=0;for(const c of cards){const v=bjVal(c);t+=v;if(v===11)aces++}while(t>21&&aces){t-=10;aces--}return {total:t,soft:aces>0}}
const isBJ=cards=>cards.length===2&&bjTotal(cards).total===21;
class Blackjack{
  constructor(opt){opt=opt||{};this.rng=makeRng(opt.seed);this.decks=opt.decks||6;this.shoe=[];this.phase='bet';this.hands=[];this.dealerCards=[];this.active=0;this.msg='';this.lastBet=opt.bet||50;this.events=[];this.reshuffle()}
  reshuffle(){this.shoe=shuffled(52*this.decks,this.rng);this.cut=Math.floor(this.shoe.length*0.25);this.events.push({type:'shuffle'})}
  draw(){if(this.shoe.length<=1)this.reshuffle();return this.shoe.pop()}
  // banca: objeto {get(),add(n)} da interface. Retorna false se não pôde apostar.
  deal(bet,bank){
    if(this.phase!=='bet'&&this.phase!=='done')return false;bet=Math.floor(bet);if(!(bet>0)||bank.get()<bet)return false;
    if(this.shoe.length<this.cut)this.reshuffle();
    bank.add(-bet);this.lastBet=bet;this.bank=bank;
    this.hands=[{cards:[],bet,done:false,doubled:false,split:false,result:'',payout:0}];this.dealerCards=[];this.active=0;this.msg='';this.hole=true;
    const h=this.hands[0];h.cards.push(this.draw());this.dealerCards.push(this.draw());h.cards.push(this.draw());this.dealerCards.push(this.draw());
    this.phase='play';this.events.push({type:'deal'});
    const up=bjVal(this.dealerCards[0]);
    const dBJ=isBJ(this.dealerCards),pBJ=isBJ(h.cards);
    if(pBJ||((up===11||up===10)&&dBJ)){this.hole=false;this.settle();return true}
    return true;
  }
  cur(){return this.hands[this.active]}
  can(){if(this.phase!=='play')return {};const h=this.cur(),b=this.bank?this.bank.get():0;
    return {hit:true,stand:true,double:h.cards.length===2&&!h.splitAces&&b>=h.bet,
      split:this.hands.length===1&&h.cards.length===2&&rankOf(h.cards[0])===rankOf(h.cards[1])&&b>=h.bet}}
  hit(){if(this.phase!=='play')return false;const h=this.cur();h.cards.push(this.draw());const t=bjTotal(h.cards).total;
    this.events.push({type:'card'});if(t>=21)this.nextHand();return true}
  stand(){if(this.phase!=='play')return false;this.nextHand();return true}
  double(){const c=this.can();if(!c.double)return false;const h=this.cur();this.bank.add(-h.bet);h.bet*=2;h.doubled=true;h.cards.push(this.draw());this.events.push({type:'card'});this.nextHand();return true}
  split(){const c=this.can();if(!c.split)return false;const h=this.cur();this.bank.add(-h.bet);
    const aces=rankOf(h.cards[0])===12;const h2={cards:[h.cards.pop()],bet:h.bet,done:false,doubled:false,split:true,splitAces:aces,result:'',payout:0};
    h.split=true;h.splitAces=aces;h.cards.push(this.draw());h2.cards.push(this.draw());this.hands.push(h2);this.events.push({type:'card'});
    if(aces){this.active=this.hands.length-1;this.nextHand()}else if(bjTotal(h.cards).total>=21)this.nextHand();
    return true}
  nextHand(){this.cur().done=true;
    if(this.active<this.hands.length-1){this.active++;const h=this.cur();if(h.splitAces||bjTotal(h.cards).total>=21)return this.nextHand();return}
    this.phase='dealer';this.hole=false;
    if(this.hands.every(h=>bjTotal(h.cards).total>21)){this.settle();return}
  }
  dealerStep(){ // a interface chama com atraso para animar; retorna true enquanto o dealer compra
    if(this.phase!=='dealer')return false;const t=bjTotal(this.dealerCards).total;
    if(t<17){this.dealerCards.push(this.draw());this.events.push({type:'card'});return true}
    this.settle();return false}
  settle(){
    this.hole=false;const d=bjTotal(this.dealerCards).total,dBJ=isBJ(this.dealerCards);let net=0;const parts=[];
    for(const h of this.hands){const t=bjTotal(h.cards).total,bj=isBJ(h.cards)&&!h.split;let pay=0,res;
      if(t>21){res='Estourou';pay=0}
      else if(bj&&!dBJ){res='Blackjack!';pay=h.bet+Math.floor(h.bet*1.5)}
      else if(dBJ&&!bj){res='Dealer tem blackjack';pay=0}
      else if(bj&&dBJ){res='Empate';pay=h.bet}
      else if(d>21){res='Dealer estourou — você ganha';pay=h.bet*2}
      else if(t>d){res='Você ganha';pay=h.bet*2}
      else if(t===d){res='Empate';pay=h.bet}
      else{res='Dealer ganha';pay=0}
      h.result=res;h.payout=pay;if(pay)this.bank.add(pay);net+=pay-h.bet;parts.push(res)}
    this.net=net;this.msg=parts.join(' · ')+(net>0?' (+'+net+')':net<0?' ('+net+')':'');
    this.phase='done';this.events.push({type:'end',net});
  }
  view(){return {phase:this.phase,hands:this.hands.map(h=>({cards:h.cards.slice(),bet:h.bet,total:bjTotal(h.cards),done:h.done,result:h.result,payout:h.payout,doubled:h.doubled})),
    active:this.active,dealer:this.hole?[this.dealerCards[0],-1]:this.dealerCards.slice(),dealerTotal:this.hole?bjTotal([this.dealerCards[0]]):bjTotal(this.dealerCards),
    msg:this.msg,can:this.can(),lastBet:this.lastBet,shoeLeft:this.shoe.length}}
}

/* ---------- autoteste ---------- */
function runTests(){
  const res=[];const T=(name,fn)=>{try{const r=fn();res.push({name,ok:r===true,detail:r===true?'':String(r)})}catch(e){res.push({name,ok:false,detail:'EXCEÇÃO: '+e.message})}};
  const P=s=>s.split(' ').map(t=>{const r='23456789TJQKA'.indexOf(t.slice(0,-1)),su='shdc'.indexOf(t.slice(-1));return su*13+r});
  const cat=s=>handCat(evalHand(P(s)));
  T('Mãos: categorias certas',()=>{const cases=[['As Ks Qs Js Ts 2d 3c',8],['5s 4s 3s 2s As Kd Kc',8],['9h 9d 9s 9c 2d 3c 4h',7],['Kh Kd Ks 2c 2d 7h 8s',6],['Kh Kd Ks 2c 2d 2h 8s',6],
      ['2h 7h 9h Jh Kh 3c 4d',5],['5d 6c 7h 8s 9d Kc Kd',4],['Ah 2c 3d 4s 5h 9c Kd',4],['7h 7d 7s 2c 9d Jh Ks',3],['7h 7d 2s 2c 9d Jh Ks',2],['7h 7d 3s 2c 9d Jh Ks',1],['7h 4d 3s 2c 9d Jh Ks',0]];
    for(const [h,c] of cases)if(cat(h)!==c)return h+' deu '+cat(h)+' (esperado '+c+')';return true});
  T('Mãos: desempates',()=>{const g=(a,b)=>evalHand(P(a))>evalHand(P(b));
    if(!g('Ah Ad Kc 9s 7h 3c 2d','Ah Ad Qc 9s 7h 3c 2d'))return 'kicker do par';
    if(!g('6h 7d 8c 9s Th 2c 2d','Ah 2d 3c 4s 5h Kc Kd'))return 'sequência maior';
    if(!g('Kh Kd Ks Qc Qd 2h 3s','Qh Qd Qs Kc Kd 2h 3s'))return 'full';
    if(evalHand(P('Ah Kd Qc Js 9h 3c 2d'))!==evalHand(P('As Kc Qd Jh 9c 3s 2h')))return 'empate de naipes';
    if(!g('Th Td 5c 5s Ah 3c 2d','Th Td 5c 5s Kh 3c 2d'))return 'kicker dois pares';return true});
  T('Equity: AA contra 1 mão ~85%',()=>{const e=equity(P('Ah As'),[],1,3000,makeRng(7));return e>0.81&&e<0.89?true:'deu '+e.toFixed(3)});
  T('Poker: 600 mãos entre bots não criam nem somem fichas',()=>{const g=new Poker({seed:11,bots:4,buyIn:1000});g.seats[0].human=false;g.seats[0].persona={tight:0.5,aggr:0.5,bluff:0.08};
    for(let h=0;h<600;h++){let before=g.seats.reduce((a,s)=>a+s.stack,0);
      for(const s of g.seats)if(s.stack<g.bb*2){s.stack+=1000;before+=1000}
      if(!g.newHand())return 'não começou mão '+h;let guard=0;while(g.street!=='done'){if(++guard>500)return 'mão infinita '+h;const i=g.toAct;if(i<0)return 'toAct -1 sem fim (mão '+h+', '+g.street+')';
        const d=g.botDecide(i);if(!g.act(i,d.action,d.amount))return 'ação ilegal '+d.action}
      const after=g.seats.reduce((a,s)=>a+s.stack,0);if(after!==before)return 'mão '+h+': '+before+' -> '+after;
      if(g.seats.some(s=>s.stack<0))return 'stack negativo'}return true});
  T('Poker: pote lateral com all-in curto',()=>{const g=new Poker({seed:3,bots:2,buyIn:100});g.seats[1].stack=1000;g.seats[2].stack=1000;g.dealer=2;g.newHand();
    g.seats[0].cards=P('Ah As');g.seats[1].cards=P('Kh Ks');g.seats[2].cards=P('2c 7d');const b=P('3d 8h 9c Jd 4s');
    const used=new Set(g.seats.flatMap(s=>s.cards).concat(b));const rest=g.deck.filter(c=>!used.has(c));
    g.deck=rest.slice(3).concat([b[4],rest[0],b[3],rest[1],b[2],b[1],b[0],rest[2]]);
    let guard=0;while(g.street!=='done'){if(++guard>50)return 'loop';const i=g.toAct;if(g.street!=='pre')g.act(i,'check');else if(i===0)g.act(i,'allin');else if(i===1)g.act(i,'raise',400);else g.act(i,'call')}
    const tot=g.seats.reduce((a,s)=>a+s.stack,0);if(tot!==2100)return 'total '+tot;if(g.seats[0].stack!==300)return 'humano ficou com '+g.seats[0].stack;
    if(g.seats[1].stack!==1000-400+600)return 'KK ficou com '+g.seats[1].stack;if(g.results.pots.length!==2)return 'potes '+g.results.pots.length;return true});
  T('21: totais e ás macio',()=>{if(bjTotal(P('Ah 6d')).total!==17||!bjTotal(P('Ah 6d')).soft)return 'A6';if(bjTotal(P('Ah 6d Kc')).total!==17)return 'A6K';if(bjTotal(P('Ah Ad 9c')).total!==21)return 'AA9';if(!isBJ(P('As Kd')))return 'BJ';return true});
  T('21: 3000 rodadas, banca sempre bate',()=>{const g=new Blackjack({seed:5});let bank=100000;const B={get:()=>bank,add:n=>{bank+=n}};
    for(let k=0;k<3000;k++){const before=bank;if(!g.deal(10,B))return 'não apostou';let guard=0;
      while(g.phase==='play'){if(++guard>30)return 'loop';const c=g.can(),t=g.view().hands[g.active].total.total;if(c.split&&k%3===0)g.split();else if(c.double&&t>=10&&t<=11)g.double();else if(t<17)g.hit();else g.stand()}
      while(g.phase==='dealer')g.dealerStep();if(g.phase!=='done')return 'fase '+g.phase;
      const staked=g.hands.reduce((a,h)=>a+h.bet,0),paid=g.hands.reduce((a,h)=>a+h.payout,0);if(bank!==before-staked+paid)return 'conta errada na rodada '+k;
      if(bjTotal(g.dealerCards).total<17&&g.hands.some(h=>bjTotal(h.cards).total<=21)&&!isBJ(g.dealerCards)&&!(isBJ(g.hands[0].cards)&&g.hands.length===1))return 'dealer parou abaixo de 17'}
    return true});
  const okc=res.filter(r=>r.ok).length;return {ok:okc===res.length,passed:okc,total:res.length,results:res};
}

const API={RANKS,SUITS,rankOf,suitOf,cardTxt,isRed,evalHand,handName,handCat,equity,Poker,Blackjack,bjTotal,isBJ,makeRng,runTests,STREET_NAMES};
if(typeof module!=='undefined'&&module.exports)module.exports=API;else root.CARTAS=API;
})(typeof window!=='undefined'?window:globalThis);
