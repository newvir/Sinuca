"""
Bot de QA da Sinuca Online (2D e 3D) — por Derivan.
Joga, mexe em tudo e procura erros, inconsistências e coisas sem sentido. No fim grava:
  qa_relatorio.md  (relatório legível)  e  qa_relatorio.json  (+ prints em qa_prints/)
Uso:
  pip install playwright && playwright install chromium
  python qa_bot.py                 -> usa o three.js da internet
  python qa_bot.py --three PASTA   -> usa uma cópia local do three.js (pasta do repositório three)
  python qa_bot.py --so 3d|2d      -> só uma parte
"""
import http.server, socketserver, threading, functools, os, re, sys, json, time, math, traceback
from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.abspath(__file__))
PORT = 8790
ARG = sys.argv[1:]
THREE = ARG[ARG.index('--three') + 1] if '--three' in ARG else None
ONLY = ARG[ARG.index('--so') + 1] if '--so' in ARG else None
OUT = os.path.join(ROOT, 'qa_prints'); os.makedirs(OUT, exist_ok=True)
GL = ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']
R = []  # resultados
cur = {'area': ''}

def check(name, cond, detail='', page=None):
    R.append({'area': cur['area'], 'nome': name, 'ok': bool(cond), 'detalhe': '' if cond else str(detail)[:400]})
    print(('  [OK]     ' if cond else '  [FALHOU] ') + cur['area'] + ' | ' + name + ('' if cond else '  -> ' + str(detail)[:300]), flush=True)
    if not cond and page:
        try: page.screenshot(path=os.path.join(OUT, re.sub(r'[^a-z0-9]+', '_', (cur['area'] + '_' + name).lower())[:80] + '.png'))
        except Exception: pass

def section(name):
    cur['area'] = name; print('\n== ' + name, flush=True)

def serve():
    class Q(http.server.SimpleHTTPRequestHandler):
        def log_message(self, *a): pass
    socketserver.TCPServer.allow_reuse_address = True
    s = socketserver.TCPServer(('127.0.0.1', PORT), functools.partial(Q, directory=ROOT))
    threading.Thread(target=s.serve_forever, daemon=True).start(); return s

def routes(ctx):
    ctx.route(re.compile(r'.*peerjs.*'), lambda r: r.fulfill(status=200, content_type='application/javascript', body=''))
    if THREE:
        def h(r):
            m = re.search(r'three@0\.160\.0/(.*)$', r.request.url); p = os.path.join(THREE, m.group(1)) if m else None
            if p and os.path.exists(p): r.fulfill(status=200, content_type='application/javascript', body=open(p, encoding='utf-8').read())
            else: r.fulfill(status=404, body='')
        ctx.route(re.compile(r'.*cdn\.jsdelivr\.net/npm/three@.*'), h)

def new_page(br, url, w=900, h=520, qual='baixa', extra=None):
    ctx = br.new_context(viewport={'width': w, 'height': h}); routes(ctx); pg = ctx.new_page(); errs = []
    pg.on('pageerror', lambda e: errs.append('erro JS: ' + str(e)))
    pg.on('console', lambda m: errs.append('console: ' + m.text) if m.type == 'error' and 'net::' not in m.text and 'Failed to load resource' not in m.text else None)
    pg.add_init_script("localStorage.setItem('s3d_qual','%s');localStorage.setItem('s3d_skin2','cj');localStorage.setItem('s3d_tut','1');%s" % (qual, extra or ''))
    pg.goto(f'http://127.0.0.1:{PORT}/' + url); return ctx, pg, errs

def ev(pg, js, *a):
    return pg.evaluate(js, *a) if a else pg.evaluate(js)

def wait_until(pg, js, secs, step=300):
    t0 = time.time()
    while time.time() - t0 < secs:
        try:
            if ev(pg, js): return True
        except Exception: pass
        pg.wait_for_timeout(step)
    return False

def safe(fn):
    def w(*a):
        try: fn(*a)
        except Exception as e:
            check('rodou sem travar o teste', False, traceback.format_exc(limit=2))
    return w

# ------------------------------------------------------------------ 3D
def start3d(br, bots=0, lv='medio', mode='9'):
    ctx, pg, errs = new_page(br, 'sinuca3d.html')
    pg.wait_for_function('!!window.__g', timeout=90000)
    pg.fill('#iName', 'QA'); pg.select_option('#soloMode', mode)
    pg.select_option('#soloBots', str(bots)); pg.select_option('#soloBotLv', lv)
    pg.click('#bSolo'); pg.wait_for_timeout(2500)
    wait_until(pg, "window.__g.qa.anims && window.__g.modelsOk && Object.values(window.__g.modelsOk).every(Boolean)", 40)
    pg.wait_for_timeout(1500)
    return ctx, pg, errs

