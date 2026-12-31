// O cabeçalho, o rodapé, o "Ir para o conteúdo" e a fonte, nas duas línguas.
import type { Locator, Page } from '@playwright/test';
import { en } from '../../src/textos/en';
import { pt } from '../../src/textos/pt';
import type { Textos } from '../../src/textos/tipos';
import { abrirMenu, tab } from './apoio/menu';
import { esperarReact } from './apoio/react';
import { sobras } from './apoio/sobras';
import { expect, test } from './apoio/tela';

/** Segue cada link de seção da lista e diz a que título ele levou e se o título está na tela. */
async function seguirLinks(page: Page, lista: Locator): Promise<string[]> {
  const destinos: string[] = [];
  for (const link of await lista.locator('a[href^="#"]').all()) {
    const noMenuFechado = !(await link.isVisible());
    if (noMenuFechado) await abrirMenu(page);
    await link.click();
    if (noMenuFechado) await expect(link).toBeHidden();
    const titulo = page.locator(':target').getByRole('heading', { level: 2 });
    await expect(titulo).toBeInViewport({ ratio: 1 });
    destinos.push(`${await link.textContent()} → ${await titulo.textContent()}`);
  }
  return destinos;
}

/**
 * Mostra a lista do rodapé e espera os links entrarem. Nos primeiros 30 ms da subida, o WebKit ainda move o
 * link apertado: o clique solta fora dele e se perde. O Playwright não percebe, porque só confere o apertar.
 */
async function mostrarLista(lista: Locator) {
  await lista.scrollIntoViewIfNeeded();
  await expect(lista.locator('[data-espera]')).toHaveCount(0);
  await expect(lista.locator('[data-entrando]')).toHaveCount(0);
}

const EM_PORTUGUES = [
  'Serviços → Serviços',
  'IA → Sua empresa pode usar IA. Eu te ajudo a descobrir como.',
  'Como funciona → Como funciona',
  'Sob medida → Sob medida',
  'Trabalhos → Trabalhos',
  'Sobre mim → Eu cuido do seu projeto, do começo ao fim.',
  'Dúvidas → Dúvidas',
];
const EM_INGLES = [
  'Services → Services',
  "AI → Your company can use AI. I'll help you find out how.",
  'How it works → How it works',
  'Custom built → Custom built',
  'Work → Work',
  'About me → I take care of your project, from start to finish.',
  'Questions → Questions',
];

test('R-04: cada link do menu leva à seção certa, em português', async ({ page }) => {
  await page.goto('/');
  const menu = page.getByRole('navigation', { name: 'Seções', exact: true });
  expect(await seguirLinks(page, menu)).toEqual(EM_PORTUGUES);
});

test('R-04: cada link do menu leva à seção certa, em inglês', async ({ page }) => {
  await page.goto('/en/');
  const menu = page.getByRole('navigation', { name: 'Sections', exact: true });
  expect(await seguirLinks(page, menu)).toEqual(EM_INGLES);
});

test('R-04: cada link do rodapé leva à seção certa, em português', async ({ page }) => {
  await page.goto('/');
  const menu = page.getByRole('navigation', { name: 'Seções do site' });
  await mostrarLista(menu);
  expect(await seguirLinks(page, menu)).toEqual(EM_PORTUGUES);
});

test('R-04: cada link do rodapé leva à seção certa, em inglês', async ({ page }) => {
  await page.goto('/en/');
  const menu = page.getByRole('navigation', { name: 'Site sections' });
  await mostrarLista(menu);
  expect(await seguirLinks(page, menu)).toEqual(EM_INGLES);
});

test('R-13: o rodapé diz a cidade e o ano, em português', async ({ page }) => {
  await page.goto('/');
  const fim = page.getByRole('contentinfo').locator('p > span');
  await expect(fim).toHaveText(['Anápolis - GO', '© 2026 Ivy Gabriel']);
});

test('R-13: o rodapé diz a cidade e o ano, em inglês', async ({ page }) => {
  await page.goto('/en/');
  const fim = page.getByRole('contentinfo').locator('p > span');
  await expect(fim).toHaveText(['Anápolis, Brazil', '© 2026 Ivy Gabriel']);
});

