# Desenhos e parâmetros do fal

Os textos exatos das edições de imagem de 26/12 e o que foi passado ao Tripo nos dias 25 e 26. O passo a passo está no [guia do fal.ai](GUIA-FAL.md). As imagens estão em `tools/refs/fal`.

## Edições de imagem

Modelo `fal-ai/nano-banana-3/edit`, sempre com `aspect_ratio: "1:1"`.

### Arbusto com neve

`frutinhas-neve.png`, a partir de `frutinhas.png`, achatada sobre cinza (128, 132, 138). `num_images: 1`.

```text
Winter version of this exact bush. Add thick, soft, rounded white snow caps resting on the upper leaves and on the very top of the bush, with smooth clay-like drooping edges, in the same matte felt and clay style. Keep the same bush, silhouette, camera angle, leaves, glossy red berries and pink flowers, all berry clusters and flowers clearly visible and not covered. Clean white snow, no blue or purple tint. Leaves slightly deeper winter green. Whole object centered and fully in frame, on the same plain flat grey background, no ground, no cast shadow, no falling snow, no text.
```

### Krampus, frente

`krampus-grande/frente.png`, a partir de uma imagem do Krampus anterior. `num_images: 2`, `resolution: "1K"`. Ficou a segunda saída, que é a entrada de todas as seguintes.

```text
Redesign this same creature so it reads as a HUGE hulking boss, keeping the exact same art style, materials, colours, face mask, orange eyes, pink ears, bells on chain, red torn loincloth, one hoof and one clawed foot, wicker basket with toys on its back. Changes: body mass about 45% wider and heavier, massive rounded hunched shoulders and thick neck of fur rising behind the head, head set lower and forward between the shoulders, enormous long thick arms with very big fists and claws, short thick powerful legs, barrel chest, longer shaggier feather-like fur tufts. Horns thicker and sweeping outwards and sideways like a ram, not tall upwards. The tongue is long, straight and hanging freely well clear of the chest, slightly curled only at the tip. Straight front view, orthographic, full body, symmetrical A-pose with the arms held 45 degrees away from the body so there is a clear gap between arms and torso, legs apart, empty hands. Plain flat grey background, even light, no shadow on the floor.
```

### Krampus, lado esquerdo

`krampus-grande/esquerda.png`, `resolution: "1K"`.

```text
The exact same character in the exact same neutral A-pose, same proportions, same height in the frame, turned 90 degrees so we see a pure orthographic side profile FACING LEFT: beak and hanging tongue point to the left edge of the image, wicker basket full of toys is on its back at the right side of the image, held by leather straps. The near arm hangs a little away from the body and slightly back so the torso profile stays visible. Hunched massive shoulders, thick neck fur, curved horns seen from the side. Full body, empty hands, plain flat grey background, even light, no floor shadow.
```

### Krampus, lado direito

`krampus-grande/direita.png`, `resolution: "1K"`.

```text
The exact same character in the exact same neutral A-pose, same proportions, same height in the frame, turned 90 degrees so we see a pure orthographic side profile FACING RIGHT: beak and hanging tongue point to the right edge of the image, wicker basket full of toys is on its back at the left side of the image, held by leather straps. The near arm hangs a little away from the body and slightly back so the torso profile stays visible. Hunched massive shoulders, thick neck fur, curved horns seen from the side. Full body, empty hands, plain flat grey background, even light, no floor shadow.
```

### Krampus, costas

`krampus-grande/costas.png`, `resolution: "1K"`.

```text
The exact same character in the exact same neutral A-pose, same proportions, same height in the frame, seen straight from BEHIND, orthographic back view: we see the back of the head fur, the back of both horns, the large wicker basket full of toys (wooden horse, teddy bear, jester doll, striped ball, blocks) strapped to its back with leather straps, massive furry shoulders, both arms held away from the body, red cloth hanging at the back. No face visible. Plain flat grey background, even light, no floor shadow.
```

### Krampus, folha de poses

`krampus-grande/poses.png`, `resolution: "2K"`. Guia para a animação, não virou 3D. As varas do texto viraram porrete depois.

