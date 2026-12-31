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

/**
 * O endereço que procura o texto na página e o abre, como o dos resultados do Google. É o que mais se
 * parece com a busca do navegador num teste: acha, abre e rola. O hífen separa as partes do endereço.
 * https://developer.mozilla.org/en-US/docs/Web/URI/Reference/Fragment/Text_fragments
 */
export const enderecoDoTexto = (texto: string) =>
  `/#:~:text=${encodeURIComponent(texto).replaceAll('-', '%2D')}`;

/** As telas em que o achado precisa ficar à vista: o celular, ele deitado e o computador. */
export const TELAS_DA_BUSCA = [
  { width: 390, height: 844 },
  { width: 844, height: 390 },
  { width: 1280, height: 720 },
];
