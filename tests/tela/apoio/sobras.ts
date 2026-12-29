import type { Page } from '@playwright/test';

/** As peças que andam para o lado de propósito: o que está dentro chega à tela pelo andar delas. */
const ANDAM_PARA_O_LADO = '.como-palco, .trabalhos-abas';

/**
 * O que passa da borda da tela em cada largura. O body corta a sobra, e a rolagem não a mostra. O
 * texto pode passar da caixa do elemento, e por isso conta à parte. Só duas coisas podem passar:
 * - o que está dentro de uma peça que anda para o lado, enquanto ela corta ou rola. A peça é medida;
 * - uma imagem cortada por uma caixa que está inteira na tela, como a foto no disco do topo.
 *
 * O resto é acusado, também o texto que uma caixa corta: ninguém o leria.
 */
export async function sobras(page: Page): Promise<string[]> {
  const achadas: string[] = [];
  for (const width of [320, 360, 768, 900, 1024, 1280, 1920]) {
    await page.setViewportSize({ width, height: 800 });
    achadas.push(
      ...(await page.evaluate(async (andam) => {
        // O que um script reposiciona só muda no quadro seguinte ao da janela.
        for (let i = 0; i < 2; i += 1) await new Promise(requestAnimationFrame);

        const passa = (parte: Element | Range) => {
          const { left, right } = parte.getBoundingClientRect();
          return left < 0 || right > document.documentElement.clientWidth + 0.5;
        };
        // Só o texto do próprio elemento: o dos de dentro é medido na vez deles.
        const textosDe = (elemento: Element) =>
          [...elemento.childNodes]
            .filter((no) => no instanceof Text)
            .map((no) => {
              const texto = document.createRange();
              texto.selectNodeContents(no);
              return texto;
            });
        const corteDe = (elemento: Element) => getComputedStyle(elemento).overflowX;

        const andaParaOLado = (elemento: Element) => {
          const peca = elemento.parentElement?.closest(andam);
          return !!peca && corteDe(peca) !== 'visible';
        };
        const imagemCortada = (elemento: Element) => {
          if (!elemento.matches('img')) return false;
          let caixa = elemento.parentElement;
          while (caixa && caixa !== document.body) {
            if (corteDe(caixa) === 'hidden' && !passa(caixa)) return true;
            caixa = caixa.parentElement;
          }
          return false;
        };

        return [...document.querySelectorAll('body *')]
          .filter((elemento) => [elemento, ...textosDe(elemento)].some(passa))
          .filter((elemento) => !andaParaOLado(elemento) && !imagemCortada(elemento))
          .map((elemento) => `${innerWidth} px: ${elemento.outerHTML.slice(0, 80)}`);
      }, ANDAM_PARA_O_LADO)),
    );
  }
  return achadas;
}
