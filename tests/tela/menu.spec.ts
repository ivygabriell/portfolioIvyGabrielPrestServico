// O menu do celular, nas duas línguas (R-04). No projeto do computador, ele roda na maior largura
// que ainda tem o botão.
import type { Locator, Page } from '@playwright/test';
import { en } from '../../src/textos/en';
import { pt } from '../../src/textos/pt';
import { abrirMenu, botaoDoMenu, tab } from './apoio/menu';
import { expect, test } from './apoio/tela';

const lista = (page: Page) => page.locator('#cabecalho-lista');

/** Quantas animações ainda correm na lista e nos itens dela. */
const emMovimento = (page: Page) =>
  lista(page).evaluate((ul) => ul.getAnimations({ subtree: true }).length);

/** Abre o menu, para num instante da abertura, em milissegundos, e diz como ele está. */
const abrirAte = (page: Page, instante: number) =>
  lista(page).evaluate((ul, instante) => {
    // O clique é aqui dentro: entre dois comandos do teste, a animação poderia acabar.
    document.querySelector<HTMLElement>('.cabecalho-menu > button')?.click();
    for (const animacao of ul.getAnimations({ subtree: true })) {
      animacao.pause();
      animacao.currentTime = instante;
    }
    const estilos = [...ul.children].map((item) => getComputedStyle(item));
    return {
      recorte: getComputedStyle(ul).clipPath,
      opacidades: estilos.map(({ opacity }) => Number(opacity)),
      subidas: estilos.map(({ transform }) => new DOMMatrix(transform).f),
      atrasos: [...ul.children].map((item) =>
        Math.round(item.getAnimations()[0]?.effect?.getTiming().delay ?? -1),
      ),
    };
  }, instante);

/** O giro de cada barra do botão, em graus. */
const barras = (page: Page) =>
  page.locator('.cabecalho-barras').evaluate((desenho) =>
    ['::before', '::after'].map((barra) => {
      const { a, b } = new DOMMatrix(getComputedStyle(desenho, barra).transform);
      return Math.round((Math.atan2(b, a) * 180) / Math.PI);
    }),
  );

