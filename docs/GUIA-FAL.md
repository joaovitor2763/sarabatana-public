# Como gerar peças 3D com o fal.ai

Este guia vai do desenho pronto até a peça dentro do jogo, usando geradores pagos por uso no [fal.ai](https://fal.ai). Foi assim que nasceram 16 peças do cenário de Natal, e também o Krampus, o porrete dele e o Breu. Não é preciso Mac, placa de vídeo nem Blender.

```
desenho (tools/refs)  >  fundo cinza  >  Tripo no fal.ai  >  tools/models3d/tripo/*.glb  >  glb2prop.py  >  a/prop_*  >  js/natal.js
```

![Dez das peças, como saíram do gerador](img/tripo-dez-pecas.jpg)

## Qual gerador usar

Fizemos a mesma lanterna em todos e comparamos dentro do jogo, no mesmo lugar e na mesma luz.

![A lanterna em sete versões: de frente, de perto, de costas e de lado](img/lanterna-geradores.jpg)

| Gerador | Endereço no fal.ai | Tempo | Preço por peça | O que achamos |
|---|---|---|---|---|
| **Tripo H3.5** | `tripo3d/h3.5/image-to-3d` | cerca de 95 s | US$ 0,40 | O escolhido. Volume em toda a volta e costas bem feitas. A cor puxa para o laranja |
| Meshy 7.5 | `fal-ai/meshy/v7.5/image-to-3d` | 75 s na lanterna, 259 s na caverna | US$ 1,20 | Tão bom quanto, três vezes mais caro. A cor puxa para o carmim |
| Seed3D 3.0 | `fal-ai/myth3d` | 221 e 246 s | não confirmado | Bom, mas mais lento |
| TRELLIS.2 | `fal-ai/trellis-2` | 131 s | US$ 0,35 | Quebrou a lanterna, com uma placa solta |
| Hunyuan3D 3.6 | `fal-ai/hunyuan-3d-v36/v3.6/image-to-3d` | falhou aos 71 s | sem resultado | Erro 500 na única tentativa |

Leve em conta que foi **uma tentativa por gerador**, com uma ou duas peças. O resultado pode mudar com outro estilo de desenho. "Seed3D 3.0" é o nome que usamos na imagem; o endereço chamado foi `fal-ai/myth3d`, e não confirmamos a relação entre os dois nomes. Os preços são os que vimos em dezembro de 2026.

Parâmetros usados, para quem quiser repetir a comparação:

- **Tripo:** `face_limit: 500000`, o resto no padrão, sem semente fixa.
- **Meshy:** `image_enhancement: false`, `symmetry_mode: "off"`, `target_formats: ["glb"]`.
- **Seed3D:** `geometry_quality: "medium"`.
- **TRELLIS.2:** `resolution: 1536`, `texture_size: 4096`.
- **Hunyuan:** `face_count: 500000`.

## Passo a passo

### 1. Prepare o desenho

O desenho segue as regras do [guia dos modelos](MODELOS.md#1-desenhar): a peça inteira, sozinha, com luz uniforme, sem chão nem sombra. Os que usamos estão em `tools/refs/fal`, já com a borda limpa por `tools/generate/clean.py`.

Antes de enviar, ponha o desenho sobre um **cinza médio e liso**. Com fundo branco, a neve se confundiria com o fundo:

```python
from PIL import Image
d = Image.open('tools/refs/fal/caverna.png').convert('RGBA')
fundo = Image.new('RGBA', d.size, (128, 132, 138, 255))
Image.alpha_composite(fundo, d).convert('RGB').save('caverna-cinza.png')
```

**Passagens abertas:** no portão e na ruína, o desenho tinha uma mancha preta no vão. O gerador a transformaria numa parede. Apagamos a mancha antes de enviar, e o vão saiu aberto. O escuro do túnel volta depois, na conversão (`DARK`).

### 2. Gere a peça

Crie uma conta no fal.ai, ponha crédito (US$ 10 sobram para umas 20 peças) e crie uma chave no painel. Guarde a chave só no seu computador, nunca no repositório.

```
npm install @fal-ai/client
export FAL_KEY="sua chave"
```

```js
// gerar.mjs    uso: node gerar.mjs caverna-cinza.png caverna.glb
import { fal } from '@fal-ai/client';
import { readFile, writeFile } from 'node:fs/promises';

const [, , desenho, saida] = process.argv;
const image_url = await fal.storage.upload(new Blob([await readFile(desenho)], { type: 'image/png' }));
const { data } = await fal.subscribe('tripo3d/h3.5/image-to-3d', { input: { image_url, face_limit: 500000 } });
const glb = await fetch((data.model_urls?.glb ?? data.model_mesh).url);
await writeFile(saida, Buffer.from(await glb.arrayBuffer()));
```

Fizemos as chamadas por um conector do fal ligado ao Claude, e não por este script. Ele segue a [documentação do Tripo no fal.ai](https://fal.ai/models/tripo3d/h3.5/image-to-3d/api) com os mesmos parâmetros, mas **não foi executado nesta forma**.

Cada peça sai com cerca de 500 mil triângulos e 20 MB. As que usamos estão em `tools/models3d/tripo`, com a ponte e o trenó, que não entraram no jogo, então dá para seguir daqui sem gastar nada. Os textos e parâmetros das peças de 26/12 estão em [Desenhos e parâmetros do fal](PROMPTS-FAL.md).

### 3. Converta para o jogo

`tools/natal/3d/glb2prop.py` faz o trabalho pesado:

- acha a frente da peça, comparando o contorno com o desenho;
- corrige as cores pelo desenho;
- reduz para três versões, de perto, de meia distância e de longe;
- pinta a textura de cada uma e grava os arquivos do jogo.

```
pip install trimesh xatlas fast_simplification scipy scikit-image pillow numpy
```

Uma peça nova, que não substitui nenhuma, é a mais simples. Os quatro números são os triângulos de perto, de meia distância e de longe, e o lado da textura:

```
CENTER=1 NAME=barraca python3 tools/natal/3d/glb2prop.py \
  tools/models3d/tripo/barraca.glb saida/barraca tools/refs/fal/barraca.png 12000 4000 1200 1280
```

Quando a peça entra no lugar de outra, `REF` aponta para a **antiga**, e a nova fica no mesmo pé e no mesmo meio. As antigas que usamos estão em `tools/natal/3d/ref`.

| Opção | Para que serve |
|---|---|
| `ZFIT=front` ou `ZFIT=mid` | Alinha pela frente, para entradas, ou pelo meio, para peças soltas |
| `SIZE=1.5` | Quantas vezes mais alta que a antiga. Multiplique também o `h` da peça em `js/natal.js` |
| `DARK=.6` e `DARKGLOW='[r,g,b]'` | Põe um fundo escuro no vão aberto, com uma luz lá dentro |
| `DARKPAD=2` | Folga do fundo escuro além do vão |
| `GRADE=0` | Mantém a cor do gerador |
| `TURN` e `FLIP` | Giro à mão, se a frente sair errada. Não precisamos |

<details>
<summary>Os comandos das 12 peças</summary>

```
T=tools/models3d/tripo; D=tools/refs/fal; R=tools/natal/3d/ref; G="python3 tools/natal/3d/glb2prop.py"

# entradas dos goblins: mesma frente da antiga, e mais altas
SIZE=1.45 NAME=caverna REF=$R/prop_caverna.json ZFIT=front $G $T/caverna.glb saida/caverna $D/caverna.png 18000 5600 1700 1280
SIZE=1.5  NAME=tunel   REF=$R/prop_tunel.json   ZFIT=front $G $T/tunel.glb   saida/tunel   $D/tunel.png   14000 5000 1700 1280
DARKGLOW='[1.0,0.42,0.10]' DARKPAD=2 DARK=.66 SIZE=1.5 NAME=portao REF=$R/prop_portao.json ZFIT=front $G $T/portao.glb saida/portao $D/portao.png 18000 5600 1700 1280
DARKGLOW='[0.20,0.62,0.58]' DARK=.62 SIZE=1.6 NAME=ruina REF=$R/prop_ruina.json ZFIT=front $G $T/ruina.glb saida/ruina $D/ruina.png 18000 5600 1700 1280

# peças soltas: mesmo pé e mesmo meio da antiga
NAME=house_stump_neve    REF=$R/prop_house_stump_neve.json    ZFIT=mid $G $T/toco.glb          saida/toco          $D/toco.png          22000 6000 1600 1536
NAME=rock_neve           REF=$R/prop_rock_neve.json           ZFIT=mid $G $T/pedra.glb         saida/pedra         $D/pedra.png          7000 2400  900 1280
NAME=house_neve          REF=$R/prop_house_neve.json          ZFIT=mid $G $T/casa.glb          saida/casa          $D/casa.png          16000 5000 1600 1280
NAME=house_cone_neve     REF=$R/prop_house_cone_neve.json     ZFIT=mid $G $T/casa-cone.glb     saida/casa-cone     $D/casa-cone.png     16000 5000 1600 1280
NAME=house_mushroom_neve REF=$R/prop_house_mushroom_neve.json ZFIT=mid $G $T/casa-cogumelo.glb saida/casa-cogumelo $D/casa-cogumelo.png 16000 5000 1600 1280

# peças novas: uma unidade de altura, de pé no meio da base
CENTER=1 NAME=barraca   $G $T/barraca.glb   saida/barraca   $D/barraca.png   12000 4000 1200 1280
CENTER=1 NAME=carrossel $G $T/carrossel.glb saida/carrossel $D/carrossel.png 20000 6000 1800 1280
CENTER=1 NAME=rampa     $G $T/rampa.glb     saida/rampa     $D/rampa.png     10000 3500 1200 1280
```

</details>

Testamos o caminho em 25/12/2026 com a barraca, a partir dos arquivos deste repositório: levou 20 segundos numa máquina sem placa de vídeo, e a forma e as texturas saíram idênticas às do jogo. Só o sombreado (os normais) muda, porque o script foi ajustado depois.

Copie os arquivos `prop_*` da pasta de saída para `a/`.

### 4. Ajustes à mão

Três peças precisaram de um passo a mais, feito com trechos avulsos de Python que não ficaram guardados:

- **Caverna e túnel** foram recuados no eixo z (+0,14 e +0,13, em unidades da peça), para os goblins não nascerem dentro da soleira.
- **A rampa** sai reta, mas a Paina anda numa curva. Cada versão foi dobrada com esta conta, e depois os normais foram refeitos:

```python
# p: pontos da peça, com uma unidade de altura
x = -p[:, 0] * 4.5
z = .2 - (.7 + p[:, 2]) * 6.67
t = np.clip(-z / 9, 0, 1.05)
y = p[:, 1] * 4.5 + (2.6*t*t + .05 - 1.4 - 2.88*t)
```

### 5. Ligue no jogo e compare

O tamanho de cada peça é o `h` em `js/natal.js`: caverna 10.54, portão 10.98, túnel 9.24, ruína 8.93, barraca 4.6, carrossel 7.2 e rampa 1. O lugar é em `js/vale.js`.

Tire uma foto do jogo com a peça antiga e outra com a nova, no mesmo ponto e na mesma luz, ao lado do desenho. **Só troque se a nova ganhar.** No dia 25 geramos 16 e ficamos com 13: a ponte era curta demais para o lago, a árvore grande perdia as luzes, e o trenó antigo já estava melhor. No dia 26 geramos mais dez e ficaram duas, os presentes e o arbusto com neve. A árvore recusada também voltou, com a frente espelhada nas costas, a cor corrigida, 42 pontos de luz e a estrela acesa.

![A praça com a árvore e os presentes novos](img/praca.jpg)

![Antes e depois das primeiras peças](img/tripo-antes-depois.jpg)

![O mercado e a rampa](img/tripo-mercado.jpg)

### 6. Dê o acabamento

O modelo sozinho não basta. Estas quatro coisas fizeram as peças parecerem do mesmo mundo, e estão em `js/natal.js`:

- **O mesmo feltro em tudo**, com o tamanho do ponto medido no mundo, e não na peça. Antes ele esticava e sumia nas grandes.
- **A mesma neve**, na cor da neve do chão.
- **Neve acumulada na base**, para a peça parecer assentada.
- **Algo dentro dos vãos.** Uma entrada só preta parece inacabada: pusemos volume, presentes, cristais e luz ao fundo.

![Antes e depois do acabamento](img/acabamento.jpg)

![Dentro da caverna e do túnel de gelo](img/interiores.jpg)

## O que não sai idêntico

- Os geradores não usaram semente fixa. Pedir de novo dá outra peça, parecida. Por isso guardamos os originais.
- A lanterna foi a primeira, convertida com uma versão anterior do script e uma máscara pintada à mão para as janelas acesas. Nem a máscara nem o comando exato ficaram guardados.
- Lanterna, caverna, túnel, pedra, barraca, carrossel e rampa foram convertidas antes de um ajuste no script. Hoje a forma e a cor saem iguais, com o sombreado um pouco mais liso.
- Os modelos do Meshy, do Seed3D e do TRELLIS.2 serviram só para a comparação e estão em `tools/models3d/comparacao`.

## Quanto custou

Cerca de US$ 5 no Tripo e US$ 3 nos testes do Meshy e do TRELLIS.2, mais o Seed3D, cujo preço não confirmamos. A página do Tripo no fal.ai marca o modelo como de uso comercial. Confira os termos antes de usar no seu projeto.
