# Como criamos um jogo que as pessoas querem jogar

*Sarabatana é um jogo de navegador em que a Paina, uma bichinha branca e fofa, defende a fábrica do Papai Noel soprando bolas de neve em goblins. Foi feito em menos de três dias, de 22 a 25 de dezembro de 2026, por uma pessoa conversando com uma inteligência artificial.*

![Paina na frente da fábrica do Papai Noel, com o Breu chegando](img/heroi.jpg)

O João pedia, jogava e dizia o que sentia. O Claude, a IA da Anthropic, desenhava, programava, testava e corrigia. Quase nenhuma instrução foi técnica. As que mais mudaram o jogo foram frases como "ainda tá bem feio", "a Paina morre do nada" e "isso prenderia as pessoas por muito tempo?".

Este texto conta o que aconteceu, o que deu errado e o que levamos disso.

**Uma ressalva antes de começar.** O título é a meta, não um resultado medido. Até agora, quem jogou e opinou foi basicamente o João. Não temos dados de quanto tempo as pessoas ficam, nem de quantas voltam, e a dificuldade não foi ajustada com outros jogadores. O que está aqui é o que fizemos para chegar lá e o que ainda falta provar.

**Se você só tem um minuto, os aprendizados são estes:**

1. Escolha o visual com um desenho antes de fazer qualquer coisa em 3D.
2. Compare sempre com a tela real do jogador, lado a lado com o desenho e com a versão anterior.
3. Leve a sério o que o jogador sente, mas procure a causa. Ela raramente está onde parece.
4. Morrer é aceitável. Morrer sem entender o motivo, não.
5. Teste as ferramentas com a mesma peça, na mesma luz, e fique com a melhor, mesmo que seja a antiga.
6. Mude uma coisa por vez quando não souber o que está errado.
7. Ser divertido e dar vontade de voltar são problemas diferentes.
8. Peça à IA uma opinião honesta, e não só um serviço.

---

## 1. Realista demais, e feio

O ponto de partida era um jogo simples de navegador: um bicho branco com uma zarabatana numa floresta de sequoias. O primeiro pedido foi melhorar muito o visual, com cara de jogo grande. Saiu isto:

![A primeira tentativa, realista e escura](img/realista.jpg)

Tecnicamente havia muito trabalho ali: luz atravessando as árvores, névoa, pelo. O João olhou no celular e respondeu:

> "Tá muito feio. Ao invés de super-realista, faça algo super legal e bonito."

Ele tinha razão. O realismo cobra perfeição, e num celular ele vira uma mancha escura. Um estilo próprio, claro e fofo, perdoa mais e fica na memória.

**O que aprendemos:** "mais realista" não é o mesmo que "mais bonito". Num jogo pequeno, um estilo definido vale mais do que detalhe.

## 2. Primeiro o desenho, depois o jogo

Mudar para um estilo colorido não resolveu de imediato. O bicho continuava feio, os cenários pareciam crus, e cada rodada gastava horas para melhorar um pouco. Chegamos a oferecer três bichos diferentes, já modelados. O João escolheu o Floco, o primeiro, mas o conjunto seguia ruim.

![As três opções de bicho](img/tres-opcoes.jpg)

A virada veio com esta bronca:

> "Ainda ruim. Melhore tudo 100 vezes. Pare, pense e, se precisar, crie imagens."

Paramos de programar e fizemos só desenhos: como seria uma cena perfeita desse jogo? Quando o desenho certo apareceu, a reação foi outra: "Esse sim! Isso aí é animal mesmo."

A partir daí, aquele desenho virou a régua. Nada mais era avaliado com "ficou bom?", e sim com "está perto do desenho?". Essa pergunta tem resposta.

![À esquerda, o jogo; à direita, o desenho que servia de alvo](img/jogo-e-desenho.jpg)

O João também pediu que toda imagem viesse com três versões lado a lado: antes, agora e o alvo. Parece detalhe, mas foi uma das regras que mais ajudou, porque acaba com a impressão de que "melhorou" quando só ficou diferente.

[Aqui está a evolução inteira](evolucao.jpg), do jogo original até o alvo, com o horário de cada etapa.

**O que aprendemos:** um desenho custa segundos, um modelo 3D custa minutos ou horas. Erre no desenho. E aprove com a câmera do jogo, no celular, porque uma peça linda de perto pode sumir na tela.

## 3. O jogador descreve o sintoma, não a causa

Boa parte do trabalho foi traduzir uma sensação em um defeito. Alguns casos:

