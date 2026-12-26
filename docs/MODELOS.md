# Como fazemos os modelos

Este é o guia técnico. A história do jogo, com o que deu certo e errado, está em [Como criamos um jogo que as pessoas querem jogar](COMO-CRIAMOS.md).

Todo personagem, casa, árvore e pedra nasce de um desenho. Um modelo de imagem faz o desenho, um gerador o transforma em 3D, scripts nossos limpam a peça, e o resultado vai para o three.js. Há dois caminhos para o 3D:

| Caminho | Quando usar | Guia |
|---|---|---|
| **Pixal3D num Mac**, de graça | Personagens com esqueleto e quase todo o cenário | Este aqui |
| **Tripo no fal.ai**, uns US$ 0,40 por peça | Cenário, sem precisar de Mac. É o mais rápido, e no cenário ficou melhor | [GUIA-FAL.md](GUIA-FAL.md) |

```
desenho (tools/draw)  >  peça bruta e limpeza (tools/generate)  >  tools/models3d/*.glb  >  versão do jogo (tools/blender)  >  a/
```

![Do jogo original ao atual, e o desenho que é o alvo](evolucao.jpg)

## Onde está cada coisa

| Pasta | O que tem |
|---|---|
| `tools/refs` | Desenhos aprovados. São a medida de tudo: o jogo é comparado com eles |
| `tools/draw` | `gen.py`, que pede os desenhos, e os prompts como foram usados |
| `tools/generate` | Desenho para 3D: geração, limpeza, versões de longe, fotos de conferência |
| `tools/generate/fixes` | Consertos feitos para uma peça específica |
| `tools/models3d` | Modelos prontos em GLB, com `_mid` e `_far` para longe, e as fotos de cada um |
| `tools/models3d/before` | As peças como saíram do gerador, antes dos consertos |
| `tools/models3d/tripo` | 20 peças como saíram do Tripo. Só a ponte e o trenó não estão no jogo |
| `tools/models3d/comparacao` | A lanterna e a caverna nos outros geradores |
| `tools/blender` | GLB para os arquivos do jogo: `rig.py` (personagens), `props.py` (cenário) |
| `a` | O que o jogo carrega: `fig_*` (personagens) e `prop_*` (cenário) |
| `tools/proposals` | Mudanças estudadas à parte, com fotos. O jogo usa duas pastas daqui: `wool` (fios de lã da Paina) e `goblin_light` (goblins de longe) |
| `tools/shots` | Fotos de rodadas antigas do mapa, só histórico |
| `tools/check` | Abre o jogo sem tela e tira fotos ou mede |

Ficam fora do Git, por tamanho: o Krampus como saiu do Tripo (170 MB, acima do limite do GitHub; a versão afinada está em `tools/models3d/krampus.glb`), os pesos do gerador (15 GB com o programa) e as saídas brutas (29 GB). Os pesos se baixam de novo. As saídas brutas se refazem com o mesmo desenho e a mesma semente, mas não testamos se saem idênticas.

## Instalar

**Para mexer em modelos que já existem** basta Python 3.13, em qualquer sistema. O `bpy` é o Blender em forma de pacote:

```
pip install bpy==5.3.1 numpy scipy scikit-image pillow fast_simplification
```

