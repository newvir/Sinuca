"""Monta o sinuca3d.html a partir das fontes. por Derivan
Uso: python3 build.py        (gera sinuca3d.html nesta pasta)
     python3 build.py --out ../sinuca3d.html
Fontes: shell.html (página e estilo), core.js (regras e física da sinuca),
src/*.js (jogo 3D, em ordem pelo número), icons.json (ícones usados no shell)."""
import re,json,glob,os,sys
H=os.path.dirname(os.path.abspath(__file__))
def rd(p):return open(os.path.join(H,p),encoding='utf-8').read()
ic=json.loads(rd('icons.json'))
def svg(n):vb,d=ic[n];return f'<svg class="fa" viewBox="{vb}" aria-hidden="true"><path d="{d}"/></svg>'
main=''.join(rd(os.path.relpath(p,H)) for p in sorted(glob.glob(os.path.join(H,'src','*.js'))))
s=rd('shell.html')
s=re.sub(r'\{\{fa:([a-z-]+)\}\}',lambda m:svg(m.group(1)),s)
s=s.replace('<script>/*CORE*/</script>','<script>\n'+rd('core.js')+'\n</script>')
s=s.replace('<script type="module">/*MAIN*/</script>','<script type="module">\n'+main+'\n</script>')
out=sys.argv[sys.argv.index('--out')+1] if '--out' in sys.argv else os.path.join(H,'sinuca3d.html')
open(out,'w',encoding='utf-8').write(s);print(out,len(s))
