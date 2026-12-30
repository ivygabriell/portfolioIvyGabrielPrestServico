import type { Page } from '@playwright/test';

/**
 * Entrega vazio o script da abertura (R-19). Chame depois de prender os outros scripts: ele roda antes
 * da primeira pintura, e o navegador não monta a página enquanto ele não responde.
 */
export const semAbertura = (page: Page) =>
  page.route('**/abertura-*.js', (rota) =>
    rota.fulfill({ contentType: 'text/javascript', body: '' }),
  );
