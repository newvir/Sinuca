"""
Bot de testes da Sinuca da Roleta 3D (por Derivan).
Uso:  pip install playwright && playwright install chromium
      python test_bot3d.py            -> usa three.js de verdade (precisa de internet) e tira prints
      python test_bot3d.py --mock     -> sem internet: troca o three.js por um falso e testa só a lógica
Testa: regras (autoteste), treino solo, sala online com 3 jogadores (BroadcastChannel, mesmo protocolo
do WebRTC), sincronização de estado em todas as abas, roleta, itens arremessados, emotes e revanche.
"""
import http.server, socketserver, threading, os, sys, json, time, functools, re
from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.abspath(__file__))
PORT = 8766
MOCK = "--mock" in sys.argv
SHOTS = os.path.join(ROOT, "shots3d"); os.makedirs(SHOTS, exist_ok=True)
fails = []

def ok(c, name, det=""):
    print(("  [OK]     " if c else "  [FALHOU] ") + name + (f" -> {det}" if det and not c else ""))
    if not c: fails.append(name + (f" ({det})" if det else ""))

def serve():
    class Q(http.server.SimpleHTTPRequestHandler):
        def log_message(self, *a): pass
    h = functools.partial(Q, directory=ROOT)
    socketserver.TCPServer.allow_reuse_address = True
    s = socketserver.TCPServer(("127.0.0.1", PORT), h); threading.Thread(target=s.serve_forever, daemon=True).start(); return s

ANY = r"""
const mk=()=>{const store={};const f=function(){};return new Proxy(f,{
 get(t,k){if(k in store)return store[k];if(k==='then'||k==='toJSON')return undefined;
  if(k===Symbol.toPrimitive)return ()=>0;if(k===Symbol.iterator)return function*(){};
  if(typeof k==='symbol')return undefined;const c=mk();store[k]=c;return c},
 set(t,k,v){store[k]=v;return true},apply(){return mk()},construct(){return mk()}})};
"""
def mock_three(names):
    js = ANY + "\n".join(f"export const {n}=mk();" for n in sorted(names))
    return js
LOADER = ANY + """
class L{constructor(){return new Proxy(this,{get:(t,k)=>k==='load'?(u,ok)=>{setTimeout(()=>ok&&ok({scene:mk()}),30)}:(k in t?t[k]:mk())})}}
export const GLTFLoader=L;export const FBXLoader=L;"""
SKEL = ANY + "export function clone(){return mk()}"

def setup_routes(ctx):
    if not MOCK: return
    src = open(os.path.join(ROOT, "sinuca3d.html"), encoding="utf-8").read()
    names = set(re.findall(r"THREE\.([A-Za-z0-9_]+)", src))
    three = mock_three(names)
    ctx.route(re.compile(r".*(three@.*|lib/three)/build/three\.module\.js"), lambda r: r.fulfill(status=200, content_type="application/javascript", body=three))
    ctx.route(re.compile(r".*(examples/jsm|lib/three/jsm)/loaders/.*"), lambda r: r.fulfill(status=200, content_type="application/javascript", body=LOADER))
    ctx.route(re.compile(r".*(examples/jsm|lib/three/jsm)/utils/SkeletonUtils.*"), lambda r: r.fulfill(status=200, content_type="application/javascript", body=SKEL))
    ctx.route(re.compile(r".*(examples/jsm|lib/three/jsm)/objects/Reflector.*"), lambda r: r.fulfill(status=200, content_type="application/javascript", body=ANY + "export const Reflector=mk();"))
    ctx.route(re.compile(r".*peerjs.*"), lambda r: r.fulfill(status=200, content_type="application/javascript", body=""))

def watch(page, bucket, tag):
    page.on("pageerror", lambda e: bucket.append(f"{tag} pageerror: {e}"))
    page.on("console", lambda m: bucket.append(f"{tag} console: {m.text}") if m.type == "error" and "Failed to load resource" not in m.text and "net::" not in m.text else None)

