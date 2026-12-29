import { AxeBuilder } from '@axe-core/playwright';
import { expect, type Page } from '@playwright/test';

/** Espera cada animação e transição em curso acabar. A que se repete sem fim não conta. */
const esperarMovimento = (page: Page) =>
  page.evaluate(async () => {
    const comFim = document
      .getAnimations()
      .filter(({ effect }) => effect?.getComputedTiming().endTime !== Infinity);
    // A cancelada no meio também acabou.
    await Promise.allSettled(comFim.map(({ finished }) => finished));
  });

/**
 * Mostra a página inteira ao navegador, de meia em meia tela, e volta para onde estava. Os títulos e
 * os blocos abaixo da dobra esperam transparentes até chegarem à tela, e o axe pula o que não se vê.
 */
const percorrer = (page: Page) =>
  page.evaluate(async () => {
    // Dois quadros: o observador da tela avisa no fim de cada um.
    const quadro = () => new Promise((pronto) => requestAnimationFrame(pronto));
    const inicio = scrollY;
    const fim = document.documentElement.scrollHeight;
    const passos = Array.from({ length: Math.ceil(fim / innerHeight) * 2 }, (_, i) => i / 2);
    for (const y of [...passos.map((passo) => passo * innerHeight), inicio]) {
      scrollTo({ top: y, behavior: 'instant' });
      await quadro();
      await quadro();
    }
  });

/** O que continua escondido à espera de entrar na tela, ou com o texto coberto pelas letras. */
const presos = (page: Page) =>
  page
    .locator('[data-espera], [data-separado]')
    .evaluateAll((partes) => partes.map(({ outerHTML }) => outerHTML.slice(0, 80)));

/**
 * As regras que a página quebra, nas da WCAG 2.2 AA. Antes, faz tudo entrar e espera o movimento
 * parar: um texto que ainda está aparecendo é transparente, e o axe o acusaria de falta de contraste.
 * Falha se sobrar algo escondido, que o axe pularia sem avisar.
 */
export async function violacoesDoAxe(page: Page): Promise<string[]> {
  // Antes de o React ligar a página, nada espera: a passagem não acharia o que mostrar.
  await page.waitForFunction(() =>
    Object.keys(document.body).some((chave) => chave.startsWith('__react')),
  );
  // O ponteiro parado num botão o faria girar de novo quando a página rola por baixo dele, às vezes
  // só depois da espera. No canto não há nada que se mova.
  await page.mouse.move(0, 0);
  await percorrer(page);
  await esperarMovimento(page);
  const { violations } = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
    .analyze();
  // Depois da medida: o que se escondeu no meio dela também aparece aqui.
  expect(await presos(page), 'o axe não mediu o que continua escondido').toEqual([]);
  return violations.map(({ id, help }) => `${id}: ${help}`);
}
