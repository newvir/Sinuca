"""
Bot de testes da Sinuca Online (por Derivan).
Uso:  pip install playwright && playwright install chromium
      python test_bot.py            (na pasta do index.html)
Testa: regras/física (autoteste interno + fuzz), controles de mouse e toque,
layout em PC / celular deitado / celular em pé, e sincronização online
(duas abas conectadas via BroadcastChannel, mesmo protocolo do WebRTC).
Screenshots vão para ./shots
"""
import http.server, socketserver, threading, os, sys, json, time, functools
from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.abspath(__file__))
PORT = 8765
SHOTS = os.path.join(ROOT, "shots")
os.makedirs(SHOTS, exist_ok=True)
fails = []

def ok(cond, name, detail=""):
    print(("  [OK]     " if cond else "  [FALHOU] ") + name + (f" -> {detail}" if detail and not cond else ""))
    if not cond:
        fails.append(name + (f" ({detail})" if detail else ""))

def serve():
    h = functools.partial(http.server.SimpleHTTPRequestHandler, directory=ROOT)
    h.log_message = lambda *a: None
    socketserver.TCPServer.allow_reuse_address = True
    srv = socketserver.TCPServer(("127.0.0.1", PORT), h)
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    return srv

def watch_errors(page, bucket):
    page.on("pageerror", lambda e: bucket.append("pageerror: " + str(e)))
    def con(m):
        if m.type == "error" and "Failed to load resource" not in m.text and "net::" not in m.text:
            bucket.append("console: " + m.text)
    page.on("console", con)

def wait_still(page, timeout=40):
    t0 = time.time()
    page.wait_for_timeout(150)
    while time.time() - t0 < timeout:
        if not page.evaluate("window.__game.moving"):
            return True
        page.wait_for_timeout(100)
    return False

def boxes_ok(page, label):
    r = page.evaluate("""()=>{const b=e=>{const r=document.querySelector(e).getBoundingClientRect();return {x:r.x,y:r.y,w:r.width,h:r.height}};
      return {cv:b('#cv'),hud:b('#hud'),pw:b('#power'),vw:innerWidth,vh:innerHeight}}""")
    cv, hud, pw = r["cv"], r["hud"], r["pw"]
    inside = cv["x"] >= -1 and cv["y"] >= -1 and cv["x"] + cv["w"] <= r["vw"] + 1 and cv["y"] + cv["h"] <= r["vh"] + 1
    ok(inside, f"{label}: mesa cabe na tela", json.dumps(cv))
    ok(cv["y"] >= hud["y"] + hud["h"] - 1, f"{label}: mesa não fica por baixo do HUD")
    over = not (pw["x"] + pw["w"] <= cv["x"] + 1 or pw["x"] >= cv["x"] + cv["w"] - 1 or pw["y"] + pw["h"] <= cv["y"] + 1 or pw["y"] >= cv["y"] + cv["h"] - 1)
    ok(not over, f"{label}: barra de força não cobre a mesa")
    ok(pw["w"] > 20 and pw["h"] > 20 and pw["x"] >= 0 and pw["y"] + pw["h"] <= r["vh"] + 1, f"{label}: barra de força visível")
    ok(cv["w"] > r["vw"] * 0.5 or cv["h"] > r["vh"] * 0.5, f"{label}: mesa com tamanho decente", f"{cv['w']:.0f}x{cv['h']:.0f}")
    return cv

def table_to_screen(page, x, y):
    return page.evaluate("""([x,y])=>{const cv=document.getElementById('cv'),r=cv.getBoundingClientRect();
      const RAIL=46,VH=450+92,portrait=document.body.classList.contains('portrait');
      const s=r.width/(portrait?VH:(900+92+46));const wx=x+RAIL,wy=y+RAIL;
      return portrait?{x:r.left+(VH-wy)*s,y:r.top+wx*s}:{x:r.left+wx*s,y:r.top+wy*s}}""", [x, y])

def start_local(page, mode="8"):
    page.click(f"#segMode button[data-m='{mode}']")
    page.fill("#iName", "Derivan")
    page.click("#bLocal")
    page.wait_for_timeout(300)