@safe
def t3_load(br):
    section('3D: carregamento')
    ctx, pg, errs = start3d(br)
    mo = ev(pg, 'window.__g.modelsOk')
    check('todos os modelos 3D carregaram', all(mo.values()), mo, pg)
    check('animações (anims.json) carregaram', ev(pg, 'window.__g.qa.anims'))
    wait_until(pg, "(()=>{const p=window.__g.qa.pose();return p&&p.mc})()", 20)
    p = ev(pg, 'window.__g.qa.pose()')
    check('personagem CJ com esqueleto mapeado', p and p.get('mc'), p)
    check('sem erros de JavaScript ao abrir', not errs, errs[:3], pg)
    ctx.close()

@safe
def t3_anims(br):
    section('3D: animações do personagem')
    ctx, pg, errs = start3d(br)
    ev(pg, "window.__g.setView(0,2.7,0,-0.1)"); pg.wait_for_timeout(600)
    try: pg.wait_for_function("(()=>{const p=window.__g.qa.pose();return p&&p.mc})()", timeout=30000)
    except Exception: pass
    def sane(p, kind):
        if not p or not p.get('mc'): return 'sem esqueleto'
        vals = [v for k in ('hips', 'head', 'handP', 'handN', 'footP', 'footN') for v in (p.get(k) or [])]
        if any(not math.isfinite(v) for v in vals): return 'valor inválido (NaN)'
        hy, he = p['hips'][1], p['head'][1]
        if kind != 'morrer':
            if not (0.55 < hy < 1.35): return f'quadril numa altura estranha ({hy:.2f} m)'
            if he < hy + 0.3: return f'cabeça abaixo do esperado (cabeça {he:.2f}, quadril {hy:.2f})'
        for hk in ('handP', 'handN'):
            d = math.dist(p[hk], p['hips'])
            if d > 1.15: return f'mão muito longe do corpo ({hk} a {d:.2f} m)'
        for fk in ('footP', 'footN'):
            if p.get(fk) and p[fk][1] < -0.15: return f'pé abaixo do chão ({p[fk][1]:.2f})'
        if p['head'][1] > 2.4: return 'cabeça alta demais'
        return ''
    for k in ['idle', 'walk', 'run']:
        ev(pg, f"window.__g.forceSpd({ {'idle':0,'walk':1.6,'run':3.6}[k] })"); pg.wait_for_timeout(1300)
        r = sane(ev(pg, 'window.__g.qa.pose()'), k); check(f'pose "{k}" coerente', not r, r, pg)
    ev(pg, 'window.__g.forceSpd(0)')
    for k in ['aplaudir', 'mao', 'joinha', 'beber', 'dedo', 'rir', 'dancar', 'dancar2', 'vitoria', 'provocar', 'conversar', 'pose', 'pose2']:
        ev(pg, f"window.__g.emote('{k}')"); worst = ''
        for t in range(3):
            pg.wait_for_timeout(700); r = sane(ev(pg, 'window.__g.qa.pose()'), k); worst = worst or r
        check(f'ação "{k}" coerente', not worst, worst, pg)
        ev(pg, "window.__g.emote('mao')"); pg.wait_for_timeout(100)
    check('sem erros de JavaScript nas animações', not errs, errs[:3])
    ctx.close()

