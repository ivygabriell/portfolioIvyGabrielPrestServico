import type { Page } from '@playwright/test';
import { DURACAO_DO_AVISO } from '../../../src/conversa';

/**
 * Segura o aviso à vista: só a contagem que o tira não corre. Ele some em 2,8 s, talvez antes de uma
 * máquina lenta o ler. Chame com a página aberta e antes do clique. Serve ao axe, que não anda com o
 * relógio parado.
 */
export const segurarAviso = (page: Page) =>
  page.evaluate((duracao) => {
    const original = window.setTimeout.bind(window);
    const semOAviso = (acao: () => void, ms?: number) => (ms === duracao ? 0 : original(acao, ms));
    Object.assign(window, { setTimeout: semOAviso });
  }, DURACAO_DO_AVISO);
