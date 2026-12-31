// A abertura com o nome (R-19, R-14, R-15), no navegador. As regras de quando ela aparece e a ordem das
// animações estão em src/abertura/navegador.test.ts.
import type { Page } from '@playwright/test';
import { PRAZO_DA_FONTE } from '../../src/abertura/prazo';
import { abrirMenu, tab } from './apoio/menu';
import { esperarReact } from './apoio/react';
import { esperarRolagem } from './apoio/relogio';
import { expect, test } from './apoio/tela';

// Aqui, quem interage é cada teste: a interação encerra a abertura.
test.use({ interage: false });

const abertura = (page: Page) => page.locator('.abertura');
const SCRIPT = /\/abertura-[^/]+\.js$/;

/** Segura o prazo da fonte: numa máquina lenta ele vence, e a página aparece sem a abertura. */
const segurarPrazo = (page: Page) =>
  page.addInitScript((prazo) => {
    const original = window.setTimeout.bind(window);
    const semOPrazo = (acao: () => void, ms?: number) => (ms === prazo ? 0 : original(acao, ms));
    Object.assign(window, { setTimeout: semOPrazo });
  }, PRAZO_DA_FONTE);

/** Para as animações da abertura, assim que são pedidas, no instante dado. */
async function pararEm(page: Page, instante: number) {
  await segurarPrazo(page);
  await page.addInitScript((quando) => {
    const original = Element.prototype.animate;
    Element.prototype.animate = function (...pedido) {
      const animacao = original.apply(this, pedido);
      if (this.closest('.abertura')) {
        animacao.pause();
        animacao.currentTime = quando;
        document.documentElement.dataset.parada = '';
      }
      return animacao;
    };
  }, instante);
}
/** Espera as animações paradas, e desliga o prazo do CSS, que descobriria a página no meio do teste. */
async function esperarParada(page: Page) {
  await page.waitForSelector('[data-parada]', { state: 'attached' });
  await page.evaluate(() =>
    document
      .querySelector('.abertura')
      ?.getAnimations()
      .filter((animacao) => animacao instanceof CSSAnimation)
      .forEach((animacao) => animacao.pause()),
  );
}

/**
 * Anota quantas vezes a cor da abertura entra, mesmo que saia antes do quadro seguinte, e por quanto
 * tempo ela cobre a página. Um quadro que demora conta até 50 ms: o atraso é da máquina, e não dela.
 */
const anotarAbertura = (page: Page) =>
  page.addInitScript(() => {
    const visto = { entradas: 0, tempo: 0 };
    Object.assign(window, { visto });
    new MutationObserver(() => {
      if (document.documentElement.dataset.abertura === '') visto.entradas++;
    }).observe(document, { subtree: true, attributeFilter: ['data-abertura'] });
    let antes = performance.now();
    const olhar = () => {
      const agora = performance.now();
      const parte = document.querySelector('.abertura');
      if (parte?.checkVisibility({ visibilityProperty: true }))
        visto.tempo += Math.min(agora - antes, 50);
      antes = agora;
      requestAnimationFrame(olhar);
    };
    requestAnimationFrame(olhar);
  });
const anotado = (page: Page) =>
  page.evaluate(() => (window as unknown as { visto: { entradas: number; tempo: number } }).visto);

/** Faz a pessoa interagir e diz se a abertura saiu na hora: lê logo depois do site, na mesma tarefa. */
async function saiNaHora(page: Page, evento: string, interagir: () => Promise<void>) {
  await page.evaluate((nome) => {
    const olhar = () =>
      Object.assign(window, { saiu: !('abertura' in document.documentElement.dataset) });
    addEventListener(nome, olhar, { capture: true, once: true });
  }, evento);
  await interagir();
  await page.waitForFunction(() => 'saiu' in window);
  return page.evaluate(() => (window as unknown as { saiu: boolean }).saiu);
}

