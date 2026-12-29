// Trabalhos (R-17): trocar de categoria, o arranjo de um a seis cartões e o que sobra sem script.
import type { Locator, Page } from '@playwright/test';
import { en } from '../../src/textos/en';
import { pt } from '../../src/textos/pt';
import { violacoesDoAxe } from './apoio/axe';
import { expect as naBancada, test as bancada } from './apoio/bancada';
import { tab } from './apoio/menu';
import { expect, test } from './apoio/tela';

const LARGURAS = [320, 360, 768, 900, 1024, 1280, 1920];
/** O espaçamento que a WCAG 1.4.12 manda aceitar. */
const ESPACADO =
  '* { line-height: 1.5 !important; letter-spacing: 0.12em !important; word-spacing: 0.16em !important; }';

const abas = (page: Page) => page.locator('#trabalhos [role="group"] button');
const categorias = (page: Page) =>
  page.locator('.trabalhos-categoria').filter({ visible: true }).locator('h3');
const cartoes = (page: Page) => page.locator('.trabalho').filter({ visible: true });

/** Espera o React ligar a página: antes disso, o clique não troca nada. */
const esperarReact = (page: Page) =>
  page.waitForFunction(() =>
    Object.keys(document.body).some((chave) => chave.startsWith('__react')),
  );

/**
 * Escolhe cada categoria e diz o que ficou cortado ou coberto. Sem movimento, a tela já está no fim
 * quando o clique volta.
 */
const defeitos = (secao: Locator) =>
  secao.evaluate(async (raiz) => {
    const doTexto = (parte: Element) => {
      const texto = document.createRange();
      texto.selectNodeContents(parte);
      return texto.getBoundingClientRect();
    };
    const cobre = (a: DOMRect, b: DOMRect) =>
      a.left < b.right - 0.5 &&
      b.left < a.right - 0.5 &&
      a.top < b.bottom - 0.5 &&
      b.top < a.bottom - 0.5;
    const cabe = (a: DOMRect, b: DOMRect) =>
      a.left >= b.left - 0.5 &&
      a.right <= b.right + 0.5 &&
      a.top >= b.top - 0.5 &&
      a.bottom <= b.bottom + 0.5;
    const achar = (dentro: Element, seletor: string) => {
      const parte = dentro.querySelector(seletor);
      if (!parte) throw new Error(`falta ${seletor}`);
      return parte;
    };
    const achados: string[] = [];
    for (const aba of raiz.querySelectorAll<HTMLButtonElement>('[role="group"] button')) {
      aba.click();
      // O React só mostra a mudança depois do clique.
      await new Promise((pronto) => setTimeout(pronto));
      const janela = achar(raiz, '.trabalhos-janela').getBoundingClientRect();
      const itens = [...raiz.querySelectorAll('[data-escolhida="true"] .trabalho')];
      const onde = `${innerWidth} px, ${raiz.closest('[lang]')?.getAttribute('lang')}, ${itens.length} em ${aba.textContent}`;
      if (itens.length === 0) achados.push(`${onde}: nenhum cartão`);
      itens.forEach((item, i) => {
        const caixa = item.getBoundingClientRect();
        const nome = `${onde}, "${item.querySelector('h4')?.textContent}"`;
        const textos = ['.trabalho-selo', 'h4', 'p'].map((s) => doTexto(achar(item, s)));
        const vizinhos = ['.trabalho-seta', '.trabalho-tela'].map((s) =>
          achar(item, s).getBoundingClientRect(),
        );
        if (!cabe(caixa, janela)) achados.push(`${nome}: cartão fora da janela`);
        if (textos.some((texto) => !cabe(texto, caixa))) achados.push(`${nome}: texto cortado`);
        if (!vizinhos.every((parte) => cabe(parte, caixa)))
          achados.push(`${nome}: seta ou tela fora do cartão`);
        if (textos.some((texto) => vizinhos.some((parte) => cobre(texto, parte))))
          achados.push(`${nome}: texto sob a seta ou a tela`);
        if (textos.some((a, j) => textos.slice(j + 1).some((b) => cobre(a, b))))
          achados.push(`${nome}: um texto sobre o outro`);
        if (vizinhos.some(({ width, height }) => width < 30 || height < 30))
          achados.push(`${nome}: seta ou tela sumiu`);
        if (itens.slice(i + 1).some((outro) => cobre(caixa, outro.getBoundingClientRect())))
          achados.push(`${nome}: sobre outro cartão`);
      });
    }
    const { left, right } = achar(raiz, '.trabalhos').getBoundingClientRect();
    if (left < 0 || right > innerWidth) achados.push(`${innerWidth} px: a janela passa da tela`);
    return achados;
  });