def settle(pages, timeout=60):
    t0 = time.time()
    while time.time() - t0 < timeout:
        busy = False
        for p in pages:
            st = p.evaluate("({m:window.__g.moving,r:window.__g.rouletteBusy})")
            if st["r"]: p.evaluate("window.__g.skipRoulette()")
            if st["m"]: busy = True
        if not busy:
            pages[0].wait_for_timeout(250)
            if not any(p.evaluate("window.__g.moving") for p in pages): return True
        pages[0].wait_for_timeout(120)
    return False

AIM = """(()=>{const g=window.__g,S=g.S;const c=S.balls.find(b=>b.n===0);const low=Math.min(...S.balls.filter(b=>!b.in&&b.n>0).map(b=>b.n));
 const t=S.balls.find(b=>b.n===low);return Math.atan2(t.y-c.y,t.x-c.x)+(Math.random()-.5)*0.06})()"""

def take_turn(p):
    st = p.evaluate("window.__g.S")
    if st["ballInHand"]:
        p.evaluate("(()=>{for(let i=0;i<400;i++){const S=window.__g.S;const x=S.kitchen?12+Math.random()*150:12+Math.random()*876,y=12+Math.random()*426;if(window.__g.place(x,y))return true}return false})()")
    a = p.evaluate(AIM)
    pw = 1.0 if st["isBreak"] else 0.35 + (hash(time.time()) % 50) / 100
    return p.evaluate(f"window.__g.shoot({a},{pw})")