const rolagem = (page: Page) => page.evaluate(() => scrollY);

/** Vai ao rodapé, clica no logo e espera a página voltar ao começo. */
async function voltarPeloLogo(page: Page, logo: string) {
  await page.getByRole('contentinfo').scrollIntoViewIfNeeded();
  expect(await rolagem(page)).toBeGreaterThan(0);
  await page.getByRole('link', { name: logo }).click();
  await expect.poll(() => rolagem(page)).toBe(0);
}

test('R-04: o logo do rodapé volta ao início, em português', async ({ page }) => {
  await page.goto('/');
  await voltarPeloLogo(page, 'Ivy Gabriel, voltar ao início');
});

test('R-04: o logo do rodapé volta ao início, em inglês', async ({ page }) => {
  await page.goto('/en/');
  await voltarPeloLogo(page, 'Ivy Gabriel, back to top');
});

test('R-04: o logo do cabeçalho leva ao início, nas duas línguas', async ({ page }) => {
  await page.goto('/#duvidas');
  await page.getByRole('link', { name: 'Ivy Gabriel, início' }).click();
  await expect.poll(() => rolagem(page)).toBe(0);
  await page.goto('/en/#duvidas');
  await page.getByRole('link', { name: 'Ivy Gabriel, home' }).click();
  await expect.poll(() => rolagem(page)).toBe(0);
});

/** Aciona o logo do rodapé pelo teclado e dá mais um Tab, que tem de seguir do cabeçalho. */
async function seguirDoLogo(page: Page, logo: string, motor: string) {
  const doRodape = page.getByRole('link', { name: logo });
  await doRodape.focus();
  // O WebKit só rola até ele um instante depois do foco: antes disso, a rolagem ainda é o 0 do início.
  // A rolagem para numa fração de pixel: por isso 0.99, e não 1.
  await expect(doRodape).toBeInViewport({ ratio: 0.99 });
  await page.keyboard.press('Enter');
  await expect.poll(() => rolagem(page)).toBe(0);
  await page.keyboard.press(tab(motor));
  await expect(page.getByRole('banner').locator(':focus')).toHaveCount(1);
}

test('R-14: depois do logo do rodapé, o teclado segue do início', async ({ page, browserName }) => {
  await page.goto('/');
  await seguirDoLogo(page, 'Ivy Gabriel, voltar ao início', browserName);
});

test('R-14: depois do logo do rodapé, o teclado segue do início, em inglês', async ({
  page,
  browserName,
}) => {
  await page.goto('/en/');
  await seguirDoLogo(page, 'Ivy Gabriel, back to top', browserName);
});

test('R-04: "Ir para o conteúdo" é o primeiro do teclado e leva o foco', async ({
  page,
  browserName,
}) => {
  await page.goto('/');
  await page.keyboard.press(tab(browserName));
  const pular = page.getByRole('link', { name: 'Ir para o conteúdo' });
  await expect(pular).toBeFocused();
  await expect(pular).toBeInViewport({ ratio: 1 });
  await page.keyboard.press('Enter');
  await expect(page.getByRole('main')).toBeFocused();
});

test('R-04: "Skip to content" é o primeiro do teclado e leva o foco', async ({
  page,
  browserName,
}) => {
  await page.goto('/en/');
  await page.keyboard.press(tab(browserName));
  const pular = page.getByRole('link', { name: 'Skip to content' });
  await expect(pular).toBeFocused();
  await expect(pular).toBeInViewport({ ratio: 1 });
  await page.keyboard.press('Enter');
  await expect(page.getByRole('main')).toBeFocused();
});

test('R-04, R-16: na 404, "Ir para o conteúdo" leva o foco ao conteúdo, e o Tab, ao botão', async ({
  page,
  guarda,
  browserName,
}) => {
  await guarda.abrir404(page, '/nao-existe/');
  await page.keyboard.press(tab(browserName));
  await expect(page.getByRole('link', { name: 'Ir para o conteúdo' })).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('main')).toBeFocused();
  await page.keyboard.press(tab(browserName));
  await expect(page.getByRole('link', { name: 'Voltar ao início' })).toBeFocused();
});