for (const [caminho, { trabalhos: textos }] of [['/', pt] as const, ['/en/', en] as const]) {
  const nomes = Object.values(textos.categorias);

  test.describe(`Trabalhos, em ${caminho}`, () => {
    test('R-17: o clique mostra só a categoria escolhida e diz qual é', async ({ page }) => {
      await page.goto(caminho);
      const grupo = page.getByRole('group', { name: textos.grupo });
      await expect(categorias(page)).toHaveText([textos.categorias.sistemas]);
      await expect(cartoes(page)).toHaveCount(3);
      await grupo.getByRole('button', { name: textos.categorias.paineis, pressed: false }).click();
      await expect(
        grupo.getByRole('button', { name: textos.categorias.paineis, pressed: true }),
      ).toBeVisible();
      await expect(grupo.getByRole('button', { pressed: true })).toHaveCount(1);
      await expect(categorias(page)).toHaveText([textos.categorias.paineis]);
      await expect(cartoes(page)).toHaveCount(2);
    });

    test('R-17: o teclado chega à aba seguinte e a escolhe, sem perder o foco', async ({
      page,
      browserName,
    }) => {
      await page.goto(caminho);
      await esperarReact(page);
      await abas(page).first().focus();
      await page.keyboard.press(tab(browserName));
      const seguinte = abas(page).nth(1);
      await expect(seguinte).toBeFocused();
      await page.keyboard.press('Enter');
      await expect(seguinte).toHaveAttribute('aria-pressed', 'true');
      await expect(seguinte).toBeFocused();
      await expect(categorias(page)).toHaveText([textos.categorias.aplicativos]);
    });

    test('R-17, R-15: nada é cortado nem coberto, de 320 a 1920 px', async ({ page }) => {
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await page.goto(caminho);
      await esperarReact(page);
      const achados: string[] = [];
      for (const width of LARGURAS) {
        await page.setViewportSize({ width, height: 720 });
        achados.push(...(await defeitos(page.locator('#trabalhos'))));
      }
      expect(achados).toEqual([]);
    });

    test('R-14: com o texto mais espaçado, nada é cortado nem coberto', async ({ page }) => {
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await page.goto(caminho);
      await esperarReact(page);
      await page.evaluate((regra) => document.styleSheets[0]?.insertRule(regra), ESPACADO);
      const achados: string[] = [];
      for (const width of LARGURAS) {
        await page.setViewportSize({ width, height: 720 });
        achados.push(...(await defeitos(page.locator('#trabalhos'))));
      }
      expect(achados).toEqual([]);
    });

    test('R-17: no celular, a aba escolhida fica inteira à vista, e a página não rola', async ({
      page,
    }) => {
      await page.setViewportSize({ width: 320, height: 640 });
      await page.goto(caminho);
      const ultima = abas(page).last();
      await ultima.scrollIntoViewIfNeeded();
      // Fora do lugar de novo: quem a traz para a tela é a escolha.
      await page.locator('.trabalhos-abas').evaluate((fileira) => {
        fileira.scrollTo({ left: 0, behavior: 'instant' });
      });
      await esperarReact(page);
      const antes = await page.evaluate(() => scrollY);
      await ultima.evaluate((aba: HTMLButtonElement) => aba.click());
      await expect
        .poll(() =>
          ultima.evaluate((aba) => {
            const { left, right } = aba.getBoundingClientRect();
            return left >= 20 && right <= innerWidth - 20;
          }),
        )
        .toBe(true);
      expect(await page.evaluate(() => scrollY)).toBe(antes);
    });

    test('R-17: na prévia, o clique em qualquer parte do cartão avisa', async ({ page }) => {
      await page.goto(caminho);
      await esperarReact(page);
      await cartoes(page)
        .first()
        .click({ position: { x: 20, y: 20 } });
      const nome = (await cartoes(page).first().locator('h4').textContent()) ?? '';
      await expect(page.locator('#trabalhos [aria-live]')).toHaveText(
        textos.aviso.replace('{nome}', nome),
      );
      await expect(page).toHaveURL(caminho);
    });

    test.describe('sem JavaScript', () => {
      test.use({ javaScriptEnabled: false });

      test('R-17: as cinco categorias aparecem, uma embaixo da outra', async ({ page }) => {
        await page.goto(caminho);
        await expect(categorias(page)).toHaveText(nomes);
        await expect(cartoes(page)).toHaveCount(12);
        await expect(abas(page).filter({ visible: true })).toHaveCount(0);
        const altos = await page
          .locator('.trabalhos-categoria')
          .evaluateAll((partes) => partes.map((parte) => parte.getBoundingClientRect()));
        const embaixo = altos.slice(1).every(({ top }, i) => top >= (altos[i]?.bottom ?? 0) - 1);
        expect(embaixo).toBe(true);
      });

      for (const width of [360, 1280])
        test(`R-17: a ${width} px, o cartão sem endereço não mostra a seta de abrir`, async ({
          page,
        }) => {
          await page.setViewportSize({ width, height: 720 });
          await page.goto(caminho);
          await expect(cartoes(page)).toHaveCount(12);
          await expect(page.locator('.trabalho-seta').filter({ visible: true })).toHaveCount(0);
        });
    });
  });
}