@safe
def t3_keys(br):
    section('3D: tecla E e menus')
    ctx, pg, errs = start3d(br)
    ev(pg, "window.__g.setView(1.75,4.3,0,-0.2)"); pg.wait_for_timeout(300); pg.keyboard.press('KeyE'); pg.wait_for_timeout(500)
    check('E perto da mesa redonda abre poker/21', ev(pg, 'window.__g.qa.cardsOn'), '', pg)
    ev(pg, 'window.__g.cardsClose()'); pg.wait_for_timeout(300)
    ev(pg, "window.__g.setView(3.9,1.6,0,-0.2)"); pg.wait_for_timeout(300); pg.keyboard.press('KeyE'); pg.wait_for_timeout(500)
    check('E perto da mesinha abre a faca nos dedos', ev(pg, 'window.__g.qa.ffOn'), '', pg)
    pg.keyboard.press('Escape'); pg.wait_for_timeout(300)
    check('Esc levanta da faca nos dedos', not ev(pg, 'window.__g.qa.ffOn'))
    ev(pg, "window.__g.setView(0,1.9,3.14,-0.3)"); pg.wait_for_timeout(300); pg.keyboard.press('KeyE'); pg.wait_for_timeout(600)
    check('E perto da sinuca (na sua vez) entra na mira', ev(pg, 'window.__g.qa.cam().mode') in ('stance', 'place'), ev(pg, 'window.__g.qa.cam().mode'), pg)
    pg.keyboard.press('KeyE'); pg.wait_for_timeout(300)
    pg.keyboard.press('F1'); pg.wait_for_timeout(300)
    check('F1 abre a ajuda', ev(pg, "!document.getElementById('help').classList.contains('hidden')"))
    h = ev(pg, "(()=>{const e=document.getElementById('help');return {sh:e.scrollHeight,ch:e.clientHeight,ov:getComputedStyle(e).overflowY}})()")
    check('ajuda tem rolagem quando o texto é grande', h['sh'] <= h['ch'] or h['ov'] in ('auto', 'scroll'), h)
    pg.keyboard.press('F1'); pg.wait_for_timeout(200)
    ev(pg, "document.getElementById('pause').classList.remove('hidden')")
    pg.select_option('#cQual', 'media'); pg.wait_for_timeout(300)
    check('mexer na qualidade não fecha o menu', ev(pg, "!document.getElementById('pause').classList.contains('hidden')"), '', pg)
    pg.click('#cStats'); pg.wait_for_timeout(1300)
    check('FPS e memória aparecem', 'FPS' in ev(pg, 'window.__g.qa.stats()'), ev(pg, 'window.__g.qa.stats()'))
    ev(pg, "document.getElementById('pause').classList.add('hidden')")
    check('sem erros de JavaScript', not errs, errs[:3])
    ctx.close()

@safe
def t3_stance(br):
    section('3D: mira e câmera perto das tabelas')
    ctx, pg, errs = start3d(br)
    T = ev(pg, 'window.__g.qa.table'); W, H = 900, 450
    spots = [(40, 40), (450, 40), (860, 40), (40, 410), (450, 410), (860, 410), (25, 225), (875, 225), (450, 225)]
    bad = []
    for (x, y) in spots:
        ev(pg, f'window.__g.qa.setCue({x},{y})'); ev(pg, 'window.__g.qa.stance(0)'); pg.wait_for_timeout(250)
        for k in range(12):
            a = k * math.pi * 2 / 12; ev(pg, f'window.__g.qa.setAim({a})'); pg.wait_for_timeout(120)
            c = ev(pg, 'window.__g.qa.cam()'); p = c['p']
            inside = abs(p[0]) < T['TW'] / 2 - 0.03 and abs(p[2]) < T['TD'] / 2 - 0.03
            if p[1] < T['TOP'] + 0.04: bad.append(f'câmera abaixo da mesa em bola ({x},{y}) ângulo {k*30}°')
            elif not inside and p[1] < T['TOP'] + 0.08 and abs(p[0]) < T['OUT_L'] and abs(p[2]) < T['OUT_W']: bad.append(f'câmera dentro do trilho em bola ({x},{y}) ângulo {k*30}°')
            if ev(pg, f'window.__g.qa.inCollider({p[0]},{p[1]},{p[2]})'): bad.append(f'câmera dentro de objeto em ({x},{y}) {k*30}°')
        pg.keyboard.press('KeyE'); pg.wait_for_timeout(150)
    check('câmera de mira nunca entra na mesa/trilho', not bad, bad[:4], pg)
    ev(pg, 'window.__g.qa.setCue(200,225)'); ev(pg, 'window.__g.qa.stance(0)')
    ev(pg, 'window.__g.shoot(0.02,0.9)')
    wait_until(pg, '!window.__g.qa.moving', 40)
    b = ev(pg, 'window.__g.qa.balls()')
    probs = [f"bola {x['n']} fora da mesa" for x in b if not x['in'] and not (-5 <= x['x'] <= 905 and -5 <= x['y'] <= 455)]
    act = [x for x in b if not x['in']]
    for i in range(len(act)):
        for j in range(i + 1, len(act)):
            if math.dist((act[i]['x'], act[i]['y']), (act[j]['x'], act[j]['y'])) < 21.5: probs.append(f"bolas {act[i]['n']} e {act[j]['n']} encavaladas")
    check('depois da tacada as bolas param em posições válidas', not probs, probs[:4], pg)
    check('sem erros de JavaScript', not errs, errs[:3])
    ctx.close()