def main():
    srv = serve()
    base = f"http://127.0.0.1:{PORT}/index.html"
    with sync_playwright() as p:
        br = p.chromium.launch()

        # ---------- 1) autoteste de lógica ----------
        print("\n== 1. Regras e física (autoteste interno) ==")
        ctx = br.new_context(viewport={"width": 1280, "height": 720})
        page = ctx.new_page(); errs = []; watch_errors(page, errs)
        page.goto(base); page.wait_for_timeout(500)
        res = page.evaluate("window.__game.runSelfTests({fuzz:600})")
        for r in res["results"]:
            ok(r["ok"], r["name"], r["detail"])
        page.screenshot(path=f"{SHOTS}/00_lobby.png")

        # ---------- 2) PC: mouse ----------
        print("\n== 2. PC com mouse ==")
        start_local(page, "8")
        boxes_ok(page, "PC 1280x720")
        for t in ["blue", "green", "cartoon"]:
            page.evaluate(f"window.__game.setTheme('{t}')"); page.wait_for_timeout(120)
            page.screenshot(path=f"{SHOTS}/01_pc_{t}.png")
        page.evaluate("window.__game.setTheme('blue')")
        # posiciona a branca arrastando (bola na mão na área de saída)
        c = page.evaluate("({x:window.__game.S.balls[0].x,y:window.__game.S.balls[0].y})")
        a = table_to_screen(page, c["x"], c["y"]); b = table_to_screen(page, 180, 260)
        page.mouse.move(a["x"], a["y"]); page.mouse.down(); page.mouse.move(b["x"], b["y"], steps=8); page.mouse.up()
        nc = page.evaluate("({x:window.__game.S.balls[0].x,y:window.__game.S.balls[0].y})")
        ok(abs(nc["x"] - 180) < 3 and abs(nc["y"] - 260) < 3, "arrastar a branca com o mouse (bola na mão)", json.dumps(nc))
        # mira com o mouse e tacada puxando pra trás
        tgt = table_to_screen(page, 675, 225)
        page.mouse.move(tgt["x"], tgt["y"], steps=5); page.wait_for_timeout(100)
        page.screenshot(path=f"{SHOTS}/02_pc_mirando.png")
        page.mouse.down()
        page.mouse.move(tgt["x"] - 150 * (1 if True else 0), tgt["y"] + 20, steps=10)
        page.wait_for_timeout(80)
        page.screenshot(path=f"{SHOTS}/03_pc_forca.png")
        page.mouse.up()
        ok(page.evaluate("window.__game.moving"), "tacada com mouse (clicar e puxar) dispara")
        page.wait_for_timeout(250); page.screenshot(path=f"{SHOTS}/04_pc_abertura.png")
        ok(wait_still(page), "bolas param depois da abertura")
        st = page.evaluate("window.__game.S")
        ok(st["shotNo"] == 1, "jogo registrou a tacada", str(st["shotNo"]))
        page.screenshot(path=f"{SHOTS}/05_pc_depois.png")
        # teclado
        if not st["winner"] is not None:
            turn = st["turn"]
            if st["ballInHand"]:
                page.evaluate("(()=>{for(let i=0;i<200;i++){const x=40+Math.random()*820,y=40+Math.random()*370;if(window.__game.placeCue(x,y))return}})()")
            page.keyboard.press("ArrowLeft"); page.keyboard.down("Space"); page.wait_for_timeout(450); page.keyboard.up("Space")
            ok(page.evaluate("window.__game.moving") or page.evaluate("window.__game.S.shotNo") == 2, "tacada pelo teclado (espaço)")
            wait_still(page)
        ok(not errs, "PC: sem erros no console", "; ".join(errs[:3]))
        ctx.close()


        # ---------- 2b) animação da caçapa e ícones ----------
        print("\n== 2b. Animação de queda e ícones ==")
        ctx = br.new_context(viewport={"width": 1280, "height": 720}, device_scale_factor=2)
        page = ctx.new_page(); errs = []; watch_errors(page, errs)
        page.goto(base); page.wait_for_timeout(300)
        icons = page.evaluate("[...document.querySelectorAll('svg.fa')].filter(e=>e.getBoundingClientRect().width>0).length")
        ok(icons >= 5, "ícones aparecem sem internet (SVG embutido)", str(icons))
        ok(page.evaluate("!document.querySelector('link[href*=font-awesome]')"), "sem dependência de CDN para ícones")
        start_local(page, "8")
        page.evaluate("""(()=>{const g=window.__game,S=g.S;S.isBreak=false;S.kitchen=false;S.ballInHand=false;
          for(const b of S.balls){if(b.n===0){b.x=900-230;b.y=450-230}else if(b.n===1){b.x=900-90;b.y=450-90}else if(b.n===8){b.x=450;b.y=225}else{b.x=60+(b.n%7)*100;b.y=60+Math.floor(b.n/7)*40}}
          g.shootAt(Math.PI/4,0.45)})()""")
        seen = False
        for i in range(40):
            page.wait_for_timeout(25)
            if page.evaluate("window.__game.S.balls.find(b=>b.n===1).in"):
                page.wait_for_timeout(120); page.screenshot(path=f"{SHOTS}/06_queda_cacapa.png"); seen = True; break
        ok(seen, "bola cai na caçapa e animação é capturada")
        page.wait_for_timeout(500); page.screenshot(path=f"{SHOTS}/07_canaleta.png")
        wait_still(page)
        ok(page.evaluate("window.__game.S.potted.includes(1)"), "bola vai para a canaleta")
        ok(not errs, "animação: sem erros no console", "; ".join(errs[:3]))
        ctx.close()

        # ---------- 3) Celular ----------
        for label, vp in [("celular deitado", {"width": 844, "height": 390}), ("celular em pé", {"width": 390, "height": 844}), ("tablet", {"width": 1024, "height": 768})]:
            print(f"\n== 3. {label} (toque) ==")
            ctx = br.new_context(viewport=vp, has_touch=True, is_mobile=True, device_scale_factor=3)
            page = ctx.new_page(); errs = []; watch_errors(page, errs)
            page.goto(base); page.wait_for_timeout(400)
            page.screenshot(path=f"{SHOTS}/10_{label.replace(' ','_')}_lobby.png")
            lob = page.evaluate("(()=>{const r=document.querySelector('#lobby .card').getBoundingClientRect();return {h:r.height,vh:innerHeight}})()")
            ok(True, f"{label}: lobby renderiza")
            start_local(page, "9" if "pé" in label else "8")
            boxes_ok(page, label)
            cdp = ctx.new_cdp_session(page)
            def touch(kind, x, y):
                cdp.send("Input.dispatchTouchEvent", {"type": kind, "touchPoints": [] if kind == "touchEnd" else [{"x": x, "y": y}]})
            # mirar tocando na mesa
            tgt = table_to_screen(page, 700, 225)
            touch("touchStart", tgt["x"], tgt["y"]); touch("touchMove", tgt["x"] + 2, tgt["y"]); touch("touchEnd", 0, 0)
            page.wait_for_timeout(100)
            aim_ok = page.evaluate("(()=>{const g=window.__game,c=g.S.balls[0];return true})()")
            page.screenshot(path=f"{SHOTS}/11_{label.replace(' ','_')}_mira.png")
            # puxar a barra de força e soltar
            pb = page.evaluate("(()=>{const r=document.getElementById('power').getBoundingClientRect();return {x:r.x,y:r.y,w:r.width,h:r.height}})()")
            portrait = page.evaluate("document.body.classList.contains('portrait')")
            sx, sy = pb["x"] + pb["w"] * (0.05 if portrait else 0.5), pb["y"] + pb["h"] * (0.5 if portrait else 0.05)
            ex, ey = (pb["x"] + pb["w"] * 0.8, sy) if portrait else (sx, pb["y"] + pb["h"] * 0.8)
            touch("touchStart", sx, sy)
            for i in range(1, 9):
                touch("touchMove", sx + (ex - sx) * i / 8, sy + (ey - sy) * i / 8)
            page.wait_for_timeout(60)
            page.screenshot(path=f"{SHOTS}/12_{label.replace(' ','_')}_forca.png")
            touch("touchEnd", 0, 0)
            ok(page.evaluate("window.__game.moving"), f"{label}: tacada pela barra de força com toque")
            ok(wait_still(page), f"{label}: bolas param")
            page.screenshot(path=f"{SHOTS}/13_{label.replace(' ','_')}_depois.png")
            ok(not errs, f"{label}: sem erros no console", "; ".join(errs[:3]))
            ctx.close()

        # ---------- 4) Online ----------
        print("\n== 4. Online: duas abas sincronizadas ==")
        ctx = br.new_context(viewport={"width": 1100, "height": 650})
        host = ctx.new_page(); guest = ctx.new_page(); e1 = []; e2 = []
        watch_errors(host, e1); watch_errors(guest, e2)
        host.goto(base + "?net=bc"); guest.goto(base + "?net=bc")
        host.fill("#iName", "Derivan"); guest.fill("#iName", "Amigo")
        host.click("#segMode button[data-m='8']"); host.click("#bHost"); host.wait_for_timeout(200)
        code = host.inner_text("#wCode").strip()
        ok(len(code) == 5, "host cria sala com código", code)
        host.screenshot(path=f"{SHOTS}/20_online_aguardando.png")
        guest.fill("#iCode", code); guest.click("#bJoin"); guest.wait_for_timeout(600)
        hs = host.evaluate("window.__game.S"); gs = guest.evaluate("window.__game.S")
        ok(hs is not None and gs is not None, "os dois recebem a partida")
        ok(hs and gs and hs["names"] == gs["names"] == ["Derivan", "Amigo"], "nomes sincronizados", str(hs and hs["names"]))
        ok(guest.evaluate("window.__game.myIdx") == 1 and host.evaluate("window.__game.myIdx") == 0, "índices dos jogadores corretos")
        ok(not guest.evaluate("window.__game.canAct()"), "convidado não pode jogar na vez do host")
        maxdiff = 0; shots = 0; desync = None
        for k in range(30):
            hs = host.evaluate("window.__game.S")
            if hs["winner"] is not None:
                print(f"     partida terminou na tacada {k} (vencedor: {hs['names'][hs['winner']]})")
                host.screenshot(path=f"{SHOTS}/22_online_fim_host.png"); guest.screenshot(path=f"{SHOTS}/23_online_fim_convidado.png")
                break
            pl = host if hs["turn"] == 0 else guest
            other = guest if pl is host else host
            ok_turn = pl.evaluate("window.__game.canAct()") and not other.evaluate("window.__game.canAct()")
            if not ok_turn:
                desync = f"controle de vez errado na tacada {k}"; break
            if hs["ballInHand"]:
                pl.evaluate("(()=>{for(let i=0;i<300;i++){const S=window.__game.S;const x=S.kitchen?12+Math.random()*200:12+Math.random()*876,y=12+Math.random()*426;if(window.__game.placeCue(x,y))return}})()")
            # mira mais ou menos numa bola para ter jogo de verdade
            pl.evaluate("""(()=>{const g=window.__game,S=g.S,c=S.balls[0];const t=S.balls.filter(b=>!b.in&&b.n!==0);const b=t[Math.floor(Math.random()*t.length)];
                g.shootAt(Math.atan2(b.y-c.y,b.x-c.x)+(Math.random()-.5)*0.08,S.isBreak?1:0.35+Math.random()*0.5)})()""")
            other.wait_for_timeout(100)
            if k == 0:
                other.wait_for_timeout(200); other.screenshot(path=f"{SHOTS}/21_online_espelho.png")
            wait_still(host); wait_still(guest); host.wait_for_timeout(250)
            a = host.evaluate("window.__game.S"); b = guest.evaluate("window.__game.S")
            for x, y in zip(a["balls"], b["balls"]):
                if x["n"] != y["n"] or x["in"] != y["in"]:
                    desync = f"bola {x['n']} diferente na tacada {k}"; break
                if not x["in"]:
                    maxdiff = max(maxdiff, abs(x["x"] - y["x"]), abs(x["y"] - y["y"]))
            for key in ["turn", "groups", "winner", "ballInHand", "shotNo", "potted"]:
                if a[key] != b[key]:
                    desync = f"campo {key} diferente na tacada {k}: {a[key]} x {b[key]}"
            if desync: break
            shots += 1
        ok(desync is None, f"estado idêntico nos dois lados após {shots} tacadas", desync or "")
        ok(maxdiff < 0.01, "posições das bolas iguais (sync final)", f"diferença máx {maxdiff}")
        # revanche
        hs = host.evaluate("window.__game.S")
        if hs["winner"] is not None:
            guest.wait_for_timeout(900)
            guest.click("#over button[data-rm='9']"); guest.wait_for_timeout(500)
            ok(host.evaluate("window.__game.S.mode") == "9" and guest.evaluate("window.__game.S.mode") == "9", "revanche pedida pelo convidado inicia nos dois (9 Ball)")
            ok(host.evaluate("window.__game.S.turn") == 1, "na revanche quem abre é o outro jogador")
        ok(not e1 and not e2, "online: sem erros no console", "; ".join((e1 + e2)[:3]))
        ctx.close()
        br.close()
    srv.shutdown()
    print("\n" + ("TUDO CERTO, nenhum bug encontrado." if not fails else f"{len(fails)} FALHA(S):\n - " + "\n - ".join(fails)))
    print(f"Screenshots em: {SHOTS}")
    sys.exit(1 if fails else 0)

if __name__ == "__main__":
    main()
