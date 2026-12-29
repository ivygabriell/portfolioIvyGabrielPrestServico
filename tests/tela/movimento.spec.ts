// Títulos, blocos, logo, botão e cena calma no navegador (R-21, R-14). As contas e as interrupções
// estão em src/movimento/*.test.ts.
import type { Page } from '@playwright/test';
import { build } from 'vite';
import { en } from '../../src/textos/en';
import { pt } from '../../src/textos/pt';
import { expect, test } from './apoio/tela';

const PAGINAS = [
  { caminho: '/', textos: pt },
  { caminho: '/en/', textos: en },
];

/** Toda animação pedida por script para no meio, até o teste a soltar. */
const pararNoMeio = (page: Page) =>
  page.addInitScript(() => {
    const original = Element.prototype.animate;
    const paradas: Animation[] = [];
    Element.prototype.animate = function (...argumentos) {
      const animacao = original.apply(this, argumentos);
      animacao.pause();
      animacao.currentTime = 200;
      paradas.push(animacao);
      return animacao;
    };
    Object.assign(window, { soltar: () => paradas.splice(0).forEach((parada) => parada.finish()) });
  });
const soltar = (page: Page) =>
  page.evaluate(() => (window as unknown as { soltar: () => void }).soltar());

const titulos = (page: Page) => page.locator('main h2');
/**
 * As linhas de cada título, como o navegador as quebrou, e a altura de cada uma dentro dele. A conta
 * não usa a rolagem: no Firefox ela para em fração de pixel, e o arredondamento mudaria.
 */
const linhas = (page: Page) =>
  titulos(page).evaluateAll((todos) =>
    todos.map((titulo) => {
      const texto = titulo.firstChild;
      if (!(texto instanceof Text)) return ['sem texto'];
      const trecho = document.createRange();
      const { top } = titulo.getBoundingClientRect();
      const porLinha = new Map<number, string>();
      [...texto.data].forEach((letra, i) => {
        trecho.setStart(texto, i);
        trecho.setEnd(texto, i + 1);
        const y = Math.round(trecho.getBoundingClientRect().top - top);
        porLinha.set(y, (porLinha.get(y) ?? '') + letra);
      });
      return [...porLinha].map(([y, linha]) => `${y}: ${linha}`);
    }),
  );

/** Espera o script esconder o que está fora da tela. O rodapé está sempre fora ao abrir. */
const esperarEspera = (page: Page) =>
  expect(page.locator('.rodape .logo')).toHaveAttribute('data-espera');

async function rolarAteOFim(page: Page) {
  for (const parte of await page.locator('main h2, footer .logo, footer ul').all()) {
    await parte.scrollIntoViewIfNeeded();
    await expect(parte).toBeInViewport({ ratio: 0.6 });
  }
  await expect(page.locator('[data-espera]')).toHaveCount(0);
}