**Para gerar modelos novos** usamos um MacBook com M3 Max e 36 GB de memória. É preciso o Xcode completo, o Blender em `/Applications` e o [uv](https://docs.astral.sh/uv/). O gerador é o [Pixal3D em C++](https://github.com/raven38/pixal3d.cpp), instalado pelo [image-to-3dlab](https://github.com/Bingeljell/image-to-3dlab):

```
mkdir ~/zarabatana-3d-tools && cd ~/zarabatana-3d-tools
git clone https://github.com/Bingeljell/image-to-3dlab && cd image-to-3dlab
git checkout 6c9d960ee57a5899a2f0f1fbb6f8370cb9771ca7
uv sync --python 3.11
.venv/bin/python scripts/bootstrap_pixal3d.py               # 8,4 GB, um desenho só
.venv/bin/python scripts/bootstrap_pixal3d.py --multiview   # mais 5,9 GB, frente e costas ou quatro lados
```

O instalador pede para aceitar a licença do DINOv3, da Meta, que é a parte que lê o desenho. O resto é MIT. Outra pasta de trabalho se escolhe com `ZARA3D=/caminho`, e outro Blender com `BLENDER=/caminho`.

## Fazer uma peça nova

### 1. Desenhar

Aprove o desenho antes de gerar o 3D. Uma peça custa de 10 a 90 minutos de máquina, um desenho custa segundos.

`gen.py` usa o modelo `openai/gpt-image-2.6-sunburst` pela Impossibl, com a chave em `IMPOSSIBL_API_KEY`:

```python
from gen import gen   # rodando de dentro de tools/draw
gen('s_poco.png', 'A stone well ... plain transparent background', ['../refs/s_house.png'], aspect='1:1', background='transparent')
```

O que o desenho precisa ter:

- A peça inteira, sozinha, de frente, sem chão, sem sombra e com luz uniforme. A sombra pintada vira cor da peça.
- 1024 x 1024 com fundo transparente. Se vier com fundo liso, `cutout.py entrada.png saida.png` tira.
- Um desenho já aprovado como referência, para manter o mesmo acabamento.
- Personagem em pé, com os braços afastados do corpo.
- Costas desenhadas a partir da frente (`prompts/g5.py`). Sem elas o gerador inventa: apareceram tiras de cachecol e um rabo fora do lugar.
- Para a Paina, também os dois lados (`prompts/sides.py`).

Salve em `tools/refs/<nome>.png` e, se houver, `<nome>_back.png`. Cenário começa com `s_`.

### 2. Gerar o 3D

Escreva uma linha em `tools/generate/queue.txt` (nome, triângulos, textura, passos) e rode a fila no Mac:

```
s_poco 16000 2048 12

tools/generate/runq.sh
```

| Tipo de peça | Triângulos | Textura | Passos |
|---|---|---|---|
| Goblins e casas | 16000 a 20000 | 2048 | 12 |
| Totem, arco, coluna | 14000 a 16000 | 2048 | 12 |
| Plantas grandes | 14000 a 18000 | 2048 | 8 |
| Plantas pequenas | 10000 a 12000 | 1024 | 8 |
| Paina | 26000 a 40000 | 2048 | 12 |

A semente é sempre 42 e a resolução é 1024. Os goblins levaram de 9 a 18 minutos cada. O cenário levou de 10 a 40 na maioria, e a paineira, a mais lenta, 93.

O que o script faz, na ordem:

1. `clean.py` limpa a borda do desenho.
2. `pixal3d_generate.py`, do image-to-3dlab, cria a peça bruta, com uns 5 milhões de triângulos.
3. `shell.py` remove a parede de dentro. **É o passo que mais importa.** O gerador cria uma segunda casca invisível, e na Paina ela gastava 21 mil dos 37 mil triângulos e rasgava orelhas e mangas.
4. `retopo_repaint.py`, também do image-to-3dlab, reduz os triângulos e pinta.
5. `light.py` tira o chão inventado e as migalhas e põe a base no zero.
6. `views.py` e `sheet2.py` montam a foto com o desenho ao lado: `out/<nome>/<nome>.jpg`.

Com quatro desenhos, use `make4.sh nome frente costas direita esquerda 40000 2048`. "Direita" é o desenho em que ela olha para a borda **direita** da imagem, que no nosso `tools/refs` é o arquivo `_left`. Ele gera duas pinturas: `_own`, com a cor do gerador, e `_match`, com a cor do desenho. Quando a cor sai escura ou avermelhada, a certa é `_match`.

### 3. Conferir e consertar

Olhe os oito ângulos pintados e em argila com `full.sh <nome>`. A argila mostra buraco e rasgo que a pintura esconde. Para chegar perto de um ponto, use `close.py`.

Quase toda peça precisou de algum conserto. Estes servem para qualquer uma, no zsh, com `. tools/generate/env.sh` antes e `$P tools/generate/fixes/<script>`:

| Problema | Script |
|---|---|
| Peça torta ou sem apoio | `level.py`, `tilt.py`, `stand.py` (folhas em roda), `seat.py` (arbusto) |
| Caroço na superfície | `flatnub.py`, `unknot.py` |
| Triângulos demais, sem rasgar as emendas | `cutfaces.py` |
| Janela que some de longe | `panes.py`, `litwin.py` |
| Buraco que mostra o interior vazio | `core.py` e `addcore.py`, `addmoss.py` |
| Perna solta que a limpeza jogou fora | `addloose.py` |
| Pedaço a mais na peça bruta | `cutpart.py`, `cutraw.py` |

Os outros foram feitos sob medida, com medidas daquela peça dentro. Servem de exemplo: `felt` (casa de cone), `dome2`, `housefix` e `hutcolor` (casa de folhas e cabana), `twinfix`, `mushfix`, `arch` e `archmoss`, `spire` e `spirepatch`, `totem`, `lily`, `menhir`, `rockfix`, `logfix`, `treepaint` e `plaincrown` (árvores), `bands` com `caps` (cogumelos que brilham), `bfix` e `cavedark` (toca), `armtube` (ladrão), `earfix` (brutamontes), `ogrefix`, `capfix` e `gills` (xamã), `paint`, `facefix` e `joinhair.sh` (Paina). Os que não recebem arquivo leem de `../out/<peça>`, então copie a peça de `before` para lá e rode de `$T/work`.

Para achar o ponto 3D de um pixel da foto, use `pick.py`. Para achar por onde se vê o interior, `seeholes.py`.

Copie o resultado para `tools/models3d/<nome>.glb`.

### 4. Fazer as versões de longe

Só reduzir os triângulos estilhaça a peça. `lod.py` preenche o volume, alisa, cria uma casca nova e pinta de novo:

```
tools/generate/lodset.sh poco "4600 .006 .012 .8 1024" "1400 .012 .03 1.2 512"
```

Os números são triângulos, tamanho do voxel, fechamento, alisamento e textura. Esses valores deram certo no totem. Os que foram usados em cada peça não ficaram anotados. Voxel menor guarda mais detalhe, fechamento maior tapa mais buracos. Se a peça parar acima do número de triângulos pedido, aumente `LODAGG` (o padrão é 3). Compare em `out/lods_poco.jpg` e copie para `s_poco_mid.glb` e `s_poco_far.glb`.

### 5. Preparar para o jogo

**Cenário:** some a peça em `PROPS`, em `tools/blender/props.py`, com os triângulos de cada distância, e rode:

```
python3 tools/blender/props.py poco
```

As copas de árvore geradas saíam empelotadas, com furos. `crown.py`, chamado por `props.py`, refaz a copa com bolas de folhas.

**Personagem:** marque as juntas em `tools/blender/figures.json`, em pixels do desenho de frente, e rode os dois, nesta ordem:

```
python3 tools/blender/rig.py scamp
python3 tools/proposals/goblin_light/lighter.py a/fig_scamp.json a/fig_scamp.json .36
```

O segundo grava a malha leve que o goblin usa de longe. `rig.py` a apaga toda vez que roda.

A Paina não usa a malha leve. O segundo passo dela pinta os fios de lã, uma vez só depois de cada `rig.py`:

```
python3 tools/blender/rig.py hero hero_aim
python3 tools/generate/strandmix.py a a
```

Se o corpo mudar, `strands.py` refaz o mapa dos fios. As expressões dela vêm de `python3 tools/blender/faces.py`.

Um personagem que vem do Tripo em alta (Krampus e Breu, no Natal) passa por `tools/natal/3d/glb2fig.py`: `prep` afina o modelo, `rig.py` monta o esqueleto, `finish` devolve o sombreado do modelo cheio e `arm` guarda o que ele leva na mão. Em `figures.json`, `stiff` e `strapped` dizem o que não dobra com os braços, como o cesto do Krampus, e `tongue` dá três ossos a uma língua comprida. Por último, `tools/blender/fist.py` troca a mão direita de quem leva uma arma por um punho fechado em volta do cabo; rode de novo sempre que refizer a figura. Os comandos usados estão em [Desenhos e parâmetros do fal](PROMPTS-FAL.md#comandos-do-krampus).

### 6. Ligar no jogo

O totem é um bom exemplo: procure por `totem` em cada arquivo abaixo.

- `js/gfx.js`: nome em `PROPS` e em `LOWS`, e o material (`M.propTotem` é um bom ponto de partida).
- `js/world.js`: onde a peça aparece (`scatter`) e o sólido em que se esbarra.
- `js/physics.js`: `FORM`, com `geo` apontando para o modelo. A colisão é medida na própria peça, então não desenhe o contorno à mão. A paineira e a árvore comum ainda têm o tronco escrito à mão.
- `js/goblins.js`: `TYPES`, para goblin novo. As áreas de acerto vêm do modelo e exigem ossos chamados `head`, `chest`, `hips`, `armR` e `armL`.

Depois, veja no jogo (`python3 -m http.server 8000`) ou com `tools/check`.

## O que aprendemos

**Processo**

- Desenhar e aprovar antes de modelar. As primeiras rodadas, sem desenho aprovado, foram refeitas.
- Comparar sempre com a câmera do jogador, no celular em pé, com três imagens no mesmo enquadramento: antes, agora e desenho. Uma peça bonita no Blender pode ficar ruim no jogo.

**Personagens**

- Braço curto não alcança a boca dobrando. A Paina soprando é outro modelo, `hero_aim`, feito de um desenho já na pose.
- Mão fechada em volta de um furo vira garra. Desenhe o punho cheio.
- Perna que puxa a barra da roupa é peso de osso errado. `under`, em `figures.json`, limita até onde a perna manda.
- Os braços em primeira pessoa, modelados, ficaram ruins duas vezes. O que funcionou foi usar o próprio desenho em camadas (`tools/fp_layers.py` e `js/beast.js`).

**No jogo**

- Planta pisada se dobra inteira a partir do pé. Dobrar cada ponto separado estica as flores.
- O feltro é cor, não relevo. Relevo calculado na tela aparecia em blocos, e pelo recortado serrilhava.

**Tentamos e largamos**

- Areia, pele e textura realistas: sujas e escuras no iPhone.
- Esculpir personagens por código no Blender: parecem balões. Os scripts antigos, `clay.py` e `models.py`, ainda fazem algumas peças do cenário.
- TRELLIS.2 no próprio computador: precisa de placa NVIDIA ou de uma adaptação para Mac, e de cadastro para baixar os pesos. Pelo fal.ai roda, mas quebrou a nossa lanterna.

## A versão de Natal

É o mesmo código, com outra página. `python3 tools/natal/page.py` escreve `natal.html` a partir de `index.html`, e rode de novo sempre que mudar um dos dois. A página liga `window.NATAL`, e tudo o que é só do Natal fica atrás de `if (XMAS)`, então o jogo normal não muda.

| Onde | O que |
|---|---|
| `js/natal.js` | Neve sobre qualquer material, gelo, luz de inverno, roupa e munição da Paina, sons |
| `js/vale.js` | O mapa: caminhos, lugares, entradas dos goblins e o que fica em cada um |
| `js/siege.js` | A fábrica, a barra de vida, os chefões e as ondas |
| `js/folk.js` | Papai Noel, capivaras, o que elas largam e a abertura |
| `js/card.js` | O cartão para compartilhar |
| `js/obra.js` | Peças do mapa montadas por código, antes do Tripo. Algumas ainda são usadas |
| `js/ice.js` | O ataque de gelo |
| `js/lang.js` | Português e inglês |
| `js/trilha.js` | Que música toca em cada momento, com as trocas no compasso |
| `js/runs.js` | As oito combinações de presentes |
| `js/den.js` | A Oficina: sementes, sarabatanas, cachecóis, melhorias da vila e missões |
| `js/surprise.js` | As ondas com surpresa |
| `js/daily.js` | O desafio do dia |
| `tools/natal/3d/glb2prop.py` | Converte a peça de um gerador para o jogo. Veja o [guia do fal.ai](GUIA-FAL.md) |
| `tools/natal/3d/pieces.py`, `bake.py` | As peças esculpidas para o 3D Builds e a pintura delas |
| `tools/music`, `tools/video` | A trilha e o vídeo de 36 segundos |
| `tools/natal/dress.py` | Pinta a roupa de Natal sobre a pele da Paina |
| `tools/natal/ui.py` | Ícones e retratos da tela |
| `tools/natal/FILA.md` | A ordem dos modelos |
| `tools/refs/natal` | As cenas de referência e o desenho do mapa |
| `tools/draw/prompts/natal*.py` | Os prompts de todos os desenhos |
| `tools/shots/natal` | Fotos do jogo e fichas de modelagem |

O que mudou no processo:

- Primeiro uma cena inteira do lugar, depois a ficha de cada peça sozinha em fundo transparente, e só então o modelo. As fichas usam a cena como referência, e assim o estilo não foge.
- 8 passos do gerador já bastam para rosto, barba e bordado. Cada personagem levou de 12 a 17 minutos no Mac.
- `reach`, em `figures.json`, segura a manga: sem ele, levantar o braço do Papai Noel levantava a barra do casaco.
- Depois do `rig.py`, rode `python3 tools/proposals/goblin_light/lighter.py a/fig_X.json a/fig_X.json .36` para gerar a malha de longe.
- Como os bônus, as missões e o desafio só existem em `natal.html`, o que fica salvo no aparelho usa chaves que começam com `sarabatana.natal.`.
- Enquanto o modelo não chega, uma peça simples feita em código ocupa o lugar, com o mesmo tamanho e a mesma colisão.

## O que foi conferido e o que não foi

Conferido em 24/12/2026, em Linux com `bpy` 5.3.1:

- `props.py` refez 25 das 26 peças de cenário idênticas, byte a byte, às do jogo. A paineira do jogo foi feita com uma versão anterior de `crown.py`, guardada em `tools/blender/crown_paineira.py`. Com ela sai idêntica, com a atual a copa ganha uns 3% de triângulos. Para repetir, ponha uma no lugar da outra.
- `rig.py`, seguido de `merge.py` (as malhas leves guardadas em `tools/proposals/goblin_light`), refez os sete goblins idênticos. Seguido de `strandmix.py`, refez a Paina idêntica.
- `light.py` e `level.py` refizeram os arquivos originais byte a byte.
- Consertos rodados sobre as peças de `before`:

| Resultado | Peças |
|---|---|
| Igual à do jogo | `earfix`, `ogrefix`, `armtube`, `dome2`, `lily`, `level` + `felt`, `level` + `twinfix` |
| Diferença que não se vê, de poucos pixels | `totem`, `arch` + `archmoss`, `rockfix`, `logfix` |
| Quase igual, faltou anotar o último ajuste | `level` + `bands`, `spire` + `spirepatch`, `joinhair.sh` |
| Não bate: a peça passou por outros passos que não ficaram anotados | `mushfix`, `menhir`, `treepaint`, `bfix` |

- `lod.py`, `lodset.sh`, `cutfaces.py`, `shell.py` e as fotos rodam.

Não conferido:

- A geração não foi refeita do zero. Os scripts `.sh` foram reescritos sem os caminhos fixos do Mac e testados com um gerador de mentira. Os parâmetros são os das gerações reais.
- `clay.py`, `models.py`, `faces.py` e `loop.py` já estavam no repositório e não foram rodados de novo.
- Os consertos que não estão na tabela são cópias do que rodou no Mac e só passaram por checagem de sintaxe. Use o Python do `image-to-3dlab` (numpy 1.26), porque o numpy 2.5 recusa algumas contas.
- Um script usado no começo para fechar buracos da paineira se perdeu, porque outro foi salvo com o mesmo nome (`caps.py`).
