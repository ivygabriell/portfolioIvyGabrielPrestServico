// O arquivo do movimento que chega depois da abertura (R-21, R-14, R-15), no navegador: quando ele é
// pedido e o que a pessoa vê se ele atrasa ou falta. As regras estão em src/movimento/depois.test.ts.
import type { Page } from '@playwright/test';
import { esperarReact } from './apoio/react';
import { expect, test } from './apoio/tela';

// Aqui, quem interage é cada teste.
test.use({ interage: false });

const ARQUIVO = /\/movimentos-[^/]+\.js$/;
const ESCONDIDOS = '[data-espera], [data-cena="espera"], [data-placa="fora"]';

const cena = (page: Page) => page.locator('.ia-cena');
const rolagem = (page: Page) => page.evaluate(() => scrollY);
const irParaIa = (page: Page) =>
  cena(page).evaluate((parte) => parte.scrollIntoView({ block: 'center', behavior: 'instant' }));

/** Segura o arquivo até o teste soltar. */
async function segurarArquivo(page: Page) {
  let soltar = () => {};
  const solto = new Promise<void>((pronto) => (soltar = pronto));
  await page.route(ARQUIVO, async (rota) => {
    await solto;
    await rota.continue();
  });
  return soltar;
}

/** Os scripts pedidos desde agora. */
function anotarScripts(page: Page) {
  const pedidos: string[] = [];
  page.on('request', (pedido) => {
    if (pedido.resourceType() === 'script') pedidos.push(pedido.url());
  });
  return () => pedidos.filter((endereco) => ARQUIVO.test(endereco)).length;
}

for (const caminho of ['/', '/en/', '/404.html']) {
  test(`R-21: em ${caminho}, o movimento só é pedido quando a pessoa interage`, async ({
    page,
  }) => {
    const pedidos = anotarScripts(page);
    await page.goto(caminho, { waitUntil: 'networkidle' });
    await esperarReact(page);
    expect(pedidos()).toBe(0);
    await page.keyboard.press('Shift');
    await expect.poll(pedidos).toBe(1);
  });
}

test('R-14: se o arquivo não chega, tudo aparece inteiro e parado', async ({ page, guarda }) => {
  await page.route(ARQUIVO, (rota) => rota.abort());
  await page.goto('/');
  await esperarReact(page);
  const falhou = page.waitForEvent('requestfailed');
  await page.mouse.wheel(0, 200);
  await falhou;
  await irParaIa(page);
  await expect(page.locator('#ia .bot')).toBeInViewport();
  // O que é do React continua respondendo.
  const aba = page.locator('.trabalhos-abas button').nth(1);
  await aba.click();
  await expect(aba).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('.trabalhos .bot')).toBeHidden();
  const etapa = page.locator('.sobre-etapas button').nth(2);
  await etapa.click();
  await expect(etapa).toHaveAttribute('aria-pressed', 'true');
  const pergunta = page.locator('#duvidas h3 button').nth(2);
  await pergunta.click();
  await expect(pergunta).toHaveAttribute('aria-expanded', 'true');
  // O que só serve com a cena não aparece.
  await expect(page.locator('.medida-repetir')).toBeHidden();
  await page.locator('footer').scrollIntoViewIfNeeded();
  await expect(page.locator(ESCONDIDOS)).toHaveCount(0);
  await expect(page.locator('[data-cena]')).toHaveCount(0);
  // O navegador escreve no console o arquivo que faltou, e só isso.
  expect(
    (await guarda.recolher()).filter((aviso) => !/^console: .*(load|fetch)/i.test(aviso)),
  ).toEqual([]);
});

test('R-15: o arquivo que chega tarde não esconde nem move o que já está à vista', async ({
  page,
}) => {
  const soltar = await segurarArquivo(page);
  await page.goto('/');
  await esperarReact(page);
  await irParaIa(page);
  const lugar = () => cena(page).evaluate((parte) => parte.getBoundingClientRect().top);
  const antes = [await rolagem(page), await lugar()];
  // Cada marca em algo à vista fica anotada, mesmo que dure um quadro só. No celular, o título já saiu
  // por cima e pode se preparar para a volta.
  await page.locator('#ia').evaluate((secao) => {
    const anotar = new MutationObserver((mudancas) => {
      for (const { target, attributeName } of mudancas) {
        const { top, bottom } = (target as Element).getBoundingClientRect();
        if (bottom > 0 && top < innerHeight)
          secao.setAttribute(
            'data-marcas',
            `${secao.getAttribute('data-marcas') ?? ''} ${attributeName}`,
          );
      }
    });
    anotar.observe(secao, {
      subtree: true,
      attributeFilter: ['data-cena', 'data-espera', 'data-separado'],
    });
  });
  soltar();
  // O rodapé, fora da tela, diz que o arquivo chegou.
  await expect(page.locator('.rodape .logo')).toHaveAttribute('data-espera');
  await page.waitForTimeout(300);
  await expect(page.locator('#ia')).not.toHaveAttribute('data-marcas');
  expect([await rolagem(page), await lugar()]).toEqual(antes);
});