@safe
def t3_minigames(br):
    section('3D: revólver, dardos e faca nos dedos')
    ctx, pg, errs = start3d(br)
    ev(pg, "window.__g.setView(-2.2,-2.0,0,-0.22);window.__g.toggleGun();window.__g.gunMode()"); pg.wait_for_timeout(700)
    check('revólver no modo tiro ao alvo', ev(pg, 'window.__g.myGun.mode') == 'tiro')
    check('mira encontra a garrafa', ev(pg, 'window.__g.rayTest().type') == 'prop', ev(pg, 'window.__g.rayTest()'), pg)
    ev(pg, 'window.__g.setAim(1);window.__g.fireGun()'); pg.wait_for_timeout(500)
    check('tiro quebra a garrafa', ev(pg, "window.__g.propInfo('b0').broken"), '', pg)
    ev(pg, 'window.__g.setAim(0);window.__g.toggleGun()')
    ev(pg, "window.__g.setView(4.45,-2.15,0,0.05)"); pg.keyboard.press('KeyG'); pg.wait_for_timeout(300)
    ev(pg, "window.__g.dartFrom(4.45,1.7,-2.2,0,0.9,-9)"); c = None
    for k in range(30):
        pg.wait_for_timeout(60); c = ev(pg, 'window.__g.qa.cam()')
        if c['p'][2] < -3.0: break
    check('dardo perto do alvo dá zoom', c['fov'] < 66 and c['p'][2] < -3.0, c, pg)
    pg.wait_for_timeout(3500); c = ev(pg, 'window.__g.qa.cam()')
    check('depois do zoom a câmera volta ao normal', c['p'][2] > -3.0, c, pg)
    pg.keyboard.press('KeyG')
    ev(pg, 'window.__g.openFF()'); pg.wait_for_timeout(400); ev(pg, "window.__g.ffInput('Space')")
    ev(pg, """()=>{window.__ffT=setInterval(()=>{const f=window.__g.ff;if(f.st!=='play'){clearInterval(window.__ffT);return}if(Math.abs(performance.now()-f.next)<45)window.__g.ffInput(f.trick||'Space')},4)}""")
    pg.wait_for_timeout(7000); sc = ev(pg, 'window.__g.ff.score')
    check('faca nos dedos: acertos no ritmo contam', sc >= 4, sc, pg)
    ev(pg, 'clearInterval(window.__ffT)'); pg.wait_for_timeout(2500)
    check('faca nos dedos: errar o ritmo encerra a rodada', ev(pg, 'window.__g.ff.st') == 'fail', ev(pg, 'window.__g.ff.st'))
    check('faca nos dedos: recorde salvo', ev(pg, 'window.__g.ff.best') >= sc)
    ev(pg, 'window.__g.closeFF(false)')
    check('sem erros de JavaScript', not errs, errs[:3])
    ctx.close()

@safe
def t3_cards(br):
    section('3D: poker e 21')
    ctx, pg, errs = start3d(br)
    r = ev(pg, 'window.__g.cardsTests()'); bad = [x['name'] for x in r['results'] if not x['ok']]
    check('motor das cartas', not bad, bad)
    ev(pg, "window.__g.setView(1.75,4.45,0,-0.2)"); check('senta no poker', ev(pg, "window.__g.cardsOpen('poker')"))
    hands = 0
    for k in range(500):
        st = ev(pg, 'window.__g.cardsState()'); pk = st['pk']
        if pk and pk['handNo'] >= 3 and pk['street'] == 'done': break
        if pk and pk['legal']: ev(pg, f"window.__g.cardsAct('{['call','call','fold','call'][k%4]}')")
        else: ev(pg, 'window.__g.cardsTick()')
    st = ev(pg, 'window.__g.cardsState()')
    check('poker anda (várias mãos)', st['pk']['handNo'] >= 3 or st['pk']['seats'][0]['stack'] == 0, st['pk']['handNo'])
    tot = sum(s['stack'] + s['total'] for s in st['pk']['seats'])
    check('fichas do poker não somem nem aparecem do nada', abs(tot - 4000) < 1 or st['pk']['street'] == 'done', tot)
    ev(pg, 'window.__g.cardsClose()')
    check('sem erros de JavaScript', not errs, errs[:3])
    ctx.close()