test('R-21: o bot pula para a aba escolhida, e o endereço volta a ser o nome inteiro', async ({
  page,
}) => {
  await page.goto('/');
  await esperarReact(page);
  const aba = abas(page).nth(2);
  await aba.click();
  await expect(page.locator('[data-escolhida="true"] .trabalhos-endereco')).toHaveText(
    'Trabalhos / Sites',
  );
  await expect
    .poll(async () => {
      const [embaixo, bot] = [
        await aba.boundingBox(),
        await page.locator('#trabalhos .bot').boundingBox(),
      ];
      if (!embaixo || !bot) return 'sem caixa';
      return Math.abs(embaixo.x + embaixo.width / 2 - bot.x - bot.width / 2);
    })
    .toBeLessThan(2);
});

test('R-14: com menos movimento, a troca é imediata', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await esperarReact(page);
  await abas(page).nth(4).click();
  const secao = page.locator('#trabalhos');
  expect(await secao.evaluate((parte) => parte.getAnimations({ subtree: true }).length)).toBe(0);
  await expect(page.locator('[data-escolhida="true"] .trabalhos-endereco')).toHaveText(
    'Trabalhos / Atendimento',
  );
});

test('R-15: a foto de uma categoria só é buscada quando ela é escolhida', async ({ page }) => {
  const pedidas: string[] = [];
  page.on('request', (pedido) => pedidas.push(new URL(pedido.url()).pathname));
  await page.goto('/');
  await esperarReact(page);
  await page.locator('#trabalhos').scrollIntoViewIfNeeded();
  await page.waitForLoadState('networkidle');
  expect(pedidas.filter((caminho) => caminho.endsWith('foto-coado.webp'))).toEqual([]);
  await abas(page).nth(2).click();
  await expect
    .poll(() => pedidas.some((caminho) => caminho.endsWith('foto-coado.webp')))
    .toBe(true);
});

for (const width of [700, 1050])
  test(`R-17: no papel de ${width} px, sai o texto de todos os trabalhos, sem seta nem espaço vazio`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/');
    await page.emulateMedia({ media: 'print' });
    await expect(categorias(page)).toHaveText(Object.values(pt.trabalhos.categorias));
    await expect(cartoes(page)).toHaveCount(12);
    await expect(
      page.locator('.trabalho-seta, .trabalho-tela').filter({ visible: true }),
    ).toHaveCount(0);
    const medidas = await cartoes(page).evaluateAll((itens) =>
      itens.map((item) => {
        const texto = item.querySelector('.trabalho-texto')?.getBoundingClientRect();
        const { width: largura, height: altura } = item.getBoundingClientRect();
        return {
          textoNaLarguraToda: Math.abs((texto?.width ?? 0) - largura) < 1,
          semVazio: altura - (texto?.height ?? 0) < 1,
        };
      }),
    );
    expect(medidas).toEqual(Array(12).fill({ textoNaLarguraToda: true, semVazio: true }));
  });

test('R-14: o axe não acusa nada em nenhuma categoria, nos dois temas', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await esperarReact(page);
  for (const colorScheme of ['light', 'dark'] as const) {
    await page.emulateMedia({ colorScheme });
    for (const i of [0, 1, 2, 3, 4]) {
      await abas(page).nth(i).click();
      expect(await violacoesDoAxe(page)).toEqual([]);
    }
  }
});

bancada.describe('na bancada', () => {
  bancada.use({ nomeDaBancada: 'dos-trabalhos' });

  bancada(
    'R-17: com 1, 3, 4, 5 e 6 trabalhos, nada é cortado nem coberto, nas duas línguas',
    async ({ page, abrirBancada }) => {
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await abrirBancada();
      await esperarReact(page);
      const achados: string[] = [];
      for (const width of LARGURAS) {
        await page.setViewportSize({ width, height: 720 });
        for (const lingua of ['pt-BR', 'en'])
          achados.push(...(await defeitos(page.locator(`[data-lingua="${lingua}"] section`))));
      }
      naBancada(achados).toEqual([]);
    },
  );

  bancada(
    'R-17: com endereço, o cartão todo é o link do seu trabalho',
    async ({ page, abrirBancada }) => {
      await abrirBancada();
      await esperarReact(page);
      const destinos = await page
        .locator('[data-lingua="en"] [data-escolhida="true"] .trabalho')
        .evaluateAll((itens) =>
          itens.map((item) => {
            item.scrollIntoView({ block: 'center', behavior: 'instant' });
            const { left, top, width, height } = item.getBoundingClientRect();
            const pontos = [
              [left + 8, top + height / 2],
              [left + width / 2, top + 12],
              [left + width - 12, top + height - 12],
            ];
            return pontos.map(([x = 0, y = 0]) =>
              document.elementFromPoint(x, y)?.closest('a')?.getAttribute('href'),
            );
          }),
        );
      naBancada(destinos).toEqual([Array(3).fill('https://oficina.example/')]);
    },
  );
});
