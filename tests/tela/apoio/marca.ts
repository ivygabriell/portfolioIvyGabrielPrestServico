import type { Page } from '@playwright/test';

/**
 * Espera a parte ganhar a marca que o script põe quando o navegador avisa onde ela está. Um WebKit que
 * acabou de abrir pode não avisar enquanto ninguém pede um quadro, e o page.clock.install troca o
 * pedido da página por um temporizador. O waitForFunction pede quadros de verdade; o toHaveAttribute, não.
 */
export const esperarMarca = (page: Page, seletor: string, nome: string, valor: string) =>
  page.waitForFunction(
    ([seletor, nome, valor]) => document.querySelector(seletor)?.getAttribute(nome) === valor,
    [seletor, nome, valor] as const,
  );