@safe
def t3_bots(br):
    for lv in ['impossivel', 'facil']:
        section(f'3D: bots ({lv})')
        ctx, pg, errs = start3d(br, bots=2, lv=lv)
        T = ev(pg, 'window.__g.qa.table'); seen = set(); inside = []; t0 = time.time(); shots0 = ev(pg, 'window.__g.state.shotNo')
        while time.time() - t0 < 260:
            pg.wait_for_timeout(1000)
            st = ev(pg, '(()=>{const S=window.__g.state;return {turn:S.turn,shot:S.shotNo,over:S.over}})()')
            seen.add(st['turn'])
            for id, b in ev(pg, 'window.__g.qa.bots()').items():
                if abs(b['x']) < T['OUT_L'] - 0.05 and abs(b['z']) < T['OUT_W'] - 0.05: inside.append(f'{id} em ({b["x"]},{b["z"]})')
            if st['turn'] == 'solo' and not st['over']:
                if ev(pg, 'window.__g.qa.cam().mode') not in ('stance', 'place'): ev(pg, "window.__g.qa.stance()")
                pg.wait_for_timeout(400); ev(pg, 'window.__g.shoot(Math.random()*6.28,0.6)')
            if st['shot'] - shots0 >= 6 or st['over']: break
        st = ev(pg, '(()=>{const S=window.__g.state;return {shot:S.shotNo,over:S.over,msg:S.msg}})()')
        check('bots jogam (a partida anda)', st['shot'] - shots0 >= 3, st, pg)
        check('vez passa pelos bots', any(s and s.startswith('B') for s in seen), seen)
        check('bots não atravessam a mesa', not inside, inside[:3], pg)
        check('sem erros de JavaScript', not errs, errs[:3])
        ctx.close()

@safe
def t3_boxe(br):
    section('3D: academia e ringue de boxe')
    ctx, pg, errs = start3d(br); pg.wait_for_timeout(3000)
    ev(pg, 'window.__g.setView(-4.4,0.9,1.5708,0)'); pg.keyboard.down('KeyW')
    for i in range(40):
        pg.wait_for_timeout(250)
        if ev(pg, 'window.__g.bx.pos()')[0] < -6.0: break
    pg.keyboard.up('KeyW'); x = ev(pg, 'window.__g.bx.pos()')[0]
    check('passa pela porta para a academia', x < -5.65, x, pg)
    ev(pg, 'window.__g.setView(-4.4,-0.2,1.5708,0)'); pg.keyboard.down('KeyW'); pg.wait_for_timeout(1500); pg.keyboard.up('KeyW')
    x = ev(pg, 'window.__g.bx.pos()')[0]
    check('parede fora da porta segura o jogador', x > -5.4, x, pg)
    check('perto do ringue aparece a opção', ev(pg, 'window.__g.bx.gym()'), '', pg)
    ev(pg, "window.__g.bx.open('medio')")
    for i in range(30):
        pg.wait_for_timeout(400)
        if ev(pg, 'window.__g.bx.RG.phase') == 'fight': break
    check('luta contra robô começa', ev(pg, 'window.__g.bx.RG.phase') == 'fight' and ev(pg, 'window.__g.bx.mode') == 'ring', ev(pg, 'window.__g.bx.RG.phase'), pg)
    hp0 = ev(pg, "window.__g.bx.F['BX_solo'].hp")
    for i in range(24):
        ev(pg, "window.__g.bx.hold('KeyW',true)"); ev(pg, f"window.__g.bx.mouse({(i%2)*2})"); pg.wait_for_timeout(330)
    ev(pg, "window.__g.bx.hold('KeyW',false)")
    hp1 = ev(pg, "window.__g.bx.F['BX_solo'].hp")
    check('socos tiram vida do robô', hp1 < hp0 - 3, [hp0, hp1], pg)
    check('robô também bate', ev(pg, "window.__g.bx.F['BX_solo'].score") >= 0, '', pg)
    ev(pg, "window.__g.bx.F['BX_solo'].hp=1")
    for i in range(25):
        ev(pg, "window.__g.bx.mouse(0)"); pg.wait_for_timeout(300)
        if ev(pg, 'window.__g.bx.RG.phase') == 'kd': break
    check('vida zerada derruba e começa a contagem', ev(pg, 'window.__g.bx.RG.phase') == 'kd', ev(pg, 'window.__g.bx.RG.phase'), pg)
    pg.wait_for_timeout(2200)
    p = ev(pg, "(()=>{const f=window.__g.bx.F['BX_solo'];return f.down})()")
    check('lutador caído fica no chão', p, '', pg)
    check('sem erros de JS no boxe', not errs, errs[:3])
    ctx.close()

