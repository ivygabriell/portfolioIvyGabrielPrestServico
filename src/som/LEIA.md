# Som de clique: contrato de uso

Um ouvinte só, no documento, decide o som de cada clique (R-22). A seção marca o elemento com `data-som` e não importa nada de `src/som/`.

```html
<button data-som="etapa" aria-pressed="false">Entender</button>
<button data-som="etapa" aria-pressed="true">Desenhar</button>
<button data-som="etapa" aria-pressed="false">Construir</button>
<button>Ver de novo</button>
```

Clicados na ordem, eles fazem a primeira nota de `etapa`, o toque curto, a terceira nota de `etapa` e o toque curto. Um teste lê este exemplo.

| Marca      | Onde                                                       |
| ---------- | ---------------------------------------------------------- |
| `servico`  | as opções do topo                                          |
| `frase`    | as frases de Serviços                                      |
| `etapa`    | as etapas de Sobre mim                                     |
| `aba`      | as categorias de Trabalhos                                 |
| `trabalho` | cada trabalho                                              |
| `duvida`   | as perguntas de Dúvidas                                    |
| nenhuma    | todo outro link ou botão, com o toque curto                |
| `comeca`   | "Vamos começar". O `BotaoConversa` já a põe                |
| `bot`      | cada bot. O `Bot` já a põe                                 |
| `menu`     | o botão do menu, no cabeçalho                              |
| `proprio`  | o botão do som e o do tema, que tocam quando o estado muda |

- A nota muda com a posição do elemento entre os que têm a mesma marca na página, na ordem do HTML. Depois da última, volta à primeira.
- O elemento marcado que já está escolhido ou aberto no momento do clique (`aria-pressed="true"` ou `aria-expanded="true"`) faz o toque curto. O `aria-disabled` não o cala.
- Um nome fora da tabela também faz o toque curto, sem erro. Confira a marca no teste da seção.
- Ponha a marca no botão ou no link, e não no desenho de dentro. Um bot dentro de um botão faz o som do bot.
- Rolagem, mouse por cima e cena que anda sozinha não fazem som. Um `click()` pedido por script faz: não o use para animar.
- Nenhuma informação pode existir só no som.

## No celular

- O áudio abre quando o dedo solta. Encostar e rolar não o abrem, porque [o navegador não aceita esses gestos](https://html.spec.whatwg.org/multipage/interaction.html#user-activation-processing-model).
- O som sai em até 0,3 segundo ou não sai. Só o toque com o dedo, enquanto o aparelho liga o áudio, tem até 1 segundo, e um gesto novo o cancela.
- O estado do áudio não prova que ele toca: no iPhone, ele pode dizer `running` [com o relógio parado](https://bugs.webkit.org/show_bug.cgi?id=276687). O tocador olha o relógio, o `currentTime`. Se ele não anda em 0,3 segundo depois de um som, o som é desligado, para não sair atrasado. O gesto seguinte fecha esse áudio e abre outro.
- O áudio que não volta de uma pausa ou interrupção é trocado depois de 1 segundo parado. Se a troca não adianta, a espera dobra, para o aparelho que só é lento ter tempo de ligar.
- O que o tocador não percebe: o relógio anda e nada sai, o outro caso do mesmo defeito do iPhone. [Quem relatou](https://bugs.webkit.org/show_bug.cgi?id=276687#c0) só resolveu fechando a aba e abrindo outra.
- O som toca também no silencioso, no volume normal de mídia. É decisão da pessoa, de 2026-12-31. O gesto que abre o áudio pede o tipo `playback` em [`navigator.audioSession`](https://www.w3.org/TR/audio-session/). Onde ele não existe, nada muda.
- Em troca, a música de outro aplicativo pode parar no primeiro toque. Carregar a página, encostar e rolar não pedem o tipo. Não o peça fora de um gesto.
- Quem desliga o som ou esconde a aba devolve o tipo a `auto`, e o áudio pausa. O `auto` vem antes da pausa: com um tipo escolhido, [o WebKit segura a sessão](https://github.com/WebKit/WebKit/blob/main/Source/WebCore/platform/audio/MediaSessionManagerInterface.cpp) mesmo com o áudio pausado. Ao desligar, a pausa espera 2 segundos, para o som de desligar sair inteiro.
- A música pode voltar, mas não sozinha em todo aplicativo: isso é do iPhone e do aplicativo dela.
- Não feche o microfone em `Permissions-Policy`, no `public/_headers`: [o WebKit passaria a ignorar o tipo](https://github.com/WebKit/WebKit/blob/main/Source/WebCore/Modules/audiosession/DOMAudioSession.cpp), sem erro, e o silencioso voltaria a calar o site.
- O áudio de mentira que imita o iPhone está em `iphone.test.ts`. Ele não substitui ouvir num aparelho de verdade.
