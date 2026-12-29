import { AxeBuilder } from '@axe-core/playwright';
import type { Page } from '@playwright/test';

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
 * As regras que a página quebra, nas da WCAG 2.2 AA. Espera o movimento parar: um texto que ainda
 * está aparecendo é transparente, e o axe o acusaria de falta de contraste.
 */
export async function violacoesDoAxe(page: Page): Promise<string[]> {
  await esperarMovimento(page);
  const { violations } = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
    .analyze();
  return violations.map(({ id, help }) => `${id}: ${help}`);
}