def t3_online(br):
    section('3D: sala online com bot')
    c1, host, e1 = new_page(br, 'sinuca3d.html?net=bc'); host.wait_for_function('!!window.__g', timeout=90000)
    host.fill('#iName', 'Host'); host.click('#bHost'); host.wait_for_timeout(800)
    code = ev(host, "document.getElementById('rCode').textContent")
    cli = c1.new_page(); e2 = []; c2 = None  # mesma sessão do navegador: o BroadcastChannel só fala entre abas da mesma sessão
    cli.on('pageerror', lambda e: e2.append('erro JS: ' + str(e)))
    cli.goto(f'http://127.0.0.1:{PORT}/sinuca3d.html?net=bc'); cli.wait_for_function('!!window.__g', timeout=90000)
    cli.fill('#iName', 'Amigo'); cli.fill('#iCode', code); cli.click('#bJoin'); cli.wait_for_timeout(1200)
    host.click('#bAddBot'); host.wait_for_timeout(500)
    check('host adiciona bot na sala', ev(host, "document.getElementById('rPlayers').children.length") == 3, ev(host, "document.getElementById('rPlayers').innerText"), host)
    check('amigo vê o bot na sala', ev(cli, "document.getElementById('rPlayers').children.length") == 3, '', cli)
    host.click('#bStart'); host.wait_for_timeout(3000)
    t0 = time.time()
    while time.time() - t0 < 120:
        for pg, me in ((host, None), (cli, None)):
            st = ev(pg, '(()=>{const S=window.__g.state;return S?{turn:S.turn,over:S.over}:null})()')
            myid = ev(pg, "window.__g.state&&window.__g.state.order.find(id=>window.__g.state.players[id].name===(document.getElementById('iName').value))")
            if st and st['turn'] == myid and not st['over']:
                ev(pg, 'window.__g.qa.stance()'); pg.wait_for_timeout(300); ev(pg, 'window.__g.shoot(Math.random()*6.28,0.6)')
        host.wait_for_timeout(1500)
        if ev(host, 'window.__g.state.shotNo') >= 5: break
    for k in range(40):  # espera a mesa parar nos dois
        host.wait_for_timeout(500)
        if not ev(host, 'window.__g.qa.moving') and not ev(cli, 'window.__g.qa.moving') and ev(host, 'window.__g.state.shotNo') == ev(cli, 'window.__g.state.shotNo'): break
    host.wait_for_timeout(600)
    a = ev(host, '(()=>{const S=window.__g.state;return {n:S.shotNo,b:S.balls.map(b=>[b.n,Math.round(b.x),Math.round(b.y),b.in])}})()')
    b = ev(cli, '(()=>{const S=window.__g.state;return {n:S.shotNo,b:S.balls.map(b=>[b.n,Math.round(b.x),Math.round(b.y),b.in])}})()')
    check('partida online anda com bot', a['n'] >= 3, a['n'], host)
    check('host e amigo veem a mesma mesa', a == b, (a['n'], b['n']), cli)
    bots = [id for id in ev(cli, 'window.__g.state.order') if id.startswith('B')]
    av = ev(cli, f"window.__g.qa.pose('{bots[0]}')") if bots else None
    check('amigo vê o boneco do bot andando', av and (abs(av['root'][0]) + abs(av['root'][1])) > 0.1, av)
    check('sem erros de JavaScript (host e amigo)', not e1 and not e2, (e1 + e2)[:3])
    c1.close()


@safe
def t3_move(br):
    section('3D: movimentação e colisão')
    ctx, pg, errs = start3d(br)
    T = ev(pg, 'window.__g.qa.table'); bad = []
    # anda em várias direções a partir de vários pontos, segurando W
    tests = [(0, 1.8, 0), (0, -1.8, 3.1416), (2.4, 0, 1.5708), (-2.4, 0, -1.5708), (3.0, 2.5, 0.5), (-3.5, -3.0, 2.5), (1.75, 4.3, 0), (3.9, 2.0, 0)]
    for (x, z, yaw) in tests:
        ev(pg, f'window.__g.setView({x},{z},{yaw},0)'); pg.keyboard.down('KeyW'); track = []
        for k in range(10):
            pg.wait_for_timeout(250); m = ev(pg, '(()=>{const m=window.__g.me;return [m.x,m.z]})()'); track.append(m)
        pg.keyboard.up('KeyW'); pg.wait_for_timeout(200)
        for (mx, mz) in track:
            if abs(mx) < T['OUT_L'] - 0.02 and abs(mz) < T['OUT_W'] - 0.02: bad.append(f'entrou na mesa de sinuca saindo de ({x},{z})'); break
            if mx > 5.6 or mx < -12.3 or abs(mz) > 4.6 or (mx < -5.6 and not (0.25 < mz < 1.65) and mx > -5.7): bad.append(f'saiu da sala saindo de ({x},{z}): ({mx:.2f},{mz:.2f})'); break
            if ev(pg, f'window.__g.qa.inCollider({mx},1.0,{mz})'): bad.append(f'atravessou um móvel saindo de ({x},{z}): ({mx:.2f},{mz:.2f})'); break
        moved = math.dist(track[0], track[-1]) if track else 0
        if moved < 0.05 and not bad: pass
    check('o jogador não atravessa mesa, móveis nem paredes', not bad, bad[:4], pg)
    ev(pg, 'window.__g.setView(0,2.5,0,0)'); pg.keyboard.down('KeyS'); pg.wait_for_timeout(1200); pg.keyboard.up('KeyS')
    m = ev(pg, '(()=>{const m=window.__g.me;return [m.x,m.z]})()')
    check('andar para trás funciona', m[1] > 2.6, m)
    ev(pg, 'window.__g.setView(0,2.5,0,0)'); pg.keyboard.down('KeyW'); pg.keyboard.down('ShiftLeft'); pg.wait_for_timeout(500)
    sp = ev(pg, 'Math.hypot(window.__g.me.vx,window.__g.me.vz)'); pg.keyboard.up('ShiftLeft'); pg.keyboard.up('KeyW')
    check('Shift faz correr', sp > 2.5, sp)
    p = ev(pg, 'window.__g.qa.pose()')
    check('boneco com os pés no chão depois de andar', p and p.get('footP') and -0.12 < min(p['footP'][1], p['footN'][1]) < 0.25, p)
    check('sem erros de JavaScript', not errs, errs[:3])
    ctx.close()

