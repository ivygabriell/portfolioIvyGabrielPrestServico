import type { Locator, Page } from '@playwright/test';

/**
 * Para o relógio da página: daí em diante, os temporizadores, os quadros pedidos por script e o
 * performance.now só andam com o page.clock.runFor. As animações do estilo e os observadores seguem o
 * tempo de verdade. Pede o page.clock.install antes de abrir a página.
 */
export const pararRelogio = (page: Page) => page.clock.pauseAt(Date.now() + 60_000);

/**
 * Espera o navegador avisar que a parte está à vista. O aviso não segue o relógio parado, e o
 * observador daqui, por ser o mais novo, é avisado depois dos do site: na volta, a seção já sabe.
 */
export const avistar = (parte: Locator) =>
  parte.evaluate(
    (elemento) =>
      new Promise<void>((pronto) => {
        const observador = new IntersectionObserver((entradas) => {
          if (!entradas.at(-1)?.isIntersecting) return;
          observador.disconnect();
          pronto();
        });
        observador.observe(elemento);
      }),
  );

/** Leva a página de uma vez até a parte e espera a seção saber que ela está à vista. */
export async function rolarAte(parte: Locator, block: ScrollLogicalPosition = 'center') {
  await parte.evaluate(
    (elemento, block) => elemento.scrollIntoView({ block, behavior: 'instant' }),
    block,
  );
  await avistar(parte);
}

/**
 * Espera a página parar de rolar: dez quadros no mesmo lugar. Em quadros, e não em milissegundos,
 * porque o WebKit só rola até o foco alguns quadros depois. Não serve com o relógio parado.
 */
export const esperarRolagem = (page: Page) =>
  page.evaluate(async () => {
    for (let parados = 0, antes = scrollY; parados < 10; parados += 1) {
      await new Promise((pronto) => requestAnimationFrame(pronto));
      if (scrollY !== antes) parados = 0;
      antes = scrollY;
    }
  });
