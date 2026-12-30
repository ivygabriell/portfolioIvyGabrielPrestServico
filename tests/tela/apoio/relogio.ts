import { expect, type Locator, type Page } from '@playwright/test';

/**
 * Para o relógio da página: daí em diante, os temporizadores, os quadros pedidos por script e o
 * performance.now só andam com o page.clock.runFor. As animações do estilo e os observadores seguem o
 * tempo de verdade. Pede o page.clock.install antes de abrir a página.
 *
 * Ele para um minuto à frente: o que já estava agendado para antes disso dispara uma vez, na hora.
 */
export const pararRelogio = (page: Page) => page.clock.pauseAt(Date.now() + 60_000);

/**
 * Leva a página de uma vez até a parte e espera a seção saber que ela está à vista. O aviso não segue o
 * relógio parado, e o observador do toBeInViewport, por ser o mais novo, é avisado depois dos do site.
 * Ele também pede um quadro de verdade, sem o qual um WebKit que acabou de abrir pode não avisar.
 *
 * Só vale com o movimento já na página: a seção que ainda não ligou não tem observador para avisar.
 */
export async function rolarAte(parte: Locator) {
  await parte.evaluate((elemento) =>
    elemento.scrollIntoView({ block: 'center', behavior: 'instant' }),
  );
  await expect(parte).toBeInViewport();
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
