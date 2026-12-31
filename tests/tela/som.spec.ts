// O som de clique (R-22), medido na saída do áudio, e o botão que o desliga. A regra de cada clique
// está em src/som/ouvinte.test.ts; as esperas, em src/som/tocador.test.ts.
import type { Page } from '@playwright/test';
import { en } from '../../src/textos/en';
import { pt } from '../../src/textos/pt';
import { TRECHOS } from '../../src/som/trechos';
import {
  audio,
  escutar,
  esperarFita,
  lerFita,
  ouvirPrimeiroSom,
  silencioAgora,
  sobras,
  sonsOuvidos,
  sonsPedidos,
} from './apoio/escuta';
import { abrirMenu, botaoDoMenu } from './apoio/menu';
import { SAIDA_DE_AUDIO } from './apoio/motores';
import { expect, test } from './apoio/tela';

const botaoDeSom = (page: Page) => page.getByRole('button', { name: /^(Som|Sound)$/ });
const botaoDeTema = (page: Page) =>
  page.getByRole('button', { name: /^(Tema escuro|Dark theme)$/ });
/** Um link que não sai da página, à vista em toda largura. */
const logo = (page: Page) => page.getByRole('banner').locator('.logo');

/** Espera o som acabar: os cliques seguidos se apagariam, e a contagem seria outra. */
const esperarSilencio = (page: Page) =>
  expect.poll(() => silencioAgora(page), { intervals: [100] }).toBeGreaterThan(0.15);

/** Rola a página inteira, em passos do tamanho dado, e volta ao começo. */
const rolarTudo = (page: Page, passo: number) =>
  page.evaluate(async (passo) => {
    const fim = document.documentElement.scrollHeight;
    for (let y = 0; y < fim; y += passo) {
      scrollTo({ top: y, behavior: 'instant' });
      await new Promise((pronto) => requestAnimationFrame(pronto));
    }
    scrollTo({ top: 0, behavior: 'instant' });
  }, passo);

test.beforeEach(async ({ page }) => {
  await escutar(page);
});

for (const [caminho, textos] of [['/', pt] as const, ['/en/', en] as const]) {
  test.describe(`em ${caminho}`, () => {
    test('R-22: antes do primeiro toque, a página não abre o áudio', async ({ page }) => {
      await page.goto(caminho);
      await rolarTudo(page, 200);
      expect(await audio(page)).toEqual({ abertos: 0, estado: undefined });
    });

    test('R-22: o botão liga e desliga por clique e por teclado, e anuncia o estado', async ({
      page,
    }) => {
      await page.goto(caminho);
      const botao = page.getByRole('button', { name: textos.som, exact: true });
      await expect(botao).toHaveCount(1);
      await expect(botao).toHaveAttribute('aria-pressed', 'true');
      await botao.click();
      await expect(botao).toHaveAttribute('aria-pressed', 'false');
      await botao.press('Enter');
      await expect(botao).toHaveAttribute('aria-pressed', 'true');
      await botao.press('Space');
      await expect(botao).toHaveAttribute('aria-pressed', 'false');
      await expect(botao).toBeFocused();
    });
  });
}

test('R-22: o primeiro toque da visita já é ouvido', { tag: SAIDA_DE_AUDIO }, async ({ page }) => {
  await page.goto('/');
  // Sem esperar a fita: o primeiro toque grava só o som dele.
  await ouvirPrimeiroSom(page, () => logo(page).click());
});

test(
  'R-22: cada clique faz o som dele, uma vez, e todos são ouvidos',
  { tag: SAIDA_DE_AUDIO },
  async ({ page }) => {
    await page.goto('/');
    await esperarFita(page);
    await ouvirPrimeiroSom(page, () => logo(page).click());
    await esperarSilencio(page);
    await page.locator('.topo .botao').click();
    await expect.poll(() => sonsOuvidos(page)).toBe(2);
    await esperarSilencio(page);
    await botaoDeTema(page).click();
    await expect.poll(() => sonsOuvidos(page)).toBe(3);
    await esperarSilencio(page);
    await botaoDeTema(page).press('Enter');
    await expect.poll(() => sonsOuvidos(page)).toBe(4);
    await esperarSilencio(page);
    expect(await sonsPedidos(page)).toEqual(['passo', 'comeca', 'escuro', 'claro']);
    expect(await sonsOuvidos(page)).toBe(4);
  },
);

test('R-22: o bot tocado faz o som dele', { tag: SAIDA_DE_AUDIO }, async ({ page, guarda }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await guarda.abrir404(page, '/nao-existe/');
  await esperarFita(page);
  await ouvirPrimeiroSom(page, () => page.locator('.bot').click());
  expect(await sonsPedidos(page)).toEqual(['bot']);
});