for (const { caminho, textos } of PAGINAS) {
  for (const width of [320, 768, 1280]) {
    test(`R-21: em ${caminho}, a ${width} px, o título se move sem mudar as linhas e volta a ser texto`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height: 640 });
      await pararNoMeio(page);
      await page.goto(caminho);
      await page.evaluate(() => document.fonts.ready);
      await esperarEspera(page);
      const antes = await linhas(page);
      const htmlAntes = await titulos(page).evaluateAll((todos) =>
        todos.map((titulo) => `<h2>${titulo.innerHTML}</h2>`),
      );
      await rolarAteOFim(page);
      await expect(page.locator('#duvidas h2 .letras i')).not.toHaveCount(0);
      expect(await linhas(page)).toEqual(antes);
      await soltar(page);
      await expect(page.locator('.letras')).toHaveCount(0);
      expect(await linhas(page)).toEqual(antes);
      const htmlDepois = await titulos(page).evaluateAll((todos) =>
        todos.map(({ outerHTML }) => outerHTML),
      );
      expect(htmlDepois).toEqual(htmlAntes);
    });
  }

  test(`R-14: em ${caminho}, o leitor de tela lê o título inteiro na espera e no movimento`, async ({
    page,
  }) => {
    await pararNoMeio(page);
    await page.goto(caminho);
    await esperarEspera(page);
    const titulo = page.locator('#duvidas');
    const lido = `- heading "${textos.secoes.duvidas}" [level=2]`;
    await expect(titulo.locator('h2')).toHaveAttribute('data-espera');
    await expect(titulo).toMatchAriaSnapshot(lido);
    await titulo.locator('h2').scrollIntoViewIfNeeded();
    await expect(titulo.locator('.letras')).toHaveCount(1);
    await expect(titulo).toMatchAriaSnapshot(lido);
    const nomes = await titulo.getByRole('heading').allInnerTexts();
    expect(nomes).toEqual([textos.secoes.duvidas]);
  });

  test(`R-21: em ${caminho}, cada entrada acontece uma vez e nada desloca a página`, async ({
    page,
  }) => {
    await page.goto(caminho);
    await page.evaluate(() => document.fonts.ready);
    await esperarEspera(page);
    const lugares = (seletor: string) =>
      page
        .locator(seletor)
        .evaluateAll((partes) =>
          partes.map((parte) =>
            parte instanceof HTMLElement
              ? [parte.offsetTop, parte.offsetLeft, parte.offsetWidth, parte.offsetHeight]
              : [],
          ),
        );
    // Os que não se movem, para medir também no meio; e todos, para medir parados.
    const partes = 'main > section, main h2, main h2 + p, footer, footer > *';
    const tudo = 'main *, footer *';
    const [partesAntes, tudoAntes] = [await lugares(partes), await lugares(tudo)];
    await rolarAteOFim(page);
    expect(await lugares(partes)).toEqual(partesAntes);
    await expect
      .poll(() => page.evaluate(() => document.getAnimations().length), { timeout: 5000 })
      .toBe(0);
    expect(await lugares(tudo)).toEqual(tudoAntes);
    await page.evaluate(() => {
      Element.prototype.animate = () => {
        throw new Error('uma entrada se repetiu');
      };
    });
    await page.evaluate(() => scrollTo(0, 0));
    await expect(page.locator('footer')).not.toBeInViewport();
    await rolarAteOFim(page);
  });

  test(`R-21: em ${caminho}, o link direto mostra a seção, e o papel mostra tudo`, async ({
    page,
  }) => {
    await page.goto(`${caminho}#duvidas`);
    await expect(page.locator('#duvidas h2')).toBeInViewport();
    await expect(page.locator('#duvidas h2')).not.toHaveAttribute('data-espera');
    await page.goto(caminho);
    await esperarEspera(page);
    await expect(page.locator('.rodape .logo')).toHaveCSS('opacity', '0');
    await page.emulateMedia({ media: 'print' });
    await expect(page.locator('.rodape .logo')).toHaveCSS('opacity', '1');
    await expect(page.locator('#duvidas h2')).toHaveCSS('opacity', '1');
  });
}

test('R-21: cada letra da cópia fica em cima da letra do texto', async ({ page }) => {
  await pararNoMeio(page);
  await page.goto('/');
  await page.evaluate(() => document.fonts.ready);
  await esperarEspera(page);
  await page.locator('#trabalhos h2').scrollIntoViewIfNeeded();
  await expect(page.locator('#trabalhos .letras')).toHaveCount(1);
  const distancia = await page.locator('#trabalhos h2').evaluate((titulo) => {
    const texto = titulo.firstChild;
    if (!texto) throw new Error('sem texto');
    const trecho = document.createRange();
    return Math.max(
      ...[...titulo.querySelectorAll('i')].map((letra, i) => {
        trecho.setStart(texto, i);
        trecho.setEnd(texto, i + 1);
        const [copia, original] = [letra, trecho].map((parte) => parte.getBoundingClientRect());
        if (!copia || !original) return Infinity;
        return Math.hypot(copia.left - original.left, copia.top - original.top);
      }),
    );
  });
  expect(distancia).toBeLessThan(0.1);
});