for (const caminho of ['/', '/en/']) {
  test(`R-19: em ${caminho}, a abertura cobre a página e sai sozinha em até 2,5 s`, async ({
    page,
  }) => {
    await anotarAbertura(page);
    await page.goto(caminho);
    await expect(abertura(page)).toBeHidden();
    const { entradas, tempo } = await anotado(page);
    expect(entradas).toBeGreaterThan(0);
    expect(tempo).toBeLessThanOrEqual(2500);
    // O link do topo recebe o clique: nada ficou por cima.
    await page.locator('.topo .botao').first().click({ trial: true });
    expect(await page.evaluate(() => document.activeElement === document.body)).toBe(true);
  });

  test(`R-19: em ${caminho}, o nome cabe na tela, na cor do disco`, async ({ page }) => {
    await pararEm(page, 800);
    await page.goto(caminho);
    await esperarParada(page);
    const medida = await abertura(page).evaluate((parte) => {
      const nome = parte.querySelector('p')?.getBoundingClientRect();
      const disco = document.querySelector('.topo-disco');
      return {
        cabe: !!nome && nome.left >= 0 && nome.right <= innerWidth && nome.width > innerWidth / 2,
        cor: getComputedStyle(parte).backgroundColor,
        doDisco: disco && getComputedStyle(disco).backgroundColor,
        tela: [parte.clientWidth, parte.clientHeight],
        janela: [document.documentElement.clientWidth, innerHeight],
      };
    });
    expect(medida.cabe).toBe(true);
    expect(medida.cor).toBe(medida.doDisco);
    expect(medida.tela).toEqual(medida.janela);
  });
}

test('R-19: a cor fecha exatamente no disco do topo', async ({ page }) => {
  // Até 559 px, o disco é um cartão.
  await page.setViewportSize({ width: 768, height: 1024 });
  await pararEm(page, 1768);
  await page.goto('/');
  await esperarParada(page);
  await esperarReact(page);
  const [circulo, disco] = await page.evaluate(() => {
    const parte = document.querySelector('.abertura');
    const caixa = document.querySelector('.topo-disco')?.getBoundingClientRect();
    if (!parte || !caixa) throw new Error('falta a abertura ou o disco');
    const numeros = getComputedStyle(parte)
      .clipPath.match(/[\d.]+/g)
      ?.map(Number);
    return [numeros, [caixa.width / 2, caixa.left + caixa.width / 2, caixa.top + caixa.height / 2]];
  });
  expect(circulo).toHaveLength(3);
  circulo?.forEach((numero, i) => expect(numero).toBeCloseTo(disco?.[i] ?? NaN, 0));
});

for (const { width, height } of [
  { width: 320, height: 568 },
  { width: 390, height: 780 },
  { width: 559, height: 900 },
])
  test(`R-19: a ${width} × ${height}, a cor fecha exatamente no cartão do topo, na cor dele`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height });
    await pararEm(page, 1768);
    await page.goto('/');
    await esperarParada(page);
    await esperarReact(page);
    const { recorte, cartao, cores } = await page.evaluate(() => {
      const parte = document.querySelector('.abertura');
      const disco = document.querySelector('.topo-disco');
      if (!parte || !disco) throw new Error('falta a abertura ou o cartão');
      const tela = parte.getBoundingClientRect();
      const caixa = disco.getBoundingClientRect();
      // O navegador encurta as medidas repetidas, como na margem.
      const [lados = '', cantos = ''] = getComputedStyle(parte)
        .clipPath.replace(/^inset\(|\)$/g, '')
        .split(' round ');
      const [topo = NaN, direita = topo, base = topo, esquerda = direita] = lados
        .split(' ')
        .map(parseFloat);
      return {
        recorte: [topo, direita, base, esquerda, parseFloat(cantos)],
        cartao: [
          caixa.top,
          tela.right - caixa.right,
          tela.bottom - caixa.bottom,
          caixa.left,
          parseFloat(getComputedStyle(disco).borderRadius),
        ],
        cores: [parte, disco].map((alvo) => getComputedStyle(alvo).backgroundColor),
      };
    });
    recorte.forEach((numero, i) => expect(numero).toBeCloseTo(cartao[i] ?? NaN, 0));
    expect(cores[0]).toBe(cores[1]);
  });

test('R-19: no cartão, a cor cobre a tela inteira até começar a fechar', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 780 });
  await pararEm(page, 1048);
  await page.goto('/');
  await esperarParada(page);
  await expect(abertura(page)).toHaveCSS('clip-path', /^inset\(0px/);
});

