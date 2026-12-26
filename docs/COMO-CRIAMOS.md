# Como criamos um jogo que as pessoas querem jogar

**E os prompts para você fazer o seu.**

![Paina defendendo a fábrica do Papai Noel](img/capa.jpg)

Todo mundo está fazendo jogos bonitos, em 3D e realistas. Mas estão fazendo um jogo a que o jogador volta?

O Sarabatana roda no navegador do celular. A Paina, uma bichinha branca e fofa, sopra bolas de neve em goblins para defender a fábrica do Papai Noel. Ele foi feito em menos de três dias, de 22 a 25 de dezembro de 2026, pelo João conversando com o Claude. No dia 26 continuamos trocando o que destoava. Um pedia, jogava e dizia o que sentia. O outro desenhava, programava e corrigia.

O jogo já estava bonito quando percebemos que faltava o principal. As mudanças que vieram depois seguem padrões que já funcionam em jogos que muita gente repete, como Vampire Survivors, Hades e Wordle.

**[Jogue aqui](https://claude.ai/artifact/16vvuGd39mHsvM7aJTyYjE)** · **[Pegue o código, os modelos e os prompts](https://github.com/joaovitor2763/sarabatana-public)**

**O que você vai encontrar:**

1. Como consertar a base, para a pessoa chegar à segunda partida
2. A pergunta que mudou o jogo
3. Bônus que combinam, para nenhuma partida ser igual
4. Algo que fica guardado
5. Surpresas
6. Um motivo para abrir amanhã
7. Como deixar bonito, do desenho ao 3D
8. Como pedir para render mais

*As imagens de conversa são recriações, com as palavras originais. Os prompts marcados como "adaptado" foram reescritos para servir ao seu jogo. Os nossos, sem retoque, estão em [PROMPTS.md](PROMPTS.md).*

---

## Passo 1: Conserte a base

Ninguém volta a um jogo que parece injusto. Depois das primeiras partidas de verdade, o João reclamou:

![O João diz que a Paina morre do nada](img/conversa-morre-do-nada.jpg)

O caminho fácil era dar mais vida a ela. Em vez disso, simulamos partidas e anotamos cada golpe. Em metade delas, quem caía era a **fábrica**, e a tela não explicava nada. Na outra metade, a maioria dos golpes vinha de fora da tela.

Não era dificuldade, era falta de informação. Agora a tela mostra de onde veio o golpe, a fábrica avisa quando está em perigo e o fim diz o que derrubou você.

Depois veio o ritmo: "as ondas talvez estejam muito rápidas". Os goblins entravam quase todos em 10 segundos. Passaram a vir em grupos de cinco, com 8 segundos de descanso entre as ondas.

**Prompt (adaptado):**

```text
Joguei e senti que [o que você sentiu, por exemplo: morro do nada].

Não mude a dificuldade ainda. Primeiro simule várias partidas e registre
cada dano: de onde veio, se estava na tela e o que encerrou a partida.
Me diga a causa com números. Depois corrija, começando pelo que faz o
jogador não entender por que perdeu.
```

**Leve com você:** perder é aceitável. Perder sem entender, não.

## Passo 2: Faça a pergunta difícil

No dia 25, com o jogo bonito e rodando liso, o João não pediu mais nada bonito. Perguntou isto:

![O João pergunta se o jogo prenderia as pessoas, e o Claude responde que ainda não](img/conversa-prenderia.jpg)

Foi a mensagem mais importante do projeto. Ela pede uma opinião, um motivo e uma mudança, e dá espaço para ouvir "não". Cada defeito da lista virou um dos próximos quatro passos.

| O que fazia largar | O que entrou |
|---|---|
| Os bônus só somavam | Presentes que combinam |
| Nada ficava de uma partida para a outra | Oficina |
| As partidas se pareciam | Surpresas |
| Faltava alguém com quem se comparar | Desafio do dia |

**Prompt (adaptado):**

```text
Você acha que este jogo prenderia as pessoas por muito tempo? Por quê?
O que mudaria?

Seja honesto. Liste o que já prende e o que faz largar. Para cada motivo
de largar, proponha uma mudança e diga em qual jogo conhecido ela já
funciona. Ordene pelo que mais muda o jogo.
Deixe de fora energia que acaba, espera forçada e punição por não entrar.
```

![O João pede para implementar tudo e, 47 minutos depois, diz que está bom de jogar](img/conversa-implemente.jpg)

## Passo 3: Faça cada partida ser diferente

**O padrão:** em [Vampire Survivors](https://en.wikipedia.org/wiki/Vampire_Survivors), a maioria das armas tem uma forma evoluída, que costuma depender de ter o item certo junto. Você joga de novo para montar outra combinação.

**No nosso jogo:** entre as ondas, você escolhe um presente. Antes, quase todos diziam "mais dano". Agora são oito pares que se juntam numa carta dourada. Neve compacta com Ponta de gelo vira uma bola gigante que derruba a fila inteira. Frio em cadeia faz o gelo passar de goblin em goblin.

A coleção mostra os pares que você ainda não achou. É um convite para a próxima partida.

![A carta dourada de uma combinação e a coleção de pares](img/combinacoes.jpg)

**Prompt (adaptado):**

```text
Hoje os bônus do jogo só somam força. Crie 8 pares de bônus que, juntos,
mudam o jeito de jogar, e não só os números.

Quando o jogador tiver os dois de um par, ofereça uma carta especial.
Mostre em cada bônus com qual outro ele combina. Guarde as combinações
descobertas numa coleção, com as que faltam em cinza.
```

## Passo 4: Deixe algo guardado

**O padrão:** em [Hades](https://www.vice.com/en/article/how-hades-made-a-genre-known-for-being-impossibly-hard-accessible), morrer devolve você ao começo, mas também dá a chance de investir em melhorias para a próxima tentativa. Segundo o diretor criativo, "toda partida conta" foi uma frase-chave da criação do jogo.

**No nosso jogo:** cada onda vencida dá sementes, e elas ficam com você mesmo quando a partida acaba. Na Oficina, elas compram sarabatanas que jogam de um jeito diferente, roupas para a Paina e melhorias da vila. E há sempre três missões abertas.

![As sarabatanas e as missões da Oficina](img/oficina.jpg)

**Prompt (adaptado):**

```text
Faça toda partida valer alguma coisa, inclusive as perdidas.

Crie uma moeda que o jogador ganha a cada onda vencida e uma loja no menu.
Venda opções que mudam o jeito de jogar, com vantagem e desvantagem, e
itens só de aparência. Mantenha 3 missões curtas sempre abertas.
Salve no aparelho e teste fechando e abrindo o jogo.
```

## Passo 5: Surpreenda

**O padrão:** o que não dá para prever chama mais. Num [estudo de Princeton](https://www.cs.princeton.edu/research/techreps/920) com um jogo feito para o teste, as pessoas preferiram recompensas variáveis às fixas, com a mesma média. A preferência sumiu quando a variação ficou grande demais, então o segredo é surpreender sem frustrar.

**No nosso jogo:** a cada três ou quatro ondas vem algo fora do padrão. Pode ser uma guerra de neve com munição à vontade, uma nevasca, a lua que faz pular alto ou um gatuno dourado que foge com um prêmio.

![Guerra de neve: muitos goblins e bolas que não acabam](img/surpresa.jpg)

**Prompt (adaptado):**

```text
Depois da onda 7, as partidas ficam parecidas. A cada 3 ou 4 ondas, coloque
um evento que muda a regra por uma onda só.

Quero [4] eventos diferentes entre si: um que dá poder, um que atrapalha,
um que muda o movimento e um com prêmio para quem arriscar.
Anuncie com um nome e uma frase curta. Nunca repita o mesmo em seguida.
```

## Passo 6: Dê um motivo para abrir amanhã

**O padrão:** o [Wordle](https://en.wikipedia.org/wiki/Wordle) tem uma palavra por dia, igual para todos. Ele explodiu depois que ganhou um jeito fácil de compartilhar o resultado: foi de 90 jogadores em novembro de 2021 para mais de 300 mil em dois meses. Antes dele, o [Spelunky](https://www.pcgamer.com/uk/spelunky-gets-competitive-with-the-steam-exclusive-daily-challenge) já tinha uma fase nova por dia, a mesma para todos.

**No nosso jogo:** o Desafio do dia tem o mesmo vale, as mesmas ondas e os mesmos presentes para todo mundo. No fim sai um cartão com o resultado e uma pergunta: "E você?". Ele cabe numa mensagem para um amigo e já leva o código para jogar.

![O começo do desafio do dia e o cartão para compartilhar](img/desafio-do-dia.jpg)

*Os números do cartão são de exemplo.*

**Prompt (adaptado):**

```text
Crie um desafio do dia. Use a data para sortear mapa, inimigos e bônus,
de modo que todos joguem exatamente a mesma partida, sem servidor.

No fim, gere uma imagem para compartilhar com o resultado, a data,
a pergunta "E você?" e um QR code para o jogo.
Quem perder um dia não perde nada.
```

**O que deixamos de fora:** energia que acaba, espera forçada e castigo para quem some. Também prendem, mas contra a vontade. A ideia é a pessoa voltar porque quer.

## Passo 7: Deixe bonito, na ordem certa

O visual faz alguém dar a primeira chance. A nossa primeira tentativa foi realista, escura e feia. O que destravou foi parar de programar e desenhar:

![Do "ta muito feio" ao "esse sim", em três mensagens](img/conversa-desenho.jpg)

**Primeiro, o alvo.** Um desenho custa segundos, e um modelo 3D custa minutos ou horas. Erre no desenho. Depois, compare toda versão com ele.

![À esquerda, o jogo; à direita, o desenho que servia de alvo](img/jogo-e-desenho.jpg)

**Prompt (real, encurtado e com espaços para o seu jogo):**

```text
In-game screenshot mock-up, wide third-person view from behind the hero,
no interface, no text. [your hero] stands in a meadow. Ahead, three goblins
sneak out from behind a rock. World: [your world]. Late golden light with
long soft shadows, clear depth: dark framed foreground, bright middle,
soft blue distance.
```

**Depois, uma imagem por peça.** É dela que sai o 3D.

**Prompt (real, encurtado):**

```text
Redraw exactly this character from the sheet, same design, colours, costume
and vinyl-toy finish, as a single full-body image for 3D modelling: neutral
standing A-pose, facing the viewer straight on, both arms held away from the
body at 40 degrees with open relaxed hands. No ground, no shadow, no text,
transparent background.
```

**Por fim, o 3D.** Fizemos a mesma lanterna em vários geradores e pusemos todas no mesmo lugar do jogo, na mesma luz:

![A mesma lanterna, em várias versões, dentro do jogo](img/lanterna-geradores.jpg)

![O João prefere o Mac e, 37 minutos depois, aprova o Tripo e o Meshy](img/conversa-mac.jpg)

Ficamos com o Tripo, pelo fal.ai: US$ 0,40 e um minuto e meio por peça. Nos dois dias geramos 26 peças de cenário e usamos 16. As outras dez não ganharam das que já estavam no jogo e ficaram de fora, mesmo pagas.

![Peças de Natal feitas no Tripo](img/tripo-dez-pecas.jpg)

A árvore da praça mostra que "não" pode virar "ainda não". No dia 25 ela perdeu, porque vinha sem as luzes. No dia 26 o João mandou um print da antiga e escreveu "Essa árvore tá feia". Voltamos ao modelo recusado, acendemos 42 luzes e a estrela, e aí ele ganhou.

![A árvore e os presentes da praça, dentro do jogo](img/praca.jpg)

**Prompt (adaptado):**

```text
Transforme esta imagem em 3D em [3 geradores]. Coloque todas as versões no
mesmo lugar do jogo, com a mesma luz e a mesma câmera, ao lado do desenho
e da peça atual. Me mostre numa imagem só, com preço e peso de cada uma.
A peça nova só entra se ganhar da atual.
```

O passo a passo, com comandos e custos, está no [guia do fal.ai](GUIA-FAL.md).

## Passo 8: Jogue, sinta e peça

A IA não segura o celular nem sente o ritmo. Isso é com você. Estes dois pedidos são nossos, e só um deles diz onde procurar:

- **Pedido fraco:** "Bem ruim e distorcido."
- **Pedido forte:** "as vezes ela dá um flash tudo azul", "A tela toda , super rápido", "Andando e atirando ao mesmo tempo".

Com o segundo, a causa apareceu: o jogo baixava a qualidade para não travar, e a troca apagava a tela por um instante.

O Krampus, o chefão da quinta onda, levou boa parte de uma manhã de conversa assim. Refizemos o modelo, e o João achou o novo pior: "o Krampus antes era “maior” sabe". A ideia que resolveu também foi dele: "Talvez criar mais imagens deles para o modelo de Ia usar". Desenhamos o bicho mais largo, de frente, de costas e dos dois lados, e geramos o 3D de novo com as quatro vistas. Depois vieram o porrete de verdade e a mão fechada em volta dele, um pedido de cada vez.

![O Krampus antes e depois](img/krampus-antes-depois.jpg)

O que mais rendeu para nós:

- **Mande print.** Um círculo no defeito vale mais que um parágrafo.
- **Peça três opções e escolha.** É mais fácil do que descrever a ideal.
- **Mande testar o que a IA descartou.** O Claude disse que uma ferramenta ajudaria pouco. O João insistiu, e ela ganhou do nosso código.
- **Peça para medir.** Numa noite o pedido foi "quero acordar com um jogo bem melhor". A medição achou que 68% dos dardos atravessavam troncos finos. Ninguém tinha reclamado disso.

**Prompt (adaptado):**

```text
[Print com um círculo no problema]
Quando eu [ação], acontece [o que você vê], [onde na tela] e [por quanto
tempo]. Eu esperava [o que deveria acontecer].
Ache a causa antes de mexer. Mude uma coisa por vez e me mostre antes,
depois e o alvo, lado a lado.
```

---

## Agora é com você

O Sarabatana acabou de sair, feito para você voltar. Jogue uma partida, tente o desafio do dia e mande o cartão para alguém.

- **[Jogar o Sarabatana](https://claude.ai/artifact/16vvuGd39mHsvM7aJTyYjE)**
- **[Repositório com tudo](https://github.com/joaovitor2763/sarabatana-public)**: código, modelos 3D, desenhos, música e vídeos
- [Todos os prompts e pedidos, sem retoque](PROMPTS.md)
- [Guia do fal.ai](GUIA-FAL.md) e [como cada modelo é feito](MODELOS.md)

Se fizer o seu, pergunte cedo: o jogador volta?