test('R-10: "Ver de novo" aparece com a cena, sem mudar nada de lugar', async ({ page }) => {
  const soltar = await segurarArquivo(page);
  await page.goto('/');
  await esperarReact(page);
  await page.evaluate(() => document.fonts.ready);
  const base = page.locator('.medida-base');
  await base.evaluate((parte) => parte.scrollIntoView({ block: 'center', behavior: 'instant' }));
  const lugares = () =>
    base.evaluate((parte) =>
      [parte, ...parte.children].map((filho) => {
        const { left, top, width, height } = filho.getBoundingClientRect();
        return [left, top, width, height];
      }),
    );
  const antes = await lugares();
  await expect(page.locator('.medida-repetir')).toBeHidden();
  soltar();
  await expect(page.locator('.medida-repetir')).toBeVisible();
  expect(await lugares()).toEqual(antes);
});

test('R-21: o bot de Trabalhos só aparece quando o movimento chega, já em cima da aba escolhida', async ({
  page,
}) => {
  const soltar = await segurarArquivo(page);
  await page.goto('/');
  await esperarReact(page);
  const aba = page.locator('.trabalhos-abas button').nth(1);
  const bot = page.locator('.trabalhos .bot');
  await aba.click();
  await expect(bot).toBeHidden();
  soltar();
  await expect(bot).toBeVisible();
  const meio = (parte: Element) => {
    const { left, width } = parte.getBoundingClientRect();
    return left + width / 2;
  };
  expect(Math.abs((await bot.evaluate(meio)) - (await aba.evaluate(meio)))).toBeLessThan(2);
});

test('R-21: quem escolhe a seção no menu vê a cena começar', async ({ page }) => {
  await page.goto('/');
  await esperarReact(page);
  const menu = page.getByRole('button', { name: 'Menu' });
  if (await menu.isVisible()) await menu.click();
  const link = page.locator('#cabecalho-lista a[href="#ia"]');
  // O arquivo é pedido quando o mouse se move e chega antes do clique. Se atrasa, a cena fica pronta.
  await link.hover();
  await expect(page.locator('.rodape .logo')).toHaveAttribute('data-espera');
  // Anotado na página: a procura acaba sozinha, talvez antes de uma máquina lenta olhar.
  await cena(page).evaluate((elemento) => {
    new MutationObserver(() => {
      if (elemento.dataset.cena === 'procura') elemento.dataset.procurou = 'sim';
    }).observe(elemento, { attributeFilter: ['data-cena'] });
  });
  await link.click();
  await expect(cena(page)).toHaveAttribute('data-procurou');
});

test('R-15: na página que abre já rolada não há um lugar vazio, e ela não anda', async ({
  page,
}) => {
  await page.goto('/');
  await irParaIa(page);
  await expect(page.locator('.rodape .logo')).toHaveAttribute('data-espera');
  const antes = await rolagem(page);
  // Quem rola aqui é o teste, logo que a página carrega: recarregar recomeça do topo (R-19).
  await page.addInitScript((top) => {
    history.scrollRestoration = 'manual';
    addEventListener('load', () => scrollTo({ top, behavior: 'instant' }));
  }, antes);
  await page.goto('/404.html');
  await page.goto('/');
  await expect(page.locator('.rodape .logo')).toHaveAttribute('data-espera');
  await expect(cena(page)).toBeInViewport();
  await expect(cena(page)).not.toHaveAttribute('data-cena', 'espera');
  expect(await rolagem(page)).toBe(antes);
});

test('R-15: quem volta pelo histórico encontra a cena pronta, no mesmo lugar', async ({ page }) => {
  await page.goto('/');
  await irParaIa(page);
  await expect(page.locator('.rodape .logo')).toHaveAttribute('data-espera');
  const antes = await rolagem(page);
  await page.goto('/404.html');
  await page.goBack();
  await expect(cena(page)).toBeInViewport();
  await expect(cena(page)).not.toHaveAttribute('data-cena', 'espera');
  await expect.poll(() => rolagem(page)).toBe(antes);
});