for (const { nome, evento, interagir } of [
  {
    nome: 'o toque ou o clique',
    evento: 'click',
    interagir: (page: Page) => page.mouse.click(100, 300),
  },
  {
    nome: 'uma tecla',
    evento: 'keydown',
    interagir: (page: Page) => page.keyboard.press('Shift'),
  },
  { nome: 'a rolagem', evento: 'wheel', interagir: (page: Page) => page.mouse.wheel(0, 200) },
]) {
  test(`R-19: ${nome} encerra a abertura na hora e pede o movimento`, async ({ page }) => {
    await pararEm(page, 800);
    await page.goto('/');
    await esperarParada(page);
    await esperarReact(page);
    await expect(abertura(page)).toBeVisible();
    const movimento = page.waitForRequest(/\/movimentos-[^/]+\.js$/);
    expect(await saiNaHora(page, evento, () => interagir(page))).toBe(true);
    await expect(abertura(page)).toBeHidden();
    await movimento;
    // O clique na abertura não abre nada que esteja embaixo.
    expect(new URL(page.url()).pathname + new URL(page.url()).hash).toBe('/');
  });
}

test('R-07, R-19: a passagem do topo só começa depois que a abertura sai', async ({ page }) => {
  await page.clock.install();
  await pararEm(page, 800);
  await page.goto('/');
  await esperarReact(page);
  await page.clock.runFor(500);
  await esperarParada(page);
  await page.clock.runFor(10_000);
  const servico = page.locator('.topo-escolha [aria-pressed="true"]');
  await expect(servico).toHaveCount(0);
  // Parado, o relógio só anda pelo runFor, por mais que a máquina demore a responder.
  await page.clock.pauseAt(await page.evaluate(() => Date.now() + 60_000));
  await page.keyboard.press('Shift');
  await expect(abertura(page)).toBeHidden();
  await page.clock.runFor(1500);
  await expect(servico).toHaveCount(0);
  await page.clock.runFor(2500);
  await expect(servico).toHaveCount(1);
});

test('R-14, R-19: o Tab encerra a abertura e leva o foco ao começo da página', async ({
  page,
  browserName,
}) => {
  await pararEm(page, 800);
  await page.goto('/');
  await esperarParada(page);
  const apertar = () => page.keyboard.press(tab(browserName));
  expect(await saiNaHora(page, 'keydown', apertar)).toBe(true);
  await expect(abertura(page)).toBeHidden();
  await expect(page.locator('.pular')).toBeFocused();
});

test('R-14, R-19: o leitor de tela lê a página, e não a abertura', async ({ page }) => {
  await pararEm(page, 800);
  await page.goto('/');
  await esperarParada(page);
  await expect(page.getByRole('heading', { level: 1 })).toHaveCount(1);
  expect(await page.locator('body').ariaSnapshot()).not.toMatch(/IVY ?GABRIEL/);
});

test('R-19: no link direto para uma seção, a abertura não aparece', async ({ page }) => {
  await anotarAbertura(page);
  await page.goto('/#duvidas');
  await esperarReact(page);
  await expect(page.locator('#duvidas')).toBeInViewport();
  expect((await anotado(page)).entradas).toBe(0);
});

/**
 * Atrasa a rede: as próximas páginas só acabam de carregar quando o teste solta. O que falta chegar é uma
 * imagem do teste, porque as do site o WebKit tira da memória ao recarregar. Devolve o soltar.
 */
async function prenderCarga(page: Page) {
  const { promise: solta, resolve: soltar } = Promise.withResolvers<void>();
  await page.route('**/icone.svg?preso', async (rota) => {
    await solta;
    await rota.fulfill({ path: 'public/icone.svg' });
  });
  await page.addInitScript(() =>
    addEventListener('DOMContentLoaded', () => (new Image().src = '/icone.svg?preso')),
  );
  return soltar;
}

interface Quadro {
  coberta: boolean;
  /** A cor já começou a fechar, e a página aparece em volta do círculo. */
  fechando: boolean;
  y: number;
}

/** Anota, em cada quadro com a página montada, quanto a cor a cobre e onde a página está. */
const anotarQuadros = (page: Page) =>
  page.addInitScript(() => {
    const quadros: Quadro[] = [];
    Object.assign(window, { quadros });
    const olhar = () => {
      const parte = document.querySelector('.abertura');
      if (parte && document.querySelector('main'))
        quadros.push({
          coberta: parte.checkVisibility(),
          fechando: parte
            .getAnimations()
            .some(
              ({ currentTime, effect }) => Number(currentTime) > (effect?.getTiming().delay ?? 0),
            ),
          y: Math.round(scrollY),
        });
      requestAnimationFrame(olhar);
    };
    requestAnimationFrame(olhar);
  });
