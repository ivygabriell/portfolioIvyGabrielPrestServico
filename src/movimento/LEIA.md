# O movimento comum: contrato de uso

O exemplo inteiro, que compila e é testado, está em `exemplo.tsx`; uma seção de verdade, em `src/secoes/ia/`. O bot e o laço de quadros têm o contrato em `bots.ts`.

## O movimento chega depois da abertura

O código que move as seções fica num arquivo à parte, `src/secoes/movimentos.ts`. O navegador o pede na primeira interação da pessoa: rolar, mover o ponteiro, tocar ou usar uma tecla. A página que já abre rolada o pede na hora. O porquê e os números estão em `processo/decisoes/004-movimento-depois-da-abertura.md`.

Para uma seção entregar o movimento dela:

1. Deixe o código num arquivo da seção, como `cena.ts`: uma função que recebe os elementos, liga e devolve o desligar.
2. Acrescente uma linha em `src/secoes/movimentos.ts`: `export { ligarCena as ligarIa } from './ia/cena';`. O nome diz a seção.
3. No componente, ligue num efeito, e não importe esse arquivo de outro jeito:

   ```tsx
   useEffect(() => {
     const { current } = cena;
     if (current) return quandoChegar(({ ligarIa }) => ligarIa(current));
   }, []);
   ```

Se o movimento é de um elemento só, ele pode ir direto no ref, criado fora do componente: `const trazerPlaca = refQueChega('trazerPlaca');`.

O `import type` pode: ele não pesa. O `abertura.test.ts` falha com o nome do arquivo que voltar para a abertura, também o que não está no `movimentos.ts`. O que precisa ficar nela entra na lista `FICAM` do teste, com o motivo.

O que a seção precisa garantir:

- **Antes de o arquivo chegar, a seção está inteira e parada, e tudo o que responde ao toque responde.** Ele pode atrasar ou não chegar nunca. Não esconda nada à espera dele.
- **O que já está à vista quando ele chega não se esconde nem muda de lugar.** A cena que a pessoa já vê fica pronta, sem tocar. As peças daqui já fazem isso. A exceção é a cena que se repete: ela pode começar já à vista, se partir do estado completo, sem esconder nem mudar nada de lugar, e com a rolagem calma, pelo `quandoCalma`.
- **Ligue sobre o estado de agora, lido da tela**, e não sobre o de quando a seção montou: a pessoa pode já ter aberto outro item. Não repita a troca que já aconteceu.
- **A parte que segura a página fica na abertura**, num arquivo só dela: o que impede a página de andar num toque, ou o que muda a altura da seção. O resto chega depois.
- **Um botão que só serve com o movimento** aparece quando a cena liga, com o lugar guardado. Quem marca é a cena, ao lado do `addEventListener` do clique: `botao.dataset.liga = ''`, e o desligar tira a marca. No CSS da seção, `.meu-botao:not([data-liga]) { visibility: hidden; }`. O exemplo é "Ver de novo", em `src/secoes/sob-medida/`.
- **Um bot que o movimento põe no lugar** só aparece depois de posicionado, pela medida que o próprio movimento escreve: `.bot:not([style*='--x']) { visibility: hidden; }`. Antes disso, ele estaria no lugar errado e saltaria.
- O movimento da primeira tela não espera: importe o `bots.ts` direto, como a página não encontrada. O `calma.ts`, o `quando-parar.ts`, o `aperto.ts`, o `entrada.ts` e o `letras.ts` só entram pelo `movimentos.ts`.

## O que usar

| Para                       | Use                                                                      | Quando acontece                              |
| -------------------------- | ------------------------------------------------------------------------ | -------------------------------------------- |
| Título de seção            | o `Secao`, que já faz, ou `<h2 ref={tituloQueSobe}>`                     | metade do título à vista                     |
| Lista ou grupo de blocos   | `<ul ref={blocosEmSequencia}>`; cada filho direto é um bloco             | o grupo toca a tela                          |
| Botão com letras que giram | o `BotaoConversa`, que já faz, ou `ref={letrasQueGiram}`                 | o mouse chega; o toque e o teclado não giram |
| Cena que anda sozinha      | `quandoCalma(cena, comecar)`, no arquivo da cena, que devolve o desligar | metade da cena à vista, com a rolagem calma  |

