# 001: telas vivas prontas no HTML, numa ilha que o React não assume

## Status

Aceita. A Lead aprovou a ilha em 2026-12-29, na issue #56.

## Data

2026-12-29

## Contexto

O desenho aprovado mostra telas de sistemas dentro de notebooks e celulares. A página inteira do protótipo tem 28 usos de 21 telas, com 3.876 elementos. O site tem quatro limites que pesam aqui:

- 90 KB de JavaScript, e a página sem telas já usa 73 KB;
- LCP de 2,5 s e TBT de 200 ms;
- CSP só com `'self'`, sem script nem estilo em linha;
- texto nítido, na fonte do site, nas duas línguas.

As telas não respondem a clique e o leitor de tela as ignora. Nada nelas precisa do React no navegador.

## Decisão

Cada tela é um componente que só o build desenha. `src/aparelhos/Ilha.tsx` põe o desenho num `<Suspense>`. No navegador, o conteúdo desse `<Suspense>` espera para sempre, e o React deixa no lugar o HTML que veio pronto. A condição `import.meta.env.SSR` tira o desenho e os textos dele do JavaScript.

Três peças completam a decisão:

- **`progressiveChunkSize: Infinity`, em `src/gerar.tsx`.** Sem a opção, o React manda o conteúdo de um `<Suspense>` grande para o fim do HTML e o move com scripts em linha, que a CSP barra. Com as 28 telas, foram 28 scripts. A [documentação do React](https://react.dev/reference/react-dom/static/prerenderToNodeStream#parameters) a descreve só como "The number of bytes in a chunk".
- **CSS para encolher.** O aparelho tem medidas fixas e uma escala calculada por container queries. A tela pequena é montada com menos largura, o que dá letra maior e menos detalhe.
- **`content-visibility: auto` na tela.** Longe da janela, o navegador não monta o conteúdo. A tela com foto fica de fora: o WebKit só busca a foto do que já montou, e ela chegava depois de a tela aparecer.

## Medidas

A página inteira, com as 28 telas do protótipo, no Mac de desenvolvimento. JavaScript e HTML já compactados, em bytes. LCP e TBT são a mediana de três medidas do Lighthouse de celular, com a CPU 4 vezes mais lenta e o estrangulamento aplicado de verdade (`throttlingMethod: devtools`).

| Forma | JavaScript no começo | HTML | LCP | TBT |
|---|---|---|---|---|
| Sem telas, para comparar | 73.293 | 1.420 | 1.491 ms | 0 ms |
| Componente comum | 89.834 | 18.424 | 1.717 ms | 145 ms |
| Pedaço carregado perto da tela | 74.429, e 92.505 na rede no total | 18.474 | 1.601 ms | 39 ms |
| Shadow DOM declarativo | 73.448 | 18.498 | 1.685 ms | 0 ms |
| Ilha | 73.474 | 18.445 | 1.599 ms | 40 ms |
| **Ilha com `content-visibility`** | **73.474** | **18.445** | **1.556 ms** | **6 ms** |

- **O que falta para a página inteira:** as telas custam 0,2 KB de JavaScript e 17 KB de HTML. Sobram 16 KB de JavaScript para as seções.
- **As telas longe do topo e a primeira pintura:** a página cheia pinta 65 ms depois da página sem telas. A primeira pintura e o LCP foram o mesmo instante em todas as medidas. Os 17 KB a mais de HTML levam cerca de 90 ms nessa rede, o que basta para explicar a diferença. O CSS não a explica: é o mesmo nas duas páginas (11 KB, já com o das telas).
- **Pelo método do CI** (`simulate`), a página sem telas deu 754 ms, e o componente comum e a ilha, 901 ms, com TBT 0 nos três.
- **Num celular bem mais lento** (CPU 12 vezes, `simulate`), o TBT foi de 89 ms no componente comum, 57 ms na ilha e 0 ms na ilha com `content-visibility`. Aqui a variação entre as medidas é grande.
- **O que se repetiu:** uma segunda medida, da revisão de desempenho, com 28 telas numa página, deu LCP de 1,48 s, TBT 0, CLS 0 e 73,9 KB de JavaScript com a ilha. Os 145 ms de TBT do componente comum não se repetiram. O ganho de TBT só aparece com a CPU bem lenta. O que decide a favor da ilha é o JavaScript.
- **O CLS** foi 0 em todas.
- **A hidratação** não deixou aviso no console, no Chromium e no WebKit, com e sem JavaScript.

As medidas usam o desenho do protótipo, porque as telas ainda não existem todas. Cada seção confere as suas com `npm run lhci`.

## Alternativas consideradas

### Componente comum

- A favor: o jeito usual do React, sem regra nova.
- Contra: sobram 166 bytes do limite de JavaScript, antes de qualquer seção.
- Recusada: a primeira seção passaria do limite.

### Pedaço carregado perto da tela

- A favor: começa leve.
- Contra: baixa depois 18 KB de JavaScript para refazer um desenho que já está no HTML.
- Recusada: a conta total passa de 90 KB, e nada na tela precisa desse código.

### Shadow DOM declarativo

- A favor: o TBT foi 0, e o CSS da página não entra na tela.
- Contra: pede um arquivo de CSS a mais, que cada tela liga por dentro e que não segura a pintura, e a tela pode piscar sem estilo. Só existe no Firefox a partir do 123. A seção não consegue animar uma parte da tela.
- Recusada: o ganho de TBT sumiu quando a ilha ganhou o `content-visibility`.

### Imagem ou SVG pronto

- Contra: a letra perde nitidez ou sai da fonte do site, e cada língua pede um arquivo.
- Recusada sem medir, porque contraria o R-15.

## Consequências

- **O comportamento não está escrito na documentação do React.** Ela não diz que o HTML do servidor fica no lugar enquanto o conteúdo espera na hidratação. Se uma versão nova mudar isso, as telas somem depois que o React assume a página. Quem avisa é `src/aparelhos/aparelhos.test.tsx`, que hidrata uma tela e compara o HTML, e `tests/tela/aparelhos.spec.ts`, no navegador. Os dois rodam no CI de todo PR, também no que atualiza o React.
- **Se a opção `progressiveChunkSize` mudar,** voltam os scripts em linha, a CSP os barra e as telas não aparecem. Quem avisa é `src/gerar.grande.test.tsx`, nas duas línguas.
- **A tela não muda depois de pronta.** O `memo` da ilha diz ao React que nada muda. Assim, a seção muda de estado sem apagar a tela, mesmo que alguém esqueça a condição do build, e o esquecimento custa só bytes. Para trocar de tela, a seção monta todas e esconde as outras.
- **A tela só existe se estiver na primeira montagem.** Montada depois, sai vazia. Isso não dá erro no navegador: quem avisa é a guarda dos testes de tela, em `tests/tela/apoio/tela.ts`, que recusa um aparelho vazio em qualquer página. Um contexto do React que muda acima dela também a apaga. As regras estão em `src/aparelhos/LEIA.md`.
- **Um erro de hidratação em qualquer lugar da página apaga todas as telas,** porque o React refaz a página inteira no navegador. O HTML diferente pode vir do nosso código, que os testes de tela acusam, ou de uma extensão de quem visita, que não dá para evitar. O texto da seção continua lá.
- **O React não recebe cliques dados dentro da ilha.** O desenho deixa o clique passar para o elemento de trás.
- **Navegadores antigos:** a escala pede Chrome 111, Firefox 110 ou Safari 16, pelos dados de compatibilidade da [MDN](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Values/atan2). Antes disso o aparelho não encolhe. Sem `content-visibility`, a tela só é montada mais cedo.
- **Sem JavaScript,** as telas aparecem prontas, mas o navegador ignora o `loading="lazy"` e busca todas as fotos no começo.
- **Voltar atrás é barato:** trocar o corpo da `Ilha` por `children`, e tirar a condição de quem a usa, faz das telas componentes comuns.