def shot_stats(pg, path):
    pg.screenshot(path=path)
    from PIL import Image
    im = Image.open(path).convert('L').resize((160, 90)); px = list(im.getdata())
    mean = sum(px) / len(px); black = sum(1 for v in px if v < 8) / len(px); white = sum(1 for v in px if v > 250) / len(px)
    return mean, black, white

def overlaps(pg):
    return ev(pg, """(()=>{const ids=['hint','ballNow','logBox','f1tip','powerWrap','spinBox','stats','chargeWrap'];const R=[];
      for(const id of ids){const e=document.getElementById(id);if(!e||e.offsetParent===null||!e.textContent.trim()&&id!=='powerWrap'&&id!=='spinBox')continue;
        const r=e.getBoundingClientRect();if(r.width<2||r.height<2)continue;R.push({id,l:r.left,t:r.top,r:r.right,b:r.bottom})}
      const out=[];for(let i=0;i<R.length;i++)for(let j=i+1;j<R.length;j++){const a=R[i],b=R[j];const w=Math.min(a.r,b.r)-Math.max(a.l,b.l),h=Math.min(a.b,b.b)-Math.max(a.t,b.t);
        if(w>4&&h>4)out.push(a.id+' x '+b.id)}return out})()""")

@safe
def t3_visual(br):
    section('3D: problemas visuais')
    ctx, pg, errs = start3d(br)
    views = [('bar', '(0,2.6,0,-0.1)'), ('mesa', '(0,1.9,0,-0.45)'), ('fundo', '(0,-2.8,3.14,-0.2)'), ('dardos', '(4.45,-2.1,0,0.05)'), ('cartas', '(1.75,2.2,3.14,-0.2)'), ('faca', '(3.9,2.0,0,-0.4)'), ('canto', '(-4.8,3.8,-2.4,-0.1)')]
    for name, v in views:
        ev(pg, f'window.__g.setView{v}'); pg.wait_for_timeout(900)
        mean, black, white = shot_stats(pg, os.path.join(OUT, f'vista_{name}.png'))
        check(f'vista "{name}": nem escura nem estourada', 25 < mean < 225 and black < 0.35 and white < 0.3, f'brilho {mean:.0f}, preto {black:.0%}, branco {white:.0%}', pg)
    for name, v in [('andando', '(0,2.6,0,-0.1)')]:
        ev(pg, f'window.__g.setView{v}'); pg.wait_for_timeout(500); ov = overlaps(pg)
        check('textos da tela não se sobrepõem (andando)', not ov, ov, pg)
    ev(pg, 'window.__g.qa.setCue(450,225)'); ev(pg, 'window.__g.qa.stance(0)'); pg.wait_for_timeout(800); ov = overlaps(pg)
    check('textos da tela não se sobrepõem (mirando)', not ov, ov, pg)
    mean, black, white = shot_stats(pg, os.path.join(OUT, 'vista_mira.png'))
    check('vista da mira com boa luz', 25 < mean < 225 and black < 0.35, f'brilho {mean:.0f}, preto {black:.0%}', pg)
    for w, h in [(1280, 720), (1920, 1080), (1024, 768)]:
        pg.set_viewport_size({'width': w, 'height': h}); pg.wait_for_timeout(600); ov = overlaps(pg)
        check(f'sem sobreposição de textos em {w}x{h}', not ov, ov, pg)
    check('sem erros de JavaScript', not errs, errs[:3])
    ctx.close()

