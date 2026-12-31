// A busca do navegador, que o Playwright não abre.
import type { Page } from '@playwright/test';

/**
 * Se a busca do navegador acha o texto na página, também o fechado. O window.find usa a mesma busca, e
 * não abre o que achou. O WebKit só acha o texto depois que ele acaba de fechar: espere com expect.poll.
 * https://developer.mozilla.org/en-US/docs/Web/API/Window/find
 */
export const acharNaPagina = (page: Page, texto: string) =>
  page.evaluate((procurado) => {
    getSelection()?.removeAllRanges();
    return (window as unknown as { find: (texto: string) => boolean }).find(procurado);
  }, texto);
