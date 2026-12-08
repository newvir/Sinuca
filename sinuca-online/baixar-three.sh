#!/bin/sh
# Baixa as peças extras do three.js (efeitos da Média/Alta e linha guia grossa) para a pasta lib/three
# e o PeerJS (jogo online) para lib/peerjs.min.js,
# assim o jogo não depende do CDN. Rode uma vez no Codespaces (ele tem internet):
#   sh baixar-three.sh && git add lib && git commit -m "three.js extras locais" && git push
set -e
cd "$(dirname "$0")"
TMP=$(mktemp -d)
( cd "$TMP" && npm pack three@0.160.0 >/dev/null 2>&1 && tar xzf three-0.160.0.tgz )
for d in postprocessing shaders lines math; do
  mkdir -p "lib/three/jsm/$d"
  cp -r "$TMP/package/examples/jsm/$d/." "lib/three/jsm/$d/"
done
( cd "$TMP" && npm pack peerjs@1.5.4 >/dev/null 2>&1 && mkdir -p pj && tar xzf peerjs-1.5.4.tgz -C pj )
cp "$TMP/pj/package/dist/peerjs.min.js" lib/peerjs.min.js
rm -rf "$TMP"
echo "Pronto: lib/three/jsm agora tem postprocessing, shaders, lines e math, e lib/peerjs.min.js (online sem CDN)."
