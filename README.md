# Sarabatana

**[Jogar agora](https://claude.ai/artifact/16vvuGd39mHsvM7aJTyYjE)**, no celular ou no computador, em português ou inglês.

![Paina defendendo a fábrica do Papai Noel](docs/img/capa.jpg)

Você é a Paina, uma bichinha branca e fofa com uma sarabatana e bons pulmões. Os goblins querem a fábrica de brinquedos do Papai Noel. Segure o quanto conseguir.

![Menu, partida, escolha de presente e Oficina](docs/img/telas.jpg)

## Como criamos um jogo que as pessoas querem jogar

O jogo foi feito em menos de três dias, por uma pessoa conversando com uma inteligência artificial. **[Leia como criamos um jogo que as pessoas querem jogar](docs/COMO-CRIAMOS.md)**: oito passos, cada um com o prompt para copiar, do conserto da base ao que faz o jogador voltar.

Para refazer ou criar peças:

- **[Como cada modelo é feito](docs/MODELOS.md)**, do desenho até o jogo.
- **[Como gerar peças 3D com o fal.ai](docs/GUIA-FAL.md)**, passo a passo, com comparação de geradores e custos.
- **[Os prompts](docs/PROMPTS.md)**: os pedidos do João, por etapa, e os que geraram os desenhos.

## Rodar no seu computador

Não há etapa de compilação, mas o jogo precisa de um servidor local. Abrir o arquivo direto não funciona.

```
python3 -m http.server 8000
```

- Edição de Natal: http://localhost:8000/natal.html
- Jogo de todo dia, na floresta: http://localhost:8000 (em inglês)

O three.js vem da internet, então é preciso estar conectado.

O repositório tem cerca de 1,5 GB, quase tudo modelos, desenhos e vídeos. Para baixar só o jogo e os guias, uns 80 MB:

```
git clone --filter=blob:none --sparse https://github.com/joaovitor2763/sarabatana-public
cd sarabatana-public && git sparse-checkout set a js docs
```

## Onde está cada coisa

| Pasta | O que tem |
|---|---|
| `index.html`, `natal.html` | O jogo de todo dia e a edição de Natal. `natal.html` é gerado por `tools/natal/page.py` |
| `js/` | O código. `game.js` é o centro; `world.js`, o mapa; `goblins.js` e `paina.js`, os personagens; `physics.js`, as batidas |
| `a/` | O que o jogo carrega: modelos, texturas, telas, músicas e fontes |
| `docs/` | A história e os guias |
| `tools/refs` | Os desenhos que servem de alvo |
| `tools/models3d` | Os modelos em GLB. `tripo` e `comparacao` têm os originais dos geradores pagos |
| `tools/draw/prompts` | Os prompts dos desenhos, como foram rodados |
| `tools/music` | Os scripts da trilha. `opcoes` tem as três primeiras ideias |
| `galeria/floresta`, `galeria/natal` | Imagens-alvo, prints e comparações de cada rodada |
| `galeria/evolucao` | Cada personagem e peça, da primeira versão à atual, em 26/12 |
| `galeria/videos`, `galeria/trilha` | As versões do vídeo de divulgação, os antes e depois em movimento, e as músicas |
| `tools/` | Os scripts de desenho, 3D, música, vídeo e testes |

Os módulos da edição de Natal estão listados no [guia dos modelos](docs/MODELOS.md#a-versão-de-natal). Os comentários do código estão em inglês.

## Licença

- **Código:** [MIT](LICENSE). Vale para `js/`, as páginas `.html` e os scripts de `tools/`.
- **Arte e textos:** [CC BY 4.0](LICENSE-ART.txt). Vale para desenhos, modelos 3D, texturas, telas, músicas, vídeos, prompts e guias. Pode usar, mudar e vender, desde que dê o crédito, por exemplo: "Sarabatana, por João, CC BY 4.0", com o link deste repositório.

Ficam fora dessas duas licenças:

- As fontes em `a/*.woff2`, que seguem a [SIL Open Font License](a/OFL.txt).
- O three.js, que vem da internet e tem licença MIT própria.
- Os modelos de `tools/models3d/comparacao`, feitos no Meshy, no Seed3D e no TRELLIS.2 só para comparar. Seguem os termos de cada gerador.

Quase toda a arte foi gerada com IA. As licenças valem para os direitos que temos sobre ela, e a lei sobre isso muda de um país para outro.

## Créditos

- [three.js](https://threejs.org), licença MIT.
- Fontes Bagel Fat One e Nunito, SIL Open Font License ([texto](a/OFL.txt)).
- A trilha foi composta para o jogo e tocada com os instrumentos do MuseScore General (MIT) e do VSCO 2 Community Edition (CC0). Detalhes em [js/credits.txt](js/credits.txt).
- Desenhos, modelos, código e texto foram feitos com IA: Claude, modelos de imagem da OpenAI e do Google, Pixal3D e Tripo.