for (const [caminho, textos] of [['/', pt] as const, ['/en/', en] as const]) {
  const duvidas = (page: Page) =>
    page.getByRole('banner').getByRole('link', { name: textos.secoes.duvidas });

  const comecar = (parte: Locator) => parte.getByRole('button', { name: textos.comecar });

  test.describe(`em ${caminho}`, () => {
    test.beforeEach(async ({ page, viewport }) => {
      const { width, height } = viewport ?? { width: 360, height: 640 };
      await page.setViewportSize({ width: Math.min(width, 899), height });
      await page.goto(caminho);
    });

    test('R-04: o botão abre e fecha o menu', async ({ page }) => {
      await expect(duvidas(page)).toBeHidden();
      await botaoDoMenu(page).click();
      await expect(duvidas(page)).toBeInViewport({ ratio: 1 });
      await botaoDoMenu(page).click();
      await expect(duvidas(page)).toBeHidden();
    });

    test('R-21: o menu desenrola para baixo, e os itens sobem um depois do outro', async ({
      page,
    }) => {
      const { recorte, opacidades, subidas } = await abrirAte(page, 150);
      const [emCima, , embaixo] = recorte.match(/[\d.]+(?=px|%)/g)?.map(Number) ?? [];
      expect(emCima).toBe(0);
      expect(embaixo).toBeGreaterThan(0);
      expect(embaixo).toBeLessThan(100);
      expect(opacidades[0]).toBeGreaterThan(opacidades[1] ?? 1);
      expect(opacidades[1]).toBeGreaterThan(opacidades[2] ?? 1);
      expect(subidas[0]).toBeLessThan(subidas[1] ?? 0);
      expect(subidas[1]).toBeLessThan(subidas[2] ?? 0);
      expect(opacidades.at(-1)).toBe(0);
    });

    test('R-21: cada item do menu espera 36 ms a mais que o anterior, até o último', async ({
      page,
    }) => {
      const { atrasos } = await abrirAte(page, 0);
      // As sete seções, o idioma e a ação principal.
      expect(atrasos).toEqual([70, 106, 142, 178, 214, 250, 286, 322, 358]);
    });

    test('R-04, R-15: numa tela de 320 por 568 px, o menu aberto cabe inteiro', async ({
      page,
    }) => {
      await page.setViewportSize({ width: 320, height: 568 });
      await abrirMenu(page);
      await expect(lista(page).getByRole('listitem')).toHaveCount(9);
      await expect(lista(page)).toBeInViewport({ ratio: 1 });
    });

    test('R-04: o menu aberto a 899 px continua aberto a 1024 px e, ao fechar, vira a linha', async ({
      page,
    }) => {
      const alturas = () =>
        lista(page)
          .locator('a[href^="#"]')
          .evaluateAll((links) => [
            ...new Set(links.map((link) => link.getBoundingClientRect().top)),
          ]);
      await page.setViewportSize({ width: 899, height: 720 });
      await abrirMenu(page);
      await page.setViewportSize({ width: 1024, height: 720 });
      await expect(lista(page)).toBeInViewport({ ratio: 1 });
      await expect(lista(page)).toHaveCSS('background-color', 'rgb(255, 255, 255)');
      expect(await alturas()).toHaveLength(7);
      await page.keyboard.press('Escape');
      await expect(lista(page)).toBeInViewport({ ratio: 1 });
      expect(await alturas()).toHaveLength(1);
    });

    test('R-21: o menu termina de abrir parado, inteiro e com a sombra', async ({ page }) => {
      await botaoDoMenu(page).click();
      await expect.poll(() => emMovimento(page)).toBe(0);
      // O recorte passa das bordas: a sombra, de até 46 px, aparece inteira.
      await expect(lista(page)).toHaveCSS('clip-path', /^inset\(-60px/);
      await expect(lista(page)).not.toHaveCSS('box-shadow', 'none');
      await expect(lista(page).locator('li').last()).toHaveCSS('opacity', '1');
    });

    test('R-21: ao fechar, o menu enrola antes de sumir', async ({ page }) => {
      await botaoDoMenu(page).click();
      await expect.poll(() => emMovimento(page)).toBe(0);
      const fechando = await page.evaluate(() => {
        document.querySelector<HTMLElement>('.cabecalho-menu > button')?.click();
        const lista = document.querySelector('#cabecalho-lista');
        return {
          aberta: lista?.matches(':popover-open'),
          exibida: lista?.checkVisibility(),
          enrola: lista
            ?.getAnimations()
            .some((a) => a instanceof CSSTransition && a.transitionProperty === 'clip-path'),
        };
      });
      expect(fechando).toEqual({ aberta: false, exibida: true, enrola: true });
      await expect(duvidas(page)).toBeHidden();
    });

    test('R-04: enquanto enrola, o menu não recebe o clique', async ({ page }) => {
      await abrirMenu(page);
      const naLista = await duvidas(page).evaluate((link) => {
        const { x, y, width, height } = link.getBoundingClientRect();
        const acertaALista = () =>
          !!document.elementFromPoint(x + width / 2, y + height / 2)?.closest('#cabecalho-lista');
        const aberta = acertaALista();
        document.querySelector<HTMLElement>('.cabecalho-menu > button')?.click();
        // Parada no começo: o recorte ainda mostra a lista inteira.
        for (const animacao of document.querySelector('#cabecalho-lista')?.getAnimations() ?? []) {
          animacao.pause();
          animacao.currentTime = 0;
        }
        return { aberta, enrolando: acertaALista() };
      });
      expect(naLista).toEqual({ aberta: true, enrolando: false });
    });

    test('R-21: as duas barras do botão viram um X, e a palavra "Menu" continua', async ({
      page,
    }) => {
      expect(await barras(page)).toEqual([0, 0]);
      await botaoDoMenu(page).click();
      await expect.poll(() => barras(page)).toEqual([45, -45]);
      await expect(botaoDoMenu(page)).toHaveText('Menu');
      await page.keyboard.press('Escape');
      await expect.poll(() => barras(page)).toEqual([0, 0]);
    });

    test('R-04: o menu fecha ao escolher uma seção', async ({ page }) => {
      await botaoDoMenu(page).click();
      await duvidas(page).click();
      await expect(duvidas(page)).toBeHidden();
    });

    test('R-04: o menu fecha ao tocar fora', async ({ page }) => {
      await botaoDoMenu(page).click();
      await expect(duvidas(page)).toBeVisible();
      await page.mouse.click(5, 600);
      await expect(duvidas(page)).toBeHidden();
    });

    // O alto contraste tira o fundo e a sombra, e pinta o contorno transparente.
    test('R-14: a lista aberta tem um contorno para o alto contraste', async ({ page }) => {
      await botaoDoMenu(page).click();
      const lista = page.getByRole('banner').getByRole('list');
      await expect(lista).toHaveCSS('outline', /solid/);
      await expect(lista).toHaveCSS('outline-color', 'rgba(0, 0, 0, 0)');
    });

    test('R-14: no computador, a linha de links não ganha uma caixa no alto contraste', async ({
      page,
    }) => {
      await page.emulateMedia({ forcedColors: 'active' });
      await page.setViewportSize({ width: 1024, height: 720 });
      await expect(duvidas(page)).toBeVisible();
      await expect(lista(page)).toHaveCSS('outline-style', 'none');
    });

    // O alto contraste troca o fundo das barras pela cor do fundo da página, e elas somem.
    test('R-14: no alto contraste, as barras têm a cor do texto do botão', async ({ page }) => {
      await page.emulateMedia({ forcedColors: 'active' });
      const cores = await botaoDoMenu(page).evaluate((botao) => {
        const barra = (qual: string) =>
          getComputedStyle(botao.querySelector('.cabecalho-barras') ?? botao, qual).backgroundColor;
        // O WebKit só avisa que o alto contraste está ligado, sem trocar a cor do botão.
        const amostra = document.body.appendChild(document.createElement('i'));
        amostra.style.color = 'ButtonText';
        return {
          texto: getComputedStyle(amostra).color,
          fundo: getComputedStyle(botao).backgroundColor,
          barras: [barra('::before'), barra('::after')],
        };
      });
      expect(cores.barras).toEqual([cores.texto, cores.texto]);
      expect(cores.barras).not.toContain(cores.fundo);
    });

    test('R-04: Esc fecha o menu e devolve o foco ao botão', async ({ page }) => {
      await botaoDoMenu(page).press('Enter');
      await duvidas(page).focus();
      await page.keyboard.press('Escape');
      await expect(duvidas(page)).toBeHidden();
      await expect(botaoDoMenu(page)).toBeFocused();
    });

    test('R-14: com o menu fechado, o teclado pula os links dele', async ({
      page,
      browserName,
    }) => {
      await botaoDoMenu(page).focus();
      await page.keyboard.press(tab(browserName));
      await expect(comecar(page.locator('.topo'))).toBeFocused();
    });

    test('R-14: com o menu aberto, o teclado vai do botão ao primeiro link', async ({
      page,
      browserName,
    }) => {
      await botaoDoMenu(page).press('Enter');
      await page.keyboard.press(tab(browserName));
      await expect(page.getByRole('link', { name: textos.secoes.servicos }).first()).toBeFocused();
    });

    test('R-14: depois de escolher, o teclado segue da seção', async ({ page, browserName }) => {
      await botaoDoMenu(page).press('Enter');
      await duvidas(page).press('Enter');
      await expect(page).toHaveURL(`${caminho}#duvidas`);
      await page.keyboard.press(tab(browserName));
      // O primeiro controle à vista de dentro da seção em diante, pela ordem da página.
      const focoNoProximo = () =>
        page.locator('#duvidas').evaluate((secao) => {
          const proximo = [...document.querySelectorAll('a[href], button, [tabindex="0"]')].find(
            (controle) =>
              controle.checkVisibility({ visibilityProperty: true }) &&
              secao.compareDocumentPosition(controle) & Node.DOCUMENT_POSITION_FOLLOWING,
          );
          return proximo !== undefined && proximo === document.activeElement;
        });
      await expect.poll(focoNoProximo).toBe(true);
    });
  });
}