const quadrosAnotados = (page: Page) =>
  page.evaluate(() => (window as unknown as { quadros: Quadro[] }).quadros);

for (const { onde, caminho, y } of [
  { onde: 'no começo da página', caminho: '/', y: 0 },
  { onde: 'no meio da página', caminho: '/', y: 1500 },
  { onde: 'com uma seção no endereço', caminho: '/en/#duvidas', y: 1500 },
]) {
  test(`R-19: quem recarrega ${onde} com a rede lenta vê a abertura e recomeça do topo`, async ({
    page,
  }) => {
    await page.goto(caminho);
    await esperarReact(page);
    await page.evaluate((top) => scrollTo({ top, behavior: 'instant' }), y);
    await expect.poll(() => page.evaluate(() => scrollY)).toBe(y);
    const soltarCarga = await prenderCarga(page);
    await segurarPrazo(page);
    await anotarAbertura(page);
    await anotarQuadros(page);

    await page.reload({ waitUntil: 'commit' });
    // A cor sai sozinha, com a carga ainda presa: ela não espera a página acabar de carregar.
    await expect.poll(async () => (await anotado(page)).entradas).toBe(1);
    await expect(page.locator('html')).not.toHaveAttribute('data-abertura');
    expect(await page.evaluate(() => document.readyState)).toBe('interactive');
    soltarCarga();
    await page.waitForLoadState('load');
    await esperarRolagem(page);

    // Nenhum lampejo: coberta desde o primeiro quadro, descoberta uma vez só, e no topo em todo quadro em
    // que a página aparece. No primeiro, com a cor na tela inteira, o Chromium ainda a devolve ao meio.
    const quadros = await quadrosAnotados(page);
    const fim = quadros.findIndex(({ coberta }) => !coberta);
    expect(fim).toBeGreaterThan(0);
    expect(quadros.slice(fim).filter(({ coberta }) => coberta)).toEqual([]);
    expect(quadros.some(({ fechando }) => fechando)).toBe(true);
    expect(
      quadros.filter(({ coberta, fechando, y: altura }) => (!coberta || fechando) && altura !== 0),
    ).toEqual([]);
    expect(new URL(page.url()).hash).toBe('');
  });
}

test('R-19: quem recarrega e fica sem a fonte vê o nome mesmo assim, em até 2,5 s', async ({
  page,
}) => {
  await page.goto('/');
  // Recarregada, a fonte costuma vir da memória do navegador: quem a segura é o teste, com o prazo ligado.
  await page.addInitScript(() =>
    Object.assign(document.fonts, { load: () => new Promise(() => undefined) }),
  );
  await anotarAbertura(page);
  await anotarQuadros(page);
  await page.reload();
  await expect(page.locator('html')).not.toHaveAttribute('data-abertura');
  // O círculo só fecha depois de o nome subir: a cor não saiu sozinha.
  expect((await quadrosAnotados(page)).some(({ fechando }) => fechando)).toBe(true);
  // A conta dá 2.468 ms. A folga é a de um quadro, como no teste do prazo do estilo.
  expect((await anotado(page)).tempo).toBeLessThanOrEqual(2550);
});

test('R-03, R-19: quem troca de idioma e recarrega vê a abertura', async ({ page }) => {
  await page.goto('/');
  await esperarReact(page);
  await page.keyboard.press('Shift');
  await abrirMenu(page);
  await page.locator('a[hreflang="en"]:visible').first().click();
  await page.waitForURL('**/en/');
  await segurarPrazo(page);
  await anotarAbertura(page);
  await page.reload();
  await expect.poll(async () => (await anotado(page)).entradas).toBe(1);
});

