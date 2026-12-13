# Inspeção e correção do CJ

## Resultado da análise

O ZIP enviado contém o modelo de Carl Johnson em FBX 6.1.0, OBJ, MTL e quatro texturas. O FBX contém uma hierarquia humanoide (58 ossos nomeados) e deformadores de skin/Clusters, mas não contém clipes de animação.

O jogo já tinha `modelos/cj.glb`, com 59 joints (incluindo o nó raiz do GLB), malhas com `JOINTS_0`/`WEIGHTS_0` e as mesmas quatro texturas do pacote recebido. As texturas foram comparadas pixel a pixel, considerando a inversão vertical que ocorre no GLB, e coincidem.

Por isso, o jogo continua usando `modelos/cj.glb` como asset de runtime: GLB é o formato já integrado ao carregador do jogo. O FBX original foi preservado em `modelos/cj_source/` como fonte. A troca por FBX 6.1.0 diretamente não foi escolhida, pois esse formato antigo pode não ser aceito pelo FBXLoader usado no jogo.

## Causa encontrada

O mapeador de animação procurava nomes como `hips`, `upperarm`, `forearm`, `hand` e variantes sem espaços. O rig do CJ usa nomes como `root hips`, `spine lower`, `head neck upper`, `arm left shoulder 2`, `arm right elbow` e `arm right wrist`. Com isso, o mapeador não encontrava os slots essenciais; o personagem ficava na pose de bind/T e os pontos de anexação de itens não eram associados às mãos corretamente.

## Correções

- `MC_RX` agora reconhece os nomes do rig GTA SA e continua aceitando nomes Mixamo.
- Clavículas reconhecem `shoulder 1`; braços reconhecem `shoulder 2`.
- O mapeador exige os 17 slots principais antes de ativar o sistema de animação e registra quais estão faltando, em vez de aceitar um rig parcial silenciosamente.
- O lado `+X` do CJ (braço esquerdo) é mapeado para `P`; `-X` (braço direito) para `N`, conforme a posição das juntas do modelo.
- Os objetos que usam `handP`/`handN` passam a se prender aos pulsos correspondentes quando o rig é mapeado.
- A API de QA agora inclui a lista de slots encontrados em `window.__g.qa.pose()`.
- O código foi atualizado em `fonte-3d/src/04-personagens.js` e na cópia executável `sinuca3d.html`; a API fonte também foi atualizada em `fonte-3d/src/15-api-teste.js`.

## Validações concluídas

- Sintaxe JavaScript: `node --check` passou para os arquivos-fonte alterados.
- GLB: 59 joints e 4 malhas skinned com atributos de pesos e índices de ossos.
- FBX fonte: 58 ossos nomeados e deformadores/Clusters de skin.
- Mapeamento: todos os grupos requeridos foram encontrados tanto nos nomes do GLB quanto nos nomes do FBX.
- Texturas: as quatro texturas recebidas coincidem com as texturas do GLB após inversão vertical.
- Catálogo externo: 47 clipes em `modelos/anims.json`.

## Limitação de inspeção visual

A prévia `modelos/cj_source/Preview.jpg` foi inspecionada. Não foi possível capturar uma nova renderização do jogo após a correção neste ambiente: a cópia do projeto não contém a pasta local `lib/three` indicada pelo import map e o Chromium disponível não pôde ser iniciado pelo Playwright. Portanto, a validação visual em execução e o teste de dois clientes multiplayer ainda precisam ser feitos no ambiente onde as dependências Three.js do jogo estão instaladas.