| O que o João disse | O que era | O que mudou |
|---|---|---|
| Um clarão azul "na tela toda, super rápido", andando e atirando ao mesmo tempo | O jogo baixava a qualidade sozinho para não travar, e a troca limpava a tela por um instante | A troca deixou de apagar a imagem |
| Um print com a perna circulada | Ao andar, a perna puxava a barra da roupa. O Claude, na primeira vez, achou que fosse uma folha | A roupa passou a obedecer menos à perna |
| "Tá tudo muito igual" | Os goblins e as árvores eram cópias | Tamanhos, cores e formatos variados |
| "Às vezes a Paina morre do nada" | Metade das vezes nem era ela | Contamos logo abaixo |
| "O mouse e a mira parecem duas coisas diferentes", no iPad | O iPad não deixa um jogo prender o cursor. Eram mesmo duas coisas | A mira virou o próprio cursor, e a câmera gira aos poucos |
| "As ondas talvez estejam muito rápidas" | Os goblins de cada onda entravam quase todos em 10 segundos | Grupos de cinco com pausa, e 8 segundos de descanso em vez de 3 |
| "Tem algo estranho", com a Paina quase preta no iPhone | Provavelmente memória: as peças novas pesavam demais | Texturas menores no celular. O João confirmou que resolveu |

![A passada depois do conserto: a roupa não é mais puxada](img/passada.jpg)

### "A Paina morre do nada"

Esta foi a queixa mais importante de todas, e a mais fácil de responder errado. O caminho óbvio seria dar mais vida para a Paina.

Em vez disso, simulamos partidas anotando cada golpe. Em metade delas, quem caía era a **fábrica**, o que também encerra o jogo, mas a tela mostrava a Paina desabando sem explicar nada. Na outra metade, a maioria dos golpes vinha de fora da tela, e dois seguidos a derrubavam em um segundo.

O problema não era a dificuldade. Era falta de informação. Então:

- a fábrica ganhou um final próprio, e avisos em 50%, 25% e 10%;
- a tela passou a mostrar de onde veio o golpe;
- depois de um golpe, a Paina fica protegida por quase um segundo;
- com vida sobrando, nenhum golpe a derruba direto: ela fica no último coração, em câmera lenta;
- a tela final diz o que derrubou você.

### O que ninguém reclamou, mas estava errado

Numa das noites, o João foi dormir com um pedido: "Quero acordar com um jogo bem melhor em todos os sentidos. Me surpreenda." Em vez de enfeitar, medimos o básico, e o básico estava quebrado:

- nenhum sopro curto acertava um goblin correndo de lado;
- 68% dos dardos atravessavam troncos finos;
- os goblins andavam no fundo do lago;
- na cabeça do brutamontes, 71% da área não contava como cabeça.

Ninguém tinha apontado nada disso. Quem joga só sente que "não encaixa". Depois do conserto, 24 de 24 sopros curtos acertaram o goblin de perto, e nenhum dardo do teste passou pelo tronco.

**O que aprendemos:** acredite no sintoma e desconfie do diagnóstico, inclusive do seu. Antes de mudar a dificuldade, confira se o jogador entende o que aconteceu. E meça o que parece óbvio.

## 4. Um tema com objetivo claro

Na véspera do Natal, o João propôs uma edição especial: a Paina protegendo a fábrica de brinquedos do Papai Noel. A ordem que ele pediu virou nosso método: **primeiro as imagens, depois um pedaço pequeno, e só então o jogo inteiro.**

O tema trouxe mais do que neve. Antes, a Paina caçava goblins numa floresta. Agora há algo para defender, e qualquer pessoa entende em segundos. Várias ideias dele encaixaram aí: bolas de neve no lugar dos dardos, gelo no lugar de fogo, capivaras que largam ajuda enquanto fogem.

O vilão que ele imaginou primeiro era o Grinch. Como é um personagem protegido, criamos o Breu, um acendedor de lampiões que apaga as luzes, e trouxemos o Krampus, que é folclore.

### O mapa que ficou "muito simples e pequeno"

Com a fábrica no centro, o vale antigo ficou grande demais. Desenhamos um menor, e o João respondeu: "Gostei até do desenho, mas muito simples e pequeno." Como era só um desenho, refazer custou cinco minutos, e não um dia.

![O primeiro desenho do mapa e o que foi para o jogo](img/mapa-dois-desenhos.jpg)

O primeiro era simétrico, com quatro cantos iguais. O segundo tem seis lugares com motivo para existir: a rampa do trenó serve para saltar e planar, a ponte é um atalho, a feirinha dá cobertura.

### Menos coisas na tela