test('R-04, R-16: na 404, "Skip to content" leva o foco ao conteúdo, e o Tab, ao botão', async ({
  page,
  guarda,
  browserName,
}) => {
  await guarda.abrir404(page, '/en/nao-existe/');
  await page.keyboard.press(tab(browserName));
  await expect(page.getByRole('link', { name: 'Skip to content' })).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('main')).toBeFocused();
  await page.keyboard.press(tab(browserName));
  await expect(page.getByRole('link', { name: 'Back to home' })).toBeFocused();
});

/** Percorre os controles com o Tab e devolve os que recebem o foco sem um contorno à vista. */
async function semContorno(page: Page, motor: string): Promise<string[]> {
  const falhas: string[] = [];
  for (const link of await page.locator(':is(a, button):visible').all()) {
    await page.keyboard.press(tab(motor));
    await expect(link).toBeFocused();
    const visivel = await link.evaluate((elemento) => {
      const { outlineStyle, outlineWidth, outlineColor } = getComputedStyle(elemento);
      const transparente = 'rgba(0, 0, 0, 0)';
      let atras = elemento.parentElement;
      while (atras && getComputedStyle(atras).backgroundColor === transparente)
        atras = atras.parentElement;
      return (
        elemento.checkVisibility({ opacityProperty: true, visibilityProperty: true }) &&
        outlineStyle !== 'none' &&
        parseFloat(outlineWidth) >= 2 &&
        ![transparente, atras && getComputedStyle(atras).backgroundColor].includes(outlineColor)
      );
    });
    if (!visivel) falhas.push((await link.textContent()) ?? '');
  }
  return falhas;
}

test('R-14: cada link mostra o contorno do foco, em português', async ({ page, browserName }) => {
  await page.goto('/');
  expect(await semContorno(page, browserName)).toEqual([]);
});

test('R-14: cada link mostra o contorno do foco, em inglês', async ({ page, browserName }) => {
  await page.goto('/en/');
  expect(await semContorno(page, browserName)).toEqual([]);
});

/**
 * Os textos de apoio esperados que não aparecem. Vai até cada um e espera: o de uma seção com cena de
 * chegada só aparece quando ela entra na tela.
 */
async function apoiosSumidos(page: Page, esperados: string[]): Promise<string[]> {
  const sumidos: string[] = [];
  for (const texto of esperados) {
    const apoio = page.locator('h1 + p, h2 + p').and(page.getByText(texto, { exact: true }));
    await apoio.evaluateAll(([parte]) => parte?.scrollIntoView({ block: 'center' }));
    const aparece = () =>
      apoio.evaluateAll((partes) =>
        partes.some(
          (parte) =>
            parte.checkVisibility({ opacityProperty: true, visibilityProperty: true }) &&
            parte.clientHeight > 1,
        ),
      );
    const apareceu = await expect
      .poll(aparece, { timeout: 5_000 })
      .toBe(true)
      .then(
        () => true,
        () => false,
      );
    if (!apareceu) sumidos.push(texto);
  }
  return sumidos;
}

/** O apoio de cada seção que tem um. A ordem e os outros textos são do teste de cada seção. */
const apoiosDe = (textos: Textos) =>
  Object.entries(textos).flatMap(([nome, parte]) =>
    nome !== 'naoEncontrada' && typeof parte === 'object' && 'apoio' in parte ? [parte.apoio] : [],
  );

test('R-03: o texto de apoio de cada seção aparece, nas duas línguas', async ({ page }) => {
  await page.goto('/');
  expect(await apoiosSumidos(page, apoiosDe(pt))).toEqual([]);
  await page.goto('/en/');
  expect(await apoiosSumidos(page, apoiosDe(en))).toEqual([]);
});