def main():
    srv = serve(); base = f"http://127.0.0.1:{PORT}/sinuca3d.html"
    print("Modo:", "three.js FALSO (só lógica)" if MOCK else "three.js de verdade")
    with sync_playwright() as pw:
        br = pw.chromium.launch(args=["--use-gl=swiftshader", "--enable-webgl", "--ignore-gpu-blocklist"])
        # ---------- 1) carregamento + regras ----------
        print("\n== 1. Carregamento e regras ==")
        ctx = br.new_context(viewport={"width": 1280, "height": 720}); setup_routes(ctx)
        page = ctx.new_page(); errs = []; watch(page, errs, "solo")
        page.goto(base + "?net=bc"); page.wait_for_function("!!window.__g", timeout=30000)
        ok(page.evaluate("document.getElementById('loading').classList.contains('hidden')"), "tela de carregamento some")
        ok(page.evaluate("document.querySelectorAll('svg.fa').length") > 10, "ícones embutidos")
        r = page.evaluate("CORE.runTests({fuzz:600})")
        for x in r["results"]: ok(x["ok"], "regra: " + x["name"], x["detail"])
        page.screenshot(path=f"{SHOTS}/00_lobby.png")
        # ---------- 2) treino solo ----------
        print("\n== 2. Treino solo ==")
        page.fill("#iName", "Derivan"); page.click("#bSolo"); page.wait_for_function("window.__g.inGame", timeout=20000); page.wait_for_timeout(400)
        ok(page.evaluate("window.__g.inGame"), "entra no jogo")
        ok(page.evaluate("window.__g.mode") == "place", "começa com bola na mão (posicionar)", page.evaluate("window.__g.mode"))
        ok(page.evaluate("window.__g.modelsOk.mesa&&window.__g.modelsOk.taco&&window.__g.modelsOk.revolver") or not MOCK, "modelos (mesa, taco, revólver) carregados")
        shots = 0
        for k in range(12):
            if page.evaluate("window.__g.S.over"): break
            if not page.evaluate("window.__g.myTurnReady()"): settle([page]); continue
            if take_turn(page): shots += 1
            ok_set = settle([page])
            if not ok_set: ok(False, "bolas param (solo)"); break
        ok(shots >= 3, "treino: tacadas executadas", str(shots))
        ok(page.evaluate("window.__g.S.shotNo") == shots, "contador de tacadas confere", f"{page.evaluate('window.__g.S.shotNo')} x {shots}")
        n0 = page.evaluate("window.__g.props()"); page.evaluate("window.__g.throwRandom()"); page.wait_for_timeout(200)
        ok(page.evaluate("window.__g.props()") == n0 + 1, "arremessar objeto aleatório cria item")
        page.evaluate("window.__g.emote('aplaudir')"); page.wait_for_timeout(100)
        # dardos: pontuação x desenho do alvo
        chk = page.evaluate("""(()=>{const g=window.__g,cv=g.boardCanvas,ctx=cv.getContext('2d'),S=cv.width,k=(S/2)/225,out=[];
          const cls=(r,gg,b)=>r>150&&gg<90?'verm':gg>100&&r<80?'verde':r>200&&gg>190?'creme':r<60&&gg<60?'preto':'?';
          for(let i=0;i<400;i++){const ang=Math.random()*Math.PI*2,mm=Math.random()*168;const dx=Math.sin(ang)*mm/1000,dy=Math.cos(ang)*mm/1000;
            const sc=g.dartScore(dx,dy);const ring=[6.35,15.9,99,107,162,170].some(r=>Math.abs(mm-r)<2.5);
            const am=((Math.atan2(dx,dy)*180/Math.PI+360+9)%18),segEdge=Math.min(am,18-am)*Math.PI/180*mm<2.0;
            if(ring||segEdge)continue;
            const px=Math.round(S/2+dx*1000*k),py=Math.round(S/2-dy*1000*k);const d=ctx.getImageData(px,py,1,1).data;const c=cls(d[0],d[1],d[2]);
            let exp;const lab=sc.label;if(lab.startsWith('Mosca'))exp='verm';else if(lab.startsWith('Bull'))exp='verde';
            else{const n=parseInt(lab.replace(/^[TD]/,''));const idx=[20,1,18,4,13,6,10,15,2,17,3,19,7,16,8,11,14,9,12,5].indexOf(n);const dark=idx%2===0;
              exp=(lab[0]==='T'||lab[0]==='D')?(dark?'verm':'verde'):(dark?'preto':'creme')}
            if(c!==exp)out.push(lab+' em '+mm.toFixed(0)+'mm: cor '+c)}
          return out})()""")
        ok(not chk, "dardos: pontuação bate com o desenho do alvo (400 pontos)", "; ".join(chk[:4]))
        sc = page.evaluate("[window.__g.dartScore(0,0).pts,window.__g.dartScore(0,0.103).pts,window.__g.dartScore(0,0.166).pts,window.__g.dartScore(0.0,-0.13).pts,window.__g.dartScore(0.3,0).pts]")
        ok(sc == [50, 60, 40, 3, 0], "dardos: mosca 50, T20 60, D20 40, setor 3 embaixo, fora 0", str(sc))
        for i in range(3):
            page.evaluate("(()=>{const B=window.__g.BOARD;window.__g.dartFrom(B.x+0.0,B.y+0.0163,B.z+0.5,0,0,-10)})()"); page.wait_for_timeout(350)
        ds = page.evaluate("window.__g.darts"); st = page.evaluate("window.__g.dartStats")
        ok(all(d["stuck"] for d in ds) and len(ds) == 3, "dardos cravam no alvo", json.dumps(ds)[:200])
        ok(all(d["pts"] in (50, 25) for d in ds), "dardo mirado no centro acerta o bull/mosca", str([d["label"] for d in ds]))
        page.wait_for_timeout(1900); st = page.evaluate("window.__g.dartStats")
        ok(st["dartRounds"] == 1 and st["dartsLeft"] == 3 and st["dartTotal"] >= 75, "rodada de 3 dardos soma e recolhe", json.dumps(st))
        # revólver (minigame) e emotes
        page.evaluate("window.__g.setView(0,2.4,0,-0.2)")
        page.evaluate("window.__g.toggleGun()"); ok(page.evaluate("window.__g.myGun.has"), "pegar o revólver (R)")
        page.evaluate("window.__g.myGun.self=true")
        bangs = 0
        for i in range(6):
            page.evaluate("window.__g.fireGun()"); page.wait_for_timeout(420)
            if page.evaluate("window.__g.me.ko>0"): bangs += 1; break
        ok(bangs == 1, "roleta russa: dispara em até 6 puxadas e desmaia")
        page.wait_for_timeout(4300)
        ok(page.evaluate("window.__g.me.ko<=0"), "acorda depois do desmaio")
        page.evaluate("window.__g.myGun.self=false;window.__g.toggleGun()")
        # tiro ao alvo: mira numa garrafa e quebra
        page.evaluate("window.__g.setView(-2.2,-2.0,0,-0.22);window.__g.toggleGun();window.__g.gunMode()"); page.wait_for_timeout(600)
        ok(page.evaluate("window.__g.myGun.mode")=='tiro', "revólver troca para tiro ao alvo")
        if not MOCK:  # no modo falso do three não existe geometria de verdade
            rt=page.evaluate("window.__g.rayTest()")
            ok(rt['type']=='prop', "mira encontra a garrafa no balcão "+str(rt))
        page.evaluate("window.__g.setAim(1);window.__g.fireGun()"); page.wait_for_timeout(450)
        if not MOCK: ok(page.evaluate("window.__g.propInfo('b0').broken"), "tiro quebra a garrafa")
        ok(page.evaluate("window.__g.myGun.ammo")==5, "tiro gasta uma bala")
        page.evaluate("window.__g.setAim(0);window.__g.gunMode();window.__g.toggleGun()")
        page.evaluate("window.__g.setView(0,2.4,0,-0.2)")
        for k in ["aplaudir","dedo","dancar","joinha","rir","beber","mao"]: page.evaluate(f"window.__g.emote('{k}')"); page.wait_for_timeout(60)
        ok(page.evaluate("window.__g.thirdOn"), "durante a ação a câmera mostra o próprio boneco")
        # ---------- mesa de cartas (poker e 21) ----------
        r = page.evaluate("window.__g.cardsTests()")
        for x in r["results"]: ok(x["ok"], "cartas: " + x["name"], x["detail"])
        page.evaluate("window.__g.setView(1.75,4.45,0,-0.2)")
        ok(page.evaluate("window.__g.cardsOpen('poker')"), "senta na mesa de cartas (poker)")
        ok(page.is_visible("#cards"), "painel de cartas aparece")
        hands = 0; acted = 0
        for k in range(900):
            st = page.evaluate("window.__g.cardsState()"); pkv = st["pk"]
            if pkv and pkv["street"] == "done" and pkv["handNo"] >= 6: break
            if pkv and pkv["legal"]:
                a = ["call", "call", "raise", "fold", "call"][k % 5]
                page.evaluate(f"window.__g.cardsAct('{a}')"); acted += 1
            else: page.evaluate("window.__g.cardsTick()")
        st = page.evaluate("window.__g.cardsState()")
        me0 = st["pk"]["seats"][0]; quebrou = me0["stack"] == 0 and st.get("bank", 1) < 100
        ok(st["pk"]["handNo"] >= 6 or (quebrou and st["pk"]["handNo"] >= 1), "poker: várias mãos jogadas contra os bots (ou ficou sem fichas)", str(st)[:500])
        ok(acted > 0, "poker: o jogador age nas mãos")
        ok(st["dyn"] > 0, "poker: cartas e fichas aparecem na mesa 3D", str(st["dyn"]))
        ok(not page.is_visible("#cdTurn"), "no treino livre o aviso de 'sua vez na sinuca' não fica piscando na mesa de cartas")
        for k in range(300):
            st = page.evaluate("window.__g.cardsState()")
            if st["pk"]["street"] == "done": break
            if st["pk"]["legal"]: page.evaluate("window.__g.cardsAct('fold')")
            else: page.evaluate("window.__g.cardsTick()")
        ok(page.evaluate("window.__g.cardsSwitch('bj')") == "bj", "troca para o 21")
        bad = 0; rounds = 0
        for rnd in range(8):
            b0 = page.evaluate("window.__g.cardsState().bank")
            page.evaluate("window.__g.cardsAct('clear')"); page.evaluate("window.__g.cardsAct('chip',25)")
            page.evaluate("window.__g.cardsAct('deal')")
            for k in range(40):
                v = page.evaluate("window.__g.cardsState().bj")
                if v["phase"] == "play": page.evaluate("window.__g.cardsAct('" + ("hit" if v["hands"][v["active"]]["total"]["total"] < 15 else "stand") + "')")
                elif v["phase"] == "dealer": page.evaluate("window.__g.cardsTick()")
                else: break
            st = page.evaluate("window.__g.cardsState()"); v = st["bj"]
            if v["phase"] != "done": bad += 1; continue
            staked = sum(h["bet"] for h in v["hands"]); paid = sum(h["payout"] for h in v["hands"])
            if st["bank"] != b0 - staked + paid and b0 >= 25: bad += 1
            rounds += 1
        ok(rounds == 8 and bad == 0, "21: 8 rodadas com fichas certas", f"{rounds} rodadas, {bad} erro(s)")
        page.screenshot(path=f"{SHOTS}/02_cartas.png")
        page.evaluate("window.__g.cardsClose()")
        ok(not page.evaluate("window.__g.cardsState().on") and not page.is_visible("#cards"), "levanta da mesa de cartas")
        ok(page.evaluate("window.__g.mode") in ("stance", "place"), "ao levantar na sua vez vai direto pra sinuca", page.evaluate("window.__g.mode"))
        ok(int(page.evaluate("localStorage.getItem('bar_fichas')").split('|')[0]) == page.evaluate("window.__g.cardsState().bank"), "fichas salvas")
        page.screenshot(path=f"{SHOTS}/01_solo.png")
        ok(not errs, "solo: sem erros", "; ".join(errs[:4]))
        ctx.close()

        # ---------- 3) online com 3 jogadores ----------
        print("\n== 3. Online: 3 jogadores ==")
        ctx = br.new_context(viewport={"width": 1100, "height": 650}); setup_routes(ctx)
        P = [ctx.new_page() for _ in range(3)]; errs = []
        for i, p in enumerate(P): watch(p, errs, f"p{i}"); p.goto(base + "?net=bc"); p.wait_for_function("!!window.__g", timeout=30000)
        for i, p in enumerate(P): p.fill("#iName", ["Derivan", "Amigo1", "Amigo2"][i])
        P[0].click("#bHost"); P[0].wait_for_timeout(300); code = P[0].inner_text("#rCode").strip()
        ok(len(code) == 5, "sala criada", code)
        for p in P[1:]: p.fill("#iCode", code); p.click("#bJoin"); p.wait_for_timeout(400)
        cnt = [p.evaluate("document.querySelectorAll('#rPlayers .rp').length") for p in P]
        ok(cnt == [3, 3, 3], "os 3 aparecem na sala de todos", str(cnt))
        P[0].select_option("#sTimer", "60"); P[0].wait_for_timeout(200)
        ok(P[1].evaluate("document.getElementById('sTimer').value") == "60", "configuração do host chega nos convidados")
        ok(P[1].evaluate("document.getElementById('sTimer').disabled"), "convidado não pode mudar configuração")
        P[0].screenshot(path=f"{SHOTS}/10_sala.png")
        P[0].click("#bStart")
        for p in P: p.wait_for_function("window.__g.inGame", timeout=20000)
        P[0].wait_for_timeout(700)
        ok(all(p.evaluate("window.__g.inGame") for p in P), "todos entram na partida")
        ok(all(len(p.evaluate("window.__g.avatars()")) == 3 for p in P), "3 personagens em cada tela")
        ids = [p.evaluate("window.__g.myId") for p in P]
        desync = None; shots = 0; maxdiff = 0
        for k in range(45):
            S = P[0].evaluate("window.__g.S")
            if S["over"]: break
            cur = ids.index(S["turn"]); pl = P[cur]
            ready = [p.evaluate("window.__g.myTurnReady()") for p in P]
            if not ready[cur]: settle(P); ready = [p.evaluate("window.__g.myTurnReady()") for p in P]
            if not ready[cur]: desync = f"jogador da vez não consegue jogar na tacada {k}"; break
            if sum(ready) != 1: desync = f"mais de um jogador pode jogar ({ready})"; break
            if not take_turn(pl): desync = f"tacada recusada {k}"; break
            shots += 1
            if not settle(P): desync = "bolas não pararam"; break
            P[0].wait_for_timeout(200)
            st = [p.evaluate("window.__g.S") for p in P]
            for o in st[1:]:
                for key in ["turn", "shotNo", "rackNo", "over", "winner", "potted", "order", "ballInHand"]:
                    if o[key] != st[0][key]: desync = f"{key} diferente após tacada {k}: {st[0][key]} x {o[key]}"
                for pid in st[0]["players"]:
                    a, b = st[0]["players"][pid], o["players"][pid]
                    if (a["pulls"], a["alive"]) != (b["pulls"], b["alive"]): desync = f"roleta diferente para {a['name']}"
                for x, y in zip(st[0]["balls"], o["balls"]):
                    if x["in"] != y["in"]: desync = f"bola {x['n']} diferente"
                    elif not x["in"]: maxdiff = max(maxdiff, abs(x["x"] - y["x"]), abs(x["y"] - y["y"]))
            if desync: break
        ok(desync is None, f"estado igual nos 3 após {shots} tacadas", desync or "")
        ok(maxdiff < 0.01, "posições das bolas iguais", str(maxdiff))
        S = P[0].evaluate("window.__g.S")
        ev = sum(p["pulls"] for p in S["players"].values())
        print(f"     roleta: {ev} gatilho(s) puxado(s); vivos: {[p['name'] for p in S['players'].values() if p['alive']]}")
        # itens online
        n = [p.evaluate("window.__g.props()") for p in P]
        P[1].evaluate("window.__g.throwRandom()"); P[1].wait_for_timeout(400)
        n2 = [p.evaluate("window.__g.props()") for p in P]
        ok(all(b == a + 1 for a, b in zip(n, n2)), "objeto arremessado aparece para todos", f"{n} -> {n2}")
        # animações vistas pelos outros
        P[1].evaluate("window.__g.emote('dedo')"); P[1].wait_for_timeout(300)
        seen = P[0].evaluate(f"(window.__g.rig('{ids[1]}')||{{}}).finger")
        ok(seen is True or MOCK, "emote de um jogador aparece no boneco dele para os outros", str(seen))
        P[2].evaluate("window.__g.toggleGun()"); P[2].wait_for_timeout(300)
        gseen = P[0].evaluate(f"(window.__g.rig('{ids[2]}')||{{}}).gun")
        ok(gseen is True or MOCK, "revólver na mão de outro jogador é visível", str(gseen))
        P[2].evaluate("window.__g.toggleGun()")
        # dardos online
        P[1].evaluate("(()=>{const B=window.__g.BOARD;window.__g.dartFrom(B.x,B.y+0.0163,B.z+0.5,0,0,-10)})()"); P[1].wait_for_timeout(500)
        seen = [p.evaluate("window.__g.darts.length") for p in P]
        ok(all(x >= 1 for x in seen), "dardo arremessado aparece para todos", str(seen))
        lab = [p.evaluate("(window.__g.darts.find(d=>d.stuck)||{}).label||''") for p in P]
        ok(len(set(lab)) == 1 and lab[0], "pontuação do dardo igual para todos", str(lab))
        # saída de jogador
        if not S["over"]:
            P[2].evaluate("window.dispatchEvent(new Event('beforeunload'))"); P[2].wait_for_timeout(600)
            st0 = P[0].evaluate("window.__g.S"); st1 = P[1].evaluate("window.__g.S")
            ok(st0["players"][ids[2]]["left"] and st1["players"][ids[2]]["left"], "jogador que sai é removido para todos")
            ok(st0["over"] or st0["turn"] != ids[2], "vez não fica com quem saiu")
        P[1].evaluate("window.__g.setView(1.75,4.45,0,-0.2)"); P[1].evaluate("window.__g.cardsOpen('poker')"); P[0].wait_for_timeout(700)
        ok("mesa de cartas" in P[0].inner_text("#logBox") and "mesa de cartas" in P[2].inner_text("#logBox"), "os outros veem quem sentou na mesa de cartas")
        P[1].evaluate("window.__g.cardsClose()")
        ok(not errs, "online: sem erros", "; ".join(errs[:4]))
        ctx.close(); br.close()
    srv.shutdown()
    print("\n" + ("TUDO CERTO, nenhum bug encontrado." if not fails else f"{len(fails)} FALHA(S):\n - " + "\n - ".join(fails)))
    if MOCK: print("Obs.: rodou com three.js falso; o visual 3D só é testado rodando sem --mock (com internet).")
    sys.exit(1 if fails else 0)

if __name__ == "__main__":
    main()