test(
  'R-22: rolar a página inteira, devagar ou rápido, é silêncio',
  { tag: SAIDA_DE_AUDIO },
  async ({ page }) => {
    await page.goto('/');
    await esperarFita(page);
    await ouvirPrimeiroSom(page, () => logo(page).click());
    await rolarTudo(page, 100);
    await rolarTudo(page, 2000);
    await esperarSilencio(page);
    expect(await sonsPedidos(page)).toEqual(['passo']);
    expect(await sonsOuvidos(page)).toBe(1);
  },
);

test(
  'R-22: em cliques seguidos, um som apaga o anterior',
  { tag: SAIDA_DE_AUDIO },
  async ({ page }) => {
    await page.goto('/');
    await esperarFita(page);
    await ouvirPrimeiroSom(page, () => logo(page).click());
    await page.locator('.topo .botao').evaluate(async (botao: HTMLElement) => {
      for (let vez = 0; vez < 6; vez += 1) {
        botao.click();
        await new Promise((pronto) => setTimeout(pronto, 90));
      }
    });
    expect(await sonsPedidos(page)).toEqual(['passo', ...Array<string>(6).fill('comeca')]);
    expect(Math.max(...(await sobras(page)))).toBeLessThanOrEqual(0.03);
  },
);

test(
  'R-22: desligado, nenhum clique é ouvido; ligado de novo, volta',
  { tag: SAIDA_DE_AUDIO },
  async ({ page }) => {
    await page.goto('/');
    await esperarFita(page);
    await ouvirPrimeiroSom(page, () => botaoDeSom(page).click());
    await esperarSilencio(page);
    await logo(page).click();
    await page.locator('.topo .botao').click();
    await botaoDeTema(page).click();
    await expect(page.locator('html')).toHaveAttribute('data-tema', 'escuro');
    await expect.poll(() => silencioAgora(page)).toBeGreaterThan(0.6);
    expect(await sonsPedidos(page)).toEqual(['desliga']);
    await botaoDeSom(page).click();
    await expect.poll(() => sonsOuvidos(page)).toBe(2);
    expect(await sonsPedidos(page)).toEqual(['desliga', 'liga']);
  },
);

test('R-22: a escolha não é guardada: a página aberta de novo volta com som', async ({ page }) => {
  await page.goto('/');
  await botaoDeSom(page).click();
  await expect(botaoDeSom(page)).toHaveAttribute('aria-pressed', 'false');
  await page.reload();
  await expect(botaoDeSom(page)).toHaveAttribute('aria-pressed', 'true');
});

test(
  'R-22: com a aba escondida o áudio é suspenso, e volta com ela',
  { tag: SAIDA_DE_AUDIO },
  async ({ page }) => {
    await page.goto('/');
    await esperarFita(page);
    await ouvirPrimeiroSom(page, () => logo(page).click());
    // O Playwright não esconde a aba de verdade.
    const esconder = (hidden: boolean) =>
      page.evaluate((hidden) => {
        Object.defineProperty(document, 'hidden', { value: hidden, configurable: true });
        document.dispatchEvent(new Event('visibilitychange'));
      }, hidden);
    await esconder(true);
    await expect.poll(async () => (await audio(page)).estado).toBe('suspended');
    await esconder(false);
    await expect.poll(async () => (await audio(page)).estado).toBe('running');
  },
);

test('R-22: todo som da fita se ouve, sem estourar, e acaba antes de 0,6 segundo', async ({
  page,
}) => {
  await page.goto('/');
  await esperarFita(page);
  const fita = await lerFita(page);
  // Os 15 sons, com as notas de cada um.
  expect(fita).toHaveLength(34);
  expect(Math.min(...fita.map(({ volume }) => volume))).toBeGreaterThan(0.05);
  expect(Math.max(...fita.map(({ volume }) => volume))).toBeLessThan(1);
  // O lugar de cada som tem 0,55 s. Depois de 0,53 não sobra nada, nem o eco, para o seguinte.
  expect(Math.max(...fita.map(({ sobra }) => sobra))).toBe(0);
  // O do tema é o clique de um interruptor: curto, sem a cauda de uma nota.
  const doTema = fita.filter((_, i) => /^(escuro|claro)$/.test(TRECHOS[i]?.som ?? ''));
  expect(doTema).toHaveLength(2);
  expect(Math.max(...doTema.map(({ fim }) => fim))).toBeLessThan(0.25);
});

test('R-22: sem suporte a áudio, a página responde igual e sem erro', async ({ page }) => {
  await page.addInitScript(() => {
    Reflect.deleteProperty(window, 'AudioContext');
    Reflect.deleteProperty(window, 'OfflineAudioContext');
  });
  await page.goto('/');
  await botaoDeTema(page).click();
  await expect(page.locator('html')).toHaveAttribute('data-tema', 'escuro');
  await botaoDeSom(page).click();
  await expect(botaoDeSom(page)).toHaveAttribute('aria-pressed', 'false');
});