test('R-03: um texto de apoio escondido de vez é acusado', async ({ page }) => {
  await page.goto('/');
  await page.evaluate(() => {
    document.styleSheets[0]?.insertRule('#duvidas h2 + p { opacity: 0 !important; }');
  });
  expect(await apoiosSumidos(page, apoiosDe(pt))).toEqual([pt.duvidas.apoio]);
});

test('R-03: um texto de apoio que não está na página é acusado', async ({ page }) => {
  await page.goto('/');
  // Só depois de o React ligar a página: antes, ele acusaria a falta no console.
  await esperarReact(page);
  await page.locator('#duvidas h2 + p').evaluate((parte) => parte.remove());
  expect(await apoiosSumidos(page, apoiosDe(pt))).toEqual([pt.duvidas.apoio]);
});

test('R-15: nada passa da borda de 320 a 1920 px, em português', async ({ page }) => {
  await page.goto('/');
  expect(await sobras(page)).toEqual([]);
});

test('R-15: nada passa da borda de 320 a 1920 px, em inglês', async ({ page }) => {
  await page.goto('/en/');
  expect(await sobras(page)).toEqual([]);
});

test('R-15: um bloco mais largo que a tela é acusado em cada largura', async ({ page }) => {
  await page.goto('/');
  // A seção corta a sobra, e ele é acusado mesmo assim.
  await page.evaluate(() =>
    document.styleSheets[0]?.insertRule('#ia h2 { min-width: 2000px !important; }'),
  );
  const larguras = (await sobras(page))
    .filter((sobra) => sobra.includes('px: <h2'))
    .map((sobra) => parseInt(sobra));
  expect(larguras).toEqual([320, 360, 768, 900, 1024, 1280, 1920]);
});

test('R-15: um texto que passa da borda é acusado, mesmo que uma caixa o corte', async ({
  page,
}) => {
  await page.goto('/');
  await page.evaluate(() => {
    const caixa = document.createElement('div');
    caixa.textContent = 'comprido '.repeat(400);
    Object.assign(caixa.style, { width: '200px', overflow: 'hidden', whiteSpace: 'nowrap' });
    document.body.append(caixa);
  });
  const achadas = await sobras(page);
  expect(achadas).toHaveLength(7);
  expect(achadas.filter((achada) => !achada.includes('comprido'))).toEqual([]);
});

for (const { caixa, width, overflow, vezes } of [
  { caixa: 'que cabe na tela e a corta', width: '200px', overflow: 'hidden', vezes: 0 },
  { caixa: 'que cabe na tela e não a corta', width: '200px', overflow: 'visible', vezes: 7 },
  { caixa: 'que a corta e também passa da borda', width: '2000px', overflow: 'hidden', vezes: 7 },
])
  test(`R-15: a imagem que passa da borda, numa caixa ${caixa}, é acusada ${vezes} vezes`, async ({
    page,
  }) => {
    await page.goto('/');
    await page.evaluate(
      (estilo) => {
        const caixa = document.createElement('div');
        const imagem = document.createElement('img');
        Object.assign(caixa.style, estilo);
        Object.assign(imagem.style, { width: '3000px', maxWidth: 'none', height: '10px' });
        caixa.append(imagem);
        document.body.append(caixa);
      },
      { width, overflow },
    );
    const imagens = (await sobras(page)).filter((sobra) => sobra.includes('px: <img'));
    expect(imagens).toHaveLength(vezes);
  });

/** Os links do menu que quebram a linha e os pixels livres dos dois lados do menu. */
const folgaDoMenu = (page: Page) =>
  page.getByRole('banner').evaluate((cabecalho) => {
    const caixa = (seletor: string) =>
      cabecalho.querySelector(seletor)?.getBoundingClientRect() ?? new DOMRect();
    const menu = caixa('nav ul');
    const links = [...cabecalho.querySelectorAll('nav a')].filter((link) => link.checkVisibility());
    return {
      quebrados: links.filter((link) => link.clientHeight > 44).map((link) => link.textContent),
      livre: menu.left - caixa('.logo').right + caixa('.cabecalho-direita').left - menu.right,
    };
  });

