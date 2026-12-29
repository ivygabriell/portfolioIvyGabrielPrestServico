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