O João também reclamou dos comandos: muita informação e pouco espaço para dois polegares. O Claude foi estudar interface de jogos e voltou com três falhas que os dois tinham deixado passar: o objetivo não estava claro, a fábrica caía sem aviso e o final não dava vontade de tentar de novo. A tela ficou mais limpa, os botões somem quando não são úteis, e o fim da partida ganhou o botão grande de tentar outra vez e um cartão para mandar aos amigos.

![Menu, partida, escolha de presente e Oficina](img/telas.jpg)

**O que aprendemos:** um bom tema explica as regras sozinho. E quando algo sair "simples demais", descubra isso num desenho.

## 5. A busca pelo 3D que chegasse perto do desenho

Aqui está a parte com mais tentativa e erro. Passamos por seis jeitos de transformar um desenho em peça de jogo:

| Jeito | Como foi |
|---|---|
| Esculpir por código | Serve para formas simples. Os personagens pareciam balões |
| Gerador no Mac do João (Pixal3D) | O primeiro resultado bom, e de graça. Mas uma peça levava de 10 a 90 minutos, e o Mac precisava ficar ligado |
| 3D Builds, do Claude | Bem melhor que o nosso código. A pintura foi feita por cima |
| Fable, outro modelo da Anthropic | A mais fiel ao desenho, vista de frente. O lado e as costas só espelhavam a frente |
| Meshy, pelo fal.ai | Muito bom, por cerca de US$ 1,20 a peça |
| **Tripo, pelo fal.ai** | **O escolhido.** Volume de verdade em toda a volta, por US$ 0,40 e um minuto e meio cada peça |

Dois momentos dessa busca merecem ser contados.

**O Claude errou, e o João insistiu.** Quando ele sugeriu o 3D Builds, a resposta foi que o ganho seria pequeno, porque a ferramenta é feita para objetos físicos. Ele pediu para testar mesmo assim, lado a lado. O 3D Builds ganhou do nosso código com folga. Sem a insistência, teríamos ficado com a versão pior por causa de uma opinião bem escrita.

**A comparação decidiu, não a ferramenta.** Fizemos a mesma lanterna de vários jeitos e pusemos todas no mesmo lugar do jogo, na mesma luz:

![A mesma lanterna, em sete versões, dentro do jogo](img/lanterna-geradores.jpg)

A resposta ficou evidente em segundos. Depois disso, geramos 16 peças no Tripo e **13 entraram no jogo**. A ponte, a árvore grande e o trenó novos perderam para os que já estavam lá e ficaram de fora, apesar de pagos.

![Peças feitas no Tripo](img/tripo-dez-pecas.jpg)

A conta dessa etapa foi de uns US$ 5 em Tripo e US$ 3 nos outros testes, sem contar um gerador cujo preço não conseguimos confirmar.

O passo a passo, com os comandos, está no [guia do fal.ai](GUIA-FAL.md).

**O que aprendemos:** compare ferramentas com a mesma peça, dentro do produto. Peça nova não entra por ser nova. E um teste barato vale mais do que uma opinião, principalmente quando a opinião é da IA.

## 6. "Não sei se é luz, sombra ou textura"

Com as peças novas no lugar, algo ainda não convencia. O João descreveu assim:

> "Falta um pouquinho de cuidado, um pouquinho de detalhe. Não sei se é luz, não sei se é sombra, não sei se é textura."

Em vez de mexer em tudo, testamos uma coisa por vez, na mesma cena. A luz não era o problema. O que faltava era **textura** e **encaixe**:

- o jogo tem um padrão de feltro em tudo, mas ele esticava junto com a peça e sumia nas grandes;
- a neve das peças era lilás, e a do chão, branca;
- as peças pareciam pousadas no chão, sem neve acumulada na base.

![Antes e depois do acabamento](img/acabamento.jpg)

Nessa mesma conversa ele perguntou: "Talvez pegadas que somem? Ou isso pesaria muito?" Não pesou, porque são marcas planas, em número limitado, e as antigas vão sumindo. São pequenas e fazem o mundo parecer vivo.

**O que aprendemos:** quando ninguém sabe dizer o que está errado, isole. Mudar tudo junto pode até melhorar, mas você não descobre por quê.

## 7. Divertido não é o mesmo que dar vontade de voltar

No dia 25, com o jogo bonito e funcionando, o João fez a pergunta que dá nome a este texto:

> "Você acha que esse jogo prenderia as pessoas jogando por muito tempo? Por quê? O que mudaria?"

A resposta honesta foi: **por muito tempo, ainda não.** O jogo segurava bem as primeiras partidas, mas dava poucos motivos para voltar no dia seguinte:

- nada ficava de uma partida para a outra;
- as partidas eram parecidas;
- os bônus só somavam força, sem mudar o jeito de jogar;
- não havia com quem se comparar.

Cada problema virou uma mudança:

| Problema | O que entrou |
|---|---|
| Os bônus só somavam | **Combinações.** Certos pares de presentes se juntam numa carta dourada que muda o jogo. São oito: uma vira bola de neve gigante, outra faz o gelo passar de goblin em goblin |
| Nada ficava | **Oficina.** Cada partida dá sementes, que compram sarabatanas diferentes, cachecóis e melhorias da vila. Há sempre três missões abertas |
| Partidas parecidas | **Surpresas.** A cada três ou quatro ondas vem algo fora do padrão: guerra de neve, nevasca, lua que faz pular alto, um gatuno dourado |
| Sem comparação | **Desafio do dia.** O mesmo vale, as mesmas ondas e os mesmos presentes para todo mundo naquele dia, com um cartão do resultado para mandar aos amigos |

![Combinação, coleção de combinações, Oficina e missões](img/motivos-para-voltar.jpg)

![Uma surpresa, o começo do desafio do dia e o cartão do resultado](img/surpresa-e-desafio.jpg)

*Os números do cartão são de exemplo.*

### O que decidimos não fazer

Existem formas conhecidas de prender gente que funcionam contra o jogador. Deixamos de fora energia que acaba, espera forçada e punição para quem passa um dia sem jogar. No Sarabatana, um dia perdido não custa nada, e o desafio pode ser tentado quantas vezes quiser. A ideia é que a pessoa volte porque quer.

Depois dessa rodada, o João jogou de novo e escreveu: "Tá bom de jogar."

**O que aprendemos:** o que traz alguém de volta é variedade, algo que se acumula e alguém para desafiar. Gráfico chama para a primeira partida, mas não para a décima.

## 8. Como foi trabalhar com uma IA

O João disse que o jogo era também um jeito de "aprender a trabalhar com você e ver o que você faz bem ou não". O balanço, com sinceridade:

**O que funcionou bem**

- Transformar uma ideia solta em algo jogável no mesmo dia.
- Fazer várias coisas ao mesmo tempo: enquanto o mapa era montado, a trilha era composta e o vídeo, filmado.
- Medir e caçar defeitos, repetindo partidas simuladas sem cansar.
- Criar referências: desenhos, mapas, fichas de personagem.

**O que funcionou mal**

- **Gosto.** A IA entregou várias versões feias achando que estavam boas. Quem reconhecia o bonito era o João.
- **Animação.** O Papai Noel correu com um braço travado no alto, e foi preciso o João apontar mais de uma vez.
- **Sentir o jogo.** Ela não segura o celular nem escuta a música. A trilha foi conferida por medição, e o ajuste fino de ritmo e controle veio sempre de quem jogou.
- **Certeza demais.** O caso do 3D Builds não foi o único palpite que o teste derrubou.

**Como pedir para render mais**

- Diga o que sentiu, com um print. Um círculo em volta do defeito vale mais que um parágrafo.
- Rejeite sem rodeios. "Ainda ruim" com um motivo curto ajudou mais do que elogio educado.
- Peça alternativas e escolha. É mais fácil apontar a melhor de três do que descrever a ideal.
- Pergunte a opinião, e peça o porquê.
- Mande testar o que ela descartou.

## 9. O que ainda não sabemos

- **Se prende mesmo.** Só vale quando outras pessoas jogarem. O teste mais barato é mandar o link para cinco amigos, sem explicar nada, e ver onde travam e se abrem de novo no dia seguinte.
- **Se a dificuldade está justa.** Robôs jogaram muitas partidas, mas robô não se irrita nem desiste. O dano na fábrica cresce muito a partir da onda 14, e não sabemos como uma pessoa se sai ali.
- **Como roda em outros celulares.** O jogo foi testado de verdade no iPhone e no iPad do João. O resto foi simulado.
- **Se os números da Oficina estão certos.** Preços e recompensas foram definidos no bom senso.

Se você jogar, é disso que mais precisamos: o que sentiu, em que momento, e se deu vontade de tentar outra vez.

---

**Quer ir além?**

- [Jogar](https://claude.ai/artifact/16vvuGd39mHsvM7aJTyYjE)
- [Como cada modelo é feito, do desenho ao jogo](MODELOS.md)
- [Como gerar peças 3D com o fal.ai](GUIA-FAL.md)
- [Os prompts e os pedidos, do jeito que foram escritos](PROMPTS.md)