const tipoDaSessao = (page: Page) => page.evaluate(() => navigator.audioSession?.type);

test(
  'R-22: sem tela de toque, como no Safari do computador, o clique não muda a sessão de áudio',
  { tag: SAIDA_DE_AUDIO },
  async ({ page }) => {
    await page.goto('/');
    await esperarFita(page);
    const antes = await tipoDaSessao(page);
    await ouvirPrimeiroSom(page, () => logo(page).click());
    expect(await tipoDaSessao(page)).toBe(antes);
  },
);

test.describe('com o dedo', { tag: SAIDA_DE_AUDIO }, () => {
  test.use({ hasTouch: true });

  test('R-22: rolar não abre o áudio, e o primeiro toque é ouvido', async ({ page }) => {
    await page.goto('/');
    await esperarFita(page);
    // Só o começo do gesto: é o que chega quando o dedo encosta para rolar.
    await logo(page).dispatchEvent('pointerdown', { pointerType: 'touch' });
    expect(await audio(page)).toEqual({ abertos: 0, estado: undefined });
    await ouvirPrimeiroSom(page, () => logo(page).tap());
    expect(await sonsPedidos(page)).toEqual(['passo']);
    expect((await audio(page)).abertos).toBe(1);
  });

  // Decisão da pessoa em 2026-12-31. Destes navegadores, só o WebKit tem a sessão de áudio.
  test('R-22: o toque pede o volume de mídia, e desligar o som o devolve', async ({ page }) => {
    // O WebKit do Playwright recebe o toque, mas diz que a tela não o tem.
    await page.addInitScript(() =>
      Object.defineProperty(navigator, 'maxTouchPoints', { value: 5 }),
    );
    const tipo = () => tipoDaSessao(page);
    await page.goto('/');
    await esperarFita(page);
    const antes = await tipo();
    await ouvirPrimeiroSom(page, () => logo(page).tap());
    expect(await tipo()).toBe(antes && 'playback');
    await botaoDeSom(page).tap();
    await expect.poll(tipo).toBe(antes);
    await expect.poll(async () => (await audio(page)).estado).toBe(antes ? 'suspended' : 'running');
  });
});

test.describe('no menu do celular', { tag: SAIDA_DE_AUDIO }, () => {
  test.beforeEach(async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 640 });
    await page.goto('/');
    await esperarFita(page);
    // Um toque mudo abre o áudio. A frio, o som de abrir ainda esperaria por ele, e o de fechar, que
    // vem logo, tomaria o lugar dele, como manda o R-22.
    await page.mouse.click(5, 600);
    await expect.poll(async () => (await audio(page)).estado).toBe('running');
  });

  test('R-22: abrir e fechar pelo botão fazem um som cada', async ({ page }) => {
    await abrirMenu(page);
    await botaoDoMenu(page).click();
    await expect(page.locator('#cabecalho-lista')).toBeHidden();
    await expect.poll(() => sonsPedidos(page)).toEqual(['abre', 'fecha']);
    await esperarSilencio(page);
    expect(await sonsPedidos(page)).toEqual(['abre', 'fecha']);
  });

  test('R-22: fechar com Esc ou com o toque fora também faz um som', async ({ page }) => {
    await abrirMenu(page);
    await page.keyboard.press('Escape');
    await expect.poll(() => sonsPedidos(page)).toEqual(['abre', 'fecha']);
    await abrirMenu(page);
    await page.mouse.click(5, 600);
    await expect.poll(() => sonsPedidos(page)).toEqual(['abre', 'fecha', 'abre', 'fecha']);
    await esperarSilencio(page);
    expect(await sonsPedidos(page)).toEqual(['abre', 'fecha', 'abre', 'fecha']);
  });

  test('R-22: escolher um item faz só o som dele', async ({ page }) => {
    await abrirMenu(page);
    await page.locator('#cabecalho-lista a[href="#duvidas"]').click();
    await expect(page.locator('#cabecalho-lista')).toBeHidden();
    await expect.poll(() => sonsPedidos(page)).toEqual(['abre', 'passo']);
    await expect.poll(() => silencioAgora(page)).toBeGreaterThan(0.15);
    expect(await sonsPedidos(page)).toEqual(['abre', 'passo']);
  });
});

test.describe('sem JavaScript', () => {
  test.use({ javaScriptEnabled: false });

  test('R-22: o botão do som não aparece', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('.botao-de-som')).toHaveCount(2);
    await expect(page.locator('.botao-de-som:visible')).toHaveCount(0);
  });
});