Os `ref` da tabela vêm do `refs.ts`.

## O que já vem pronto

- Cada entrada acontece uma vez e não desloca a página.
- O estado escondido (`data-espera`) é posto pelo script, só no que está fora da tela. Sem script, no papel e com movimento reduzido, tudo aparece no lugar. O que já está à vista quando o script chega não se move.
- O texto de verdade nunca sai da página: por cima dele se move uma cópia, que só existe durante o movimento e não é texto para o leitor de tela, a busca nem o `textContent`.
- Enquanto os blocos entram, o navegador não segura a rolagem por eles, e a página não anda junto. Depois, ele volta a segurar.
- O foco do teclado dentro de um bloco o mostra na hora. Enquanto a pessoa aperta um bloco que ainda entra, a entrada para onde ela o vê, por até 600 ms, e o clique vale. O aperto num bloco que ainda espera mostra todos no lugar, sem movimento.

## O que a seção cuida

- **O CSS parado é o desenho final.** Não esconda nada no estilo à espera do script. A cena só sai do final depois que o `comecar` roda, e volta a ele.
- Com movimento reduzido, o `comecar` não é chamado. Se a pessoa reduz o movimento no meio da cena, quem para é a seção.
- A cena que passa de 5 segundos ou se repete precisa de um botão que a pausa (WCAG 2.2.2).
- `quandoCalma(cena, comecar, 0.3)` muda quanto da cena precisa estar à vista. A mais alta que a tela conta pela parte da tela que ocupa.
- `quandoParar(parte, comecar)` começa a cena 1 segundo depois de a rolagem parar com só um pedaço à vista. Use junto com o `quandoCalma`, e desligue os dois quando ela começar ou sair. Serve à cena que espera vazia ou escondida: IA, Serviços, Sob medida e Chamada final.
- `acompanharAperto(alvo, { apertar, soltar, prazo })` avisa quando a pessoa aperta algo no alvo e 100 ms depois de ela soltar. Use quando o que se move leva junto um link ou um botão: pare o movimento no `apertar` e siga no `soltar`. O `prazo` é o máximo da parada, para quando o aviso de soltar não vem. Os blocos em sequência já fazem isso.
- O título e o botão têm um estilo só: uma palavra de outra cor ou peso lá dentro ganharia, no movimento, o estilo do título. Um texto em `.so-leitor` pode ficar lá dentro: ele não se move nem aparece.
- Os blocos são os que existem ao montar. Um grupo que muda os filhos depois não anima os novos.
- Para um aparelho entrar em sequência, o bloco é o elemento em volta do `<Aparelho>`, nunca uma parte de dentro da tela. A espera do bloco é passageira: para trocar de tela, vale a receita de `src/aparelhos/LEIA.md`, sem `opacity`.
- O `ref` já é a função. Quem também precisa do elemento o pega por outro caminho, como o elemento de fora.
- Não crie outro `requestAnimationFrame`: o que precisa de um passo por quadro usa o `movimento` do `animarBots`. A exceção é o `src/secoes/segurar.ts`, de Serviços e Dúvidas, que segura a página no toque e quando o tablet gira: ele fica na abertura, antes de o laço dos bots da seção chegar, e só pede quadros durante a troca, até ela parar. Em Serviços, nenhum item muda de tamanho, e um `ResizeObserver` não avisaria.

## Nos testes

- No jsdom, chame `await act(interagir)`, do `interagir.ts`, depois de montar: ele faz a primeira interação e espera o arquivo.
- No navegador, a guarda de `tests/tela/apoio/tela.ts` interage quando a página carrega. Para ver a abertura parada, `test.use({ interage: false })`.
- No jsdom faltam `IntersectionObserver` e `matchMedia`: troque os dois, como em `exemplo.test.tsx`.
- No navegador, `violacoesDoAxe` passa pela página antes de medir e falha se um título ou bloco continuar escondido. Essa passagem é rápida e não inicia a cena calma: a seção que tem uma mede também o estado depois do `comecar`.
