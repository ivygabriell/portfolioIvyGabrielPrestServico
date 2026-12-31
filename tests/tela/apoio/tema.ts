import type { Page } from '@playwright/test';
import { expect } from './tela';
import { esperarReact } from './react';

export type Tema = 'claro' | 'escuro';

/**
 * Leva a página ao tema, pelo botão: ela abre sempre no claro, e o aparelho não muda isso (R-18). Chame
 * depois de abrir. Não rola a página, e a cor troca de uma vez: enquanto ela se espalha, o navegador não
 * entrega o clique seguinte. O movimento tem os testes dele, em tema.spec.ts.
 */
export async function escolherTema(page: Page, tema: Tema) {
  if (tema === 'claro') return;
  await esperarReact(page);
  await page.evaluate(() => {
    Object.assign(document, {
      startViewTransition: (trocar: () => void) => {
        trocar();
        return { ready: Promise.reject(new Error('sem o movimento')) };
      },
    });
    const deAntes = new Set(document.getAnimations());
    document.querySelector<HTMLElement>('.botao-de-tema')?.click();
    Reflect.deleteProperty(document, 'startViewTransition');
    // Os botões trocam de cor aos poucos: quem medisse agora leria uma cor do meio do caminho.
    for (const troca of document.getAnimations())
      if (troca instanceof CSSTransition && !deAntes.has(troca)) troca.finish();
  });
  // Sem isto, um teste do escuro poderia medir o claro e passar.
  await expect(page.locator('body')).toHaveCSS('background-color', 'rgb(27, 22, 19)');
}