```text
Animation key pose sheet of this exact same character, four full-body poses in a 2x2 grid, three-quarter view, same art style and proportions, plain grey background, no text: (1) wind-up: rearing up, chest out, both arms raised high and wide overhead with bent elbows, right fist holding a big bundle of birch twigs, tongue whipping sideways; (2) impact: bent deep forward, both fists smashing the ground in front, head up looking at the viewer, tongue flung forward; (3) lifting a big snowy boulder overhead with both hands; (4) heavy walk: shoulder dropped, one arm swinging forward, bundle carried low at the side, tongue swinging.
```

### Porrete

`krampus-grande/porrete.png`, `resolution: "1K"`.

```text
In the exact same art style and materials as this creature, draw only its weapon, without the creature: one massive solid wooden club carved from a single gnarled tree trunk. Narrow handle at the bottom wrapped in brown leather straps with a small round pommel, growing into a very thick heavy knotted head at the top, about three times wider than the handle. Dark warm brown wood with carved spiral grooves like the swirls on the creature's wooden mask, two dark iron bands with round copper rivets around the head, a few short blunt horn-like wooden spikes. One single solid piece, no twigs, no branches, no leaves, no moss, no mushrooms. Standing perfectly vertical, handle down, centred, full object visible, front view, plain flat grey background, even light, no shadow.
```

Os desenhos de origem do Krampus, do Breu e das varas são de 24/12, com outro modelo de imagem. Os textos estão em `tools/draw/prompts`, em `natal1.py` (fichas), `natal2.py` (figuras) e `natal3.py` (armas).

## Tripo H3.5

O Tripo não recebe texto, só imagem. O que não aparece aqui ficou no padrão do serviço.

| Peças | Endereço | Imagens | Parâmetros |
|---|---|---|---|
| 25/12: lanterna, caverna, portão, túnel, ruína, toco, pedra, barraca, carrossel, rampa, ponte, árvore, três casas e trenó | `tripo3d/h3.5/image-to-3d` | uma | `face_limit: 500000` |
| 26/12: azevinho, presentes, moita, boneco, bengala, árvore da vila, tronco, cepo, pinheiro e arbusto com neve | `tripo3d/h3.5/image-to-3d` | uma | `face_limit: 500000` |
| 26/12: Breu e a primeira versão do Krampus | `tripo3d/h3.5/multiview-to-3d` | frente e costas | `face_limit: 500000` |
| 26/12: Krampus do jogo | `tripo3d/h3.5/multiview-to-3d` | frente, esquerda, costas e direita, nesta ordem | `texture: true`, `pbr: true`, `texture_quality: "detailed"`, `geometry_quality: "detailed"` |
| 26/12: porrete | `tripo3d/h3.5/image-to-3d` | uma | `texture: true`, `pbr: true`, `texture_quality: "detailed"` |

Os desenhos com transparência foram achatados sobre cinza (128, 132, 138) antes do envio. Das dez peças da segunda linha, só os presentes e o arbusto entraram no jogo. Das outras oito guardamos o desenho, e não o modelo.

## Comandos do Krampus

A partir da raiz do repositório, com um Python que tenha o módulo `bpy`:

```sh
python tools/blender/rig.py krampus
python tools/natal/3d/glb2fig.py finish krampus-do-tripo.glb krampus .6
python tools/natal/3d/glb2fig.py arm tools/models3d/tripo/porrete.glb krampus 7000 .72 .2 1.7 .03
python tools/blender/fist.py
```

O `krampus-do-tripo.glb` tem 170 MB e passa do limite do GitHub, por isso não está aqui. Dá para gerar outro com as quatro vistas de `tools/refs/fal/krampus-grande`, mas o resultado não sai idêntico.

Os números do `arm` são 7000 faces, altura de .72 da figura, mão a .2 do cabo, 1.7 vezes mais claro, e .03 cortado da ponta para o tampo de madeira serrada. O `fist.py` vem sempre por último. As medidas de cada punho estão nele, em `FISTS`, e as dos esqueletos, em `tools/blender/figures.json`.

## O que não ficou registrado

- A linha exata do `prep` do Krampus. O registro mostra 70000 faces, que é o padrão.
- As linhas do Breu. O resultado está em `a/fig_breu.json`, e o cajado dele é feito em código, em `js/factory.js`.
- Qual imagem do Krampus gerou a frente nova. Pelo texto, deve ser a anterior, mas não conferimos.
- O comando que recortou o fundo cinza da frente nova para `tools/refs/krampus.png`.