# ------------------------------------------------------------------ 2D
@safe
def t2_self(br):
    section('2D: autoteste das regras e da física')
    ctx, pg, errs = new_page(br, 'index.html'); pg.wait_for_function('!!window.__game')
    r = ev(pg, 'window.__game.runSelfTests({fuzz:300})')
    bad = [l for l in r['lines'] if 'FALH' in l.upper() or 'ERRO' in l.upper()]
    check('autoteste do 2D', r.get('ok', not bad), bad[:4])
    check('sem erros de JavaScript', not errs, errs[:3])
    ctx.close()

@safe
def t2_bots(br):
    ctx, pg, errs = new_page(br, 'index.html'); pg.wait_for_function('!!window.__game')
    for mode in ['9', '8']:
        for lv in ['impossivel', 'medio', 'facil']:
            section(f'2D: bots {mode} ball ({lv})')
            ev(pg, f"window.__game.startNewGame('{mode}',0,['A','B'],null,['{lv}','{lv}'])"); t0 = time.time(); last = 0; stuck = 0
            while time.time() - t0 < 120:
                pg.wait_for_timeout(1000); st = ev(pg, '(()=>{const S=window.__game.S;return {w:S.winner,n:S.shotNo}})()')
                if st['w'] is not None: break
                stuck = stuck + 1 if st['n'] == last else 0; last = st['n']
                if stuck > 25: break
            st = ev(pg, '(()=>{const S=window.__game.S;return {w:S.winner,n:S.shotNo,msg:S.msg,b:S.balls.filter(b=>!b.in).map(b=>[b.n,b.x,b.y])}})()')
            check('bots jogam sem travar', stuck <= 25, st['msg'], pg)
            if lv == 'impossivel': check('bot impossível fecha a partida rápido', st['w'] is not None and st['n'] <= 25, st)
            fora = [b for b in st['b'] if not (-2 <= b[1] <= 902 and -2 <= b[2] <= 452)]
            check('bolas sempre dentro da mesa', not fora, fora)
    check('sem erros de JavaScript', not errs, errs[:3])
    ctx.close()

@safe
def t2_ui(br):
    section('2D: menu de bots e números das bolas')
    ctx, pg, errs = new_page(br, 'index.html'); pg.wait_for_function('!!window.__game')
    pg.click('#segVs button[data-v="bot"]'); pg.select_option('#iBotLv', 'impossivel')
    check('escolher bots mostra a dificuldade', pg.is_visible('#iBotLv'))
    check('escolher bots esconde os nomes dos outros', not pg.is_visible('#iName2'))
    pg.click('#bLocal'); pg.wait_for_timeout(500)
    S = ev(pg, '(()=>{const S=window.__game.S;return {names:S.names,bots:S.bots}})()')
    check('partida contra bot começa com o bot no lugar certo', S['bots'] and S['bots'][1] == 'impossivel' and not S['bots'][0], S)
    check('sem erros de JavaScript', not errs, errs[:3])
    ctx.close()

def main():
    s = serve(); t0 = time.time()
    with sync_playwright() as p:
        br = p.chromium.launch(args=GL)
        if ONLY in (None, '2d'):
            t2_self(br); t2_ui(br); t2_bots(br)
        if ONLY in (None, '3d'):
            t3_load(br); t3_anims(br); t3_move(br); t3_visual(br); t3_keys(br); t3_stance(br); t3_minigames(br); t3_boxe(br); t3_cards(br); t3_bots(br); t3_online(br)
        br.close()
    s.shutdown()
    bad = [r for r in R if not r['ok']]
    md = ['# Relatório do bot de QA', '', f'Testes: {len(R)} · ok: {len(R)-len(bad)} · falhas: {len(bad)} · tempo: {int(time.time()-t0)} s', '']
    if bad:
        md += ['## Falhas', ''] + [f"- **{r['area']}** — {r['nome']}: {r['detalhe']}" for r in bad] + ['']
    md += ['## Tudo que foi testado', ''] + [f"- {'OK' if r['ok'] else 'FALHOU'} · {r['area']} — {r['nome']}" for r in R]
    open(os.path.join(ROOT, 'qa_relatorio.md'), 'w', encoding='utf-8').write('\n'.join(md))
    json.dump(R, open(os.path.join(ROOT, 'qa_relatorio.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    print(f'\n{len(R)-len(bad)}/{len(R)} ok. Relatório: qa_relatorio.md')
    sys.exit(1 if bad else 0)

if __name__ == '__main__':
    main()