for (const [caminho, width] of [
  ['/', 900] as const,
  ['/', 1024] as const,
  ['/', 1061] as const,
  ['/en/', 900] as const,
  ['/en/', 1024] as const,
  ['/en/', 1061] as const,
]) {
  // O menu fica a 12 px, ou mais, de cada vizinho.
  test(`R-04, R-15: em ${caminho}, a ${width} px, o menu cabe numa linha, com o botão de som`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 800 });
    await page.goto(caminho);
    const { quebrados, livre } = await folgaDoMenu(page);
    expect(quebrados).toEqual([]);
    expect(livre).toBeGreaterThanOrEqual(2 * 12);
  });
}

test('R-15, R-16: na 404, nada passa da borda e cada link mostra o foco', async ({
  page,
  guarda,
  browserName,
}) => {
  // Sem movimento: o bot entra de fora da tela.
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await guarda.abrir404(page, '/nao-existe/');
  expect(await semContorno(page, browserName)).toEqual([]);
  expect(await sobras(page)).toEqual([]);
  await guarda.abrir404(page, '/en/nao-existe/');
  expect(await semContorno(page, browserName)).toEqual([]);
  expect(await sobras(page)).toEqual([]);
});

/** Onde cada título, texto e link começa. */
const alturas = (page: Page) =>
  page
    // A abertura sai no meio da medida: ela cobre a página, e não a empurra.
    .locator(':is(h1, h2, p, a):not(.abertura *)')
    .evaluateAll((elementos) => elementos.map((elemento) => elemento.getBoundingClientRect().top));

/**
 * Espera a fonte entrar em uso, com todos os pesos que a página pediu. A leitura da altura faz o
 * navegador montar a página, que é quando ele pede as fontes. Sem nenhuma na lista, o estilo ainda
 * não chegou. A espera é no Node: dentro da página, ela trava sem JavaScript.
 */
const esperarFonte = (page: Page, nome: string, emUso = true) =>
  expect
    .poll(
      () =>
        page.evaluate(
          ([nome, emUso]) => {
            const estados = [...document.fonts]
              .filter(({ family }) => family.replaceAll('"', '') === nome)
              .map(({ status }) => status);
            return (
              document.body.offsetHeight > 0 &&
              estados.length > 0 &&
              !estados.includes('loading') &&
              (!emUso || estados.includes('loaded'))
            );
          },
          [nome, emUso] as const,
        ),
      { timeout: 15_000 },
    )
    .toBe(true);

/**
 * Prende a Figtree no servidor, solta e diz quantos pixels andou o texto que mais andou. A reserva
 * também carrega depois da página: sem a espera, a medida sairia com uma fonte qualquer.
 */
async function empurraoDaFonte(page: Page, caminho: string, motor: string): Promise<number> {
  let soltar = () => {};
  const presa = new Promise<void>((pronto) => (soltar = pronto));
  await page.route('**/figtree.woff2', async (rota) => {
    await presa;
    await rota.continue();
  });
  await page.goto(caminho, { waitUntil: 'commit' });
  await page.getByRole('contentinfo').waitFor();
  // O Firefox não carrega a reserva enquanto espera a Figtree: ele usa a Arial, do base.css.
  await esperarFonte(page, 'Figtree reserva', motor !== 'firefox');
  const jaChegou = await page.evaluate(() =>
    [...document.fonts].some(
      ({ family, status }) => family.replaceAll('"', '') === 'Figtree' && status === 'loaded',
    ),
  );
  expect(jaChegou, 'a Figtree chegou antes da primeira medida: a rota não a prendeu').toBe(false);
  const antes = await alturas(page);
  soltar();
  await esperarFonte(page, 'Figtree');
  const depois = await alturas(page);
  return Math.max(...depois.map((altura, i) => Math.abs(altura - (antes[i] ?? 0))));
}

