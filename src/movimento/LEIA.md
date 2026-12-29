# O movimento comum: contrato de uso

O exemplo inteiro, que compila e é testado, está em `exemplo.tsx`. O bot e o laço de quadros têm o contrato em `bots.ts`.

| Para                       | Use                                                              | Quando acontece                              |
| -------------------------- | ---------------------------------------------------------------- | -------------------------------------------- |
| Título de seção            | o `Secao`, que já faz, ou `<h2 ref={tituloQueSobe}>`             | metade do título à vista                     |
| Lista ou grupo de blocos   | `<ul ref={blocosEmSequencia}>`; cada filho direto é um bloco     | o grupo toca a tela                          |
| Botão com letras que giram | o `BotaoConversa`, que já faz, ou `ref={letrasQueGiram}`         | o mouse chega; o toque e o teclado não giram |
| Cena que anda sozinha      | `quandoCalma(cena, comecar)`, num efeito, que devolve o desligar | metade da cena à vista, com a rolagem calma  |

## O que já vem pronto

- Cada entrada acontece uma vez e não desloca a página.
- O estado escondido (`data-espera`) é posto pelo script, só no que está fora da tela. Sem script, no papel e com movimento reduzido, tudo aparece no lugar. O que já está à vista quando o script chega não se move.
- O texto de verdade nunca sai da página: por cima dele se move uma cópia, que só existe durante o movimento e não é texto para o leitor de tela, a busca nem o `textContent`.
- O foco do teclado dentro de um bloco o mostra na hora. Enquanto a pessoa aperta um bloco que ainda entra, a entrada para por até 600 ms, e o clique vale.

## O que a seção cuida

- **O CSS parado é o desenho final.** Não esconda nada no estilo à espera do script. A cena só sai do final depois que o `comecar` roda, e volta a ele.
- Com movimento reduzido, o `comecar` não é chamado. Se a pessoa reduz o movimento no meio da cena, quem para é a seção.
- A cena que passa de 5 segundos ou se repete precisa de um botão que a pausa (WCAG 2.2.2).
- `quandoCalma(cena, comecar, 0.3)` muda quanto da cena precisa estar à vista. A mais alta que a tela conta pela parte da tela que ocupa.
- O título e o botão têm um estilo só: uma palavra de outra cor ou peso lá dentro ganharia, no movimento, o estilo do título. Um texto em `.so-leitor` pode ficar lá dentro: ele não se move nem aparece.
- Os blocos são os que existem ao montar. Um grupo que muda os filhos depois não anima os novos.
- Para um aparelho entrar em sequência, o bloco é o elemento em volta do `<Aparelho>`, nunca uma parte de dentro da tela. A espera do bloco é passageira: para trocar de tela, vale a receita de `src/aparelhos/LEIA.md`, sem `opacity`.
- O `ref` já é a função. Quem também precisa do elemento o pega por outro caminho, como o elemento de fora.
- Não crie outro `requestAnimationFrame`: o que precisa de um passo por quadro usa o `movimento` do `animarBots`.

## Nos testes

- No jsdom faltam `IntersectionObserver` e `matchMedia`: troque os dois, como em `exemplo.test.tsx`.
- No navegador, `violacoesDoAxe` passa pela página antes de medir e falha se um título ou bloco continuar escondido. Essa passagem é rápida e não inicia a cena calma: a seção que tem uma mede também o estado depois do `comecar`.