test('R-21, R-18: no tema escuro, a cópia tem a cor do título', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark' });
  await pararNoMeio(page);
  await page.goto('/');
  await esperarEspera(page);
  await page.locator('#duvidas h2').scrollIntoViewIfNeeded();
  const letra = page.locator('#duvidas .letras i').first();
  await expect(letra).toHaveCSS('-webkit-text-fill-color', 'rgb(251, 247, 240)');
  await expect(page.locator('#duvidas h2')).toHaveCSS(
    '-webkit-text-fill-color',
    'rgba(0, 0, 0, 0)',
  );
});

test('R-14: o foco num link do rodapé que espera o mostra na hora', async ({ page }) => {
  await page.goto('/');
  await esperarEspera(page);
  const opacidade = await page
    .locator('.rodape li a')
    .first()
    .evaluate((link) => {
      link.focus({ preventScroll: true });
      return getComputedStyle(link.closest('li') ?? link).opacity;
    });
  expect(opacidade).toBe('1');
});

test('R-21: o mouse gira as letras do botão, que não muda de nome nem de tamanho', async ({
  page,
}) => {
  await pararNoMeio(page);
  await page.goto('/');
  await esperarEspera(page);
  const botao = page.locator('.topo .botao');
  const largura = () => botao.evaluate((elemento) => elemento.clientWidth);
  const antes = await largura();
  await botao.hover();
  await expect(botao.locator('.letras i')).toHaveCount(12);
  await expect(
    page.locator('.topo').getByRole('button', { name: pt.comecar, exact: true }),
  ).toBeVisible();
  expect(await largura()).toBe(antes);
  await soltar(page);
  await expect(botao.locator('.letras')).toHaveCount(0);
  await expect(botao).toHaveText(pt.comecar);
});

test.describe('sem JavaScript', () => {
  test.use({ javaScriptEnabled: false });
  for (const { caminho } of PAGINAS)
    test(`R-21: em ${caminho}, nada espera escondido`, async ({ page }) => {
      await page.goto(caminho);
      const partes = await page.locator('main h2, footer .logo, footer li').all();
      expect(partes.length).toBeGreaterThan(10);
      for (const parte of partes) await expect(parte).toHaveCSS('opacity', '1');
    });
});

/** O exemplo do contrato, com o Vite do site, num arquivo só. */
async function gerarExemplo() {
  const resultado = await build({
    logLevel: 'error',
    build: {
      write: false,
      copyPublicDir: false,
      rolldownOptions: { input: './tests/tela/apoio/exemplo-do-movimento.navegador.tsx' },
    },
  });
  const arquivos = 'output' in resultado ? resultado.output : [];
  const script = arquivos.find((arquivo) => arquivo.type === 'chunk');
  if (script?.type !== 'chunk') throw new Error('o Vite não gerou o exemplo.');
  return script.code;
}

test('R-21: passar direto não gasta a cena calma, e ela começa quando a pessoa volta', async ({
  page,
}) => {
  const body = await gerarExemplo();
  await page.route('/exemplo.js', (rota) => rota.fulfill({ contentType: 'text/javascript', body }));
  await page.goto('/');
  await page.addScriptTag({ url: '/exemplo.js', type: 'module' });
  const cena = page.locator('#exemplo section > div');
  await expect(cena).toBeAttached();
  // Na mesma tarefa, sem um instante de calma no meio: a página para na cena e segue.
  await page.evaluate(async () => {
    const quadro = () => new Promise((pronto) => requestAnimationFrame(pronto));
    for (const lugar of ['#exemplo section > div', 'header']) {
      document.querySelector(lugar)?.scrollIntoView({ block: 'center' });
      await quadro();
      await quadro();
    }
  });
  await expect(cena).not.toBeInViewport();
  await page.waitForTimeout(400);
  await expect(cena).not.toHaveAttribute('data-comecou');
  await cena.scrollIntoViewIfNeeded();
  await expect(cena).toHaveAttribute('data-comecou');
});