test.describe('com a página ainda parada', () => {
  // A Figtree presa segura também o load, e a guarda interage nele: o movimento chegaria junto com a
  // fonte, e "Como funciona", fora da tela, trocaria de desenho no meio da medida. Com ela já rolando,
  // quem mede a fonte é como-funciona.spec.ts.
  test.use({ interage: false });

  // O Chrome só conta no CLS o que anda 3 px ou mais: https://wicg.github.io/layout-instability/
  test('R-15: a chegada da fonte não empurra a página em português', async ({
    page,
    browserName,
  }) => {
    expect(await empurraoDaFonte(page, '/', browserName)).toBeLessThan(3);
  });

  test('R-15: a chegada da fonte não empurra a página em inglês', async ({ page, browserName }) => {
    expect(await empurraoDaFonte(page, '/en/', browserName)).toBeLessThan(3);
  });

  // A 330 px, os links em inglês ganhavam uma linha quando a fonte chegava, e o CLS ia a 0,25.
  test('R-15: a chegada da fonte não empurra a página em inglês a 330 px', async ({
    page,
    browserName,
  }) => {
    await page.setViewportSize({ width: 330, height: 640 });
    expect(await empurraoDaFonte(page, '/en/', browserName)).toBeLessThan(3);
  });

  // A 320 px, "AI in your operation" cabia numa linha na reserva e em duas na Figtree.
  test('R-15: a chegada da fonte não empurra a página em inglês a 320 px', async ({
    page,
    browserName,
  }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    expect(await empurraoDaFonte(page, '/en/', browserName)).toBeLessThan(3);
  });
});

test.describe('sem JavaScript', () => {
  test.use({ javaScriptEnabled: false });

  test('R-15: a chegada da fonte não empurra a página em inglês a 330 px', async ({
    page,
    browserName,
  }) => {
    await page.setViewportSize({ width: 330, height: 640 });
    expect(await empurraoDaFonte(page, '/en/', browserName)).toBeLessThan(3);
  });
});

/** Quanto a largura dos textos de cada peso muda da reserva para a Figtree, em %. */
const diferencaDeLargura = (page: Page) =>
  page.evaluate(async () => {
    const lapis = document.createElement('canvas').getContext('2d');
    if (!lapis) throw new Error('o navegador não tem canvas');
    const largura = async (fonte: string, texto: string) => {
      await document.fonts.load(fonte);
      lapis.font = fonte;
      return lapis.measureText(texto).width;
    };
    const diferenca = async (peso: number, seletor: string) => {
      const textos = [...document.querySelectorAll(seletor)].map((parte) => parte.textContent);
      const texto = textos.join(' ');
      const reserva = await largura(`${peso} 100px "Figtree reserva"`, texto);
      return 100 * Math.abs(reserva / (await largura(`${peso} 100px Figtree`, texto)) - 1);
    };
    return {
      textos: await diferenca(400, 'p'),
      links: await diferenca(600, 'li a'),
      titulos: await diferenca(800, 'h1, h2'),
    };
  });

test('R-15: a fonte reserva tem a largura da Figtree em português', async ({ page }) => {
  await page.goto('/');
  const diferenca = await diferencaDeLargura(page);
  expect(Math.max(...Object.values(diferenca)), JSON.stringify(diferenca)).toBeLessThan(2);
});

test('R-15: a fonte reserva tem a largura da Figtree em inglês', async ({ page }) => {
  await page.goto('/en/');
  const diferenca = await diferencaDeLargura(page);
  expect(Math.max(...Object.values(diferenca)), JSON.stringify(diferenca)).toBeLessThan(2);
});

// "Como funciona" fica de fora: ela tem 100 px parada e nenhum enquanto a rolagem desenha.
for (const { width, embaixo } of [
  { width: 360, embaixo: '100px' },
  { width: 899, embaixo: '100px' },
  { width: 900, embaixo: '110px' },
  { width: 1920, embaixo: '110px' },
])
  test(`R-15: a ${width} px, o espaço embaixo de cada seção é o do desenho aprovado`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/');
    for (const id of ['servicos', 'medida', 'trabalhos', 'quem', 'duvidas'])
      await expect(page.locator(`#${id}`)).toHaveCSS('padding-bottom', embaixo);
  });