for (const { quando, carregar } of [
  {
    quando: 'depois de a página carregar',
    carregar: async (page: Page, soltarCarga: () => void) => {
      soltarCarga();
      await page.waitForLoadState('load');
    },
  },
  { quando: 'antes de a página carregar', carregar: () => Promise.resolve() },
]) {
  test(`R-19: quem recarrega, sai ${quando} e volta fica no lugar, sem a abertura`, async ({
    page,
  }) => {
    await page.goto('/');
    await esperarReact(page);
    const soltarCarga = await prenderCarga(page);
    await page.reload({ waitUntil: 'commit' });
    await page.locator('footer').waitFor({ state: 'attached' });
    await carregar(page, soltarCarga);
    // Com a roda, como a pessoa: ela encerra a abertura antes de a página rolar.
    await page.mouse.move(180, 320);
    await page.mouse.wheel(0, 1500);
    await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(1000);
    await esperarRolagem(page);
    const lugar = await page.evaluate(() => scrollY);
    await anotarAbertura(page);
    // A página 404 também tem a imagem presa: o teste não espera a carga dela.
    await page.goto('/404.html', { waitUntil: 'commit' });
    soltarCarga();
    await page.waitForLoadState('load');
    await page.goBack();
    await expect.poll(() => page.evaluate(() => scrollY)).toBe(lugar);
    await expect(abertura(page)).toBeHidden();
    // O navegador pode devolver a mesma página, que não anota nada: aí basta a cor não estar nela.
    expect((await anotado(page))?.entradas ?? 0).toBe(0);
  });
}

test('R-03, R-19: quem troca de idioma não vê a abertura de novo', async ({ page }) => {
  await anotarAbertura(page);
  await page.goto('/');
  await expect(abertura(page)).toBeHidden();
  expect((await anotado(page)).entradas).toBeGreaterThan(0);
  await abrirMenu(page);
  await page.locator('a[hreflang="en"]:visible').first().click();
  await page.waitForURL('**/en/');
  await esperarReact(page);
  expect((await anotado(page)).entradas).toBe(0);
});

test('R-16, R-19: quem sai da página não encontrada não vê a abertura', async ({
  page,
  guarda,
}) => {
  await anotarAbertura(page);
  await guarda.abrir404(page, '/nao-existe/');
  await page.locator('main a[href="/"]').click();
  await page.waitForURL((endereco) => endereco.pathname === '/');
  await esperarReact(page);
  expect((await anotado(page)).entradas).toBe(0);
});

test('R-19: se o script da abertura não chega, a página aparece sem ela', async ({
  page,
  guarda,
}) => {
  await page.route(SCRIPT, (rota) => rota.abort());
  await page.goto('/');
  await esperarReact(page);
  await expect(abertura(page)).toBeHidden();
  await page.locator('.topo .botao').first().click({ trial: true });
  // O navegador escreve no console o arquivo que faltou, e só isso.
  expect(
    (await guarda.recolher()).filter((aviso) => !/^console: .*(load|fetch)/i.test(aviso)),
  ).toEqual([]);
});

test('R-19: se a fonte não chega, a página aparece sem a abertura', async ({ page, guarda }) => {
  await page.route('**/figtree.woff2', (rota) => rota.abort());
  await page.goto('/');
  // Quem a tira é o script: o prazo do estilo só a esconde, e deixa a marca.
  await expect(page.locator('html')).not.toHaveAttribute('data-abertura');
  expect(
    (await guarda.recolher()).filter((aviso) => !/^console: .*(load|fetch)/i.test(aviso)),
  ).toEqual([]);
});

test('R-19: se o script para no meio, o estilo descobre a página em até 2,5 s', async ({
  page,
}) => {
  await anotarAbertura(page);
  // As animações nunca acabam: quem devia tirar a abertura não é avisado.
  await pararEm(page, 0);
  await page.goto('/');
  await expect(abertura(page)).toBeHidden();
  expect((await anotado(page)).tempo).toBeLessThanOrEqual(2550);
  await page.locator('.topo .botao').first().click({ trial: true });
});

test.describe('com movimento reduzido', () => {
  test.use({ contextOptions: { reducedMotion: 'reduce' } });
  test('R-14, R-19: a abertura não aparece', async ({ page }) => {
    await anotarAbertura(page);
    await page.goto('/');
    await esperarReact(page);
    expect((await anotado(page)).entradas).toBe(0);
  });
});

test.describe('sem JavaScript', () => {
  test.use({ javaScriptEnabled: false });
  test('R-14, R-19: a abertura não aparece', async ({ page }) => {
    await page.goto('/');
    await expect(abertura(page)).toBeHidden();
    await expect(page.locator('h1')).toBeVisible();
  });
});
