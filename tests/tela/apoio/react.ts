import type { Page } from '@playwright/test';

/**
 * Espera o React ligar a página: antes, um toque numa ação dele pode se perder. A marca que ele deixa
 * no elemento é o único sinal, e a do body vem depois das de dentro. Chame antes de parar o relógio.
 */
export const esperarReact = (page: Page) =>
  page.waitForFunction(() =>
    Object.keys(document.body).some((chave) => chave.startsWith('__react')),
  );
