// Títulos, blocos, logo, botão e cena calma no navegador (R-21, R-14). As contas e as interrupções
// estão em src/movimento/*.test.ts.
import type { Page } from '@playwright/test';
import { build } from 'vite';
import { en } from '../../src/textos/en';
import { pt } from '../../src/textos/pt';
import { pararRelogio, rolarAte } from './apoio/relogio';
import { expect, test } from './apoio/tela';
import { pararOTopo } from './apoio/topo';
import { escolherTema } from './apoio/tema';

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
      if (!(texto instanceof Text)) throw new Error('título sem texto');
      const trecho = document.createRange();
      const { top } = titulo.getBoundingClientRect();
      const porLinha = new Map<number, string>();
      [...texto.data].forEach((letra, i) => {
        trecho.setStart(texto, i);
        trecho.setEnd(texto, i + 1);
        const y = Math.round(trecho.getBoundingClientRect().top - top);
        porLinha.set(y, (porLinha.get(y) ?? '') + letra);
      });
      return [...porLinha].map(([y, linha]) => ({ y, linha }));
    }),
  );

/** O texto de cada linha é igual, e a altura muda no máximo 1 px, que é o arredondamento. */
function compararLinhas(
  depois: Awaited<ReturnType<typeof linhas>>,
  antes: Awaited<ReturnType<typeof linhas>>,
) {
  const textos = (todas: typeof antes) => todas.map((titulo) => titulo.map(({ linha }) => linha));
  expect(textos(depois)).toEqual(textos(antes));
  const alturas = (todas: typeof antes) => todas.flat().map(({ y }) => y);
  const esperadas = alturas(antes);
  const diferencas = alturas(depois).map((y, i) => Math.abs(y - (esperadas[i] ?? Infinity)));
  expect(Math.max(...diferencas)).toBeLessThanOrEqual(1);
}

/** Espera o script esconder o que está fora da tela. O rodapé está sempre fora ao abrir. */
const esperarEspera = (page: Page) =>
  expect(page.locator('.rodape .logo')).toHaveAttribute('data-espera');

/**
 * A entrada dos blocos não anda sozinha: fica no primeiro quadro, como se andasse, até o adiantar. O
 * relógio da página também para no linkEntrando. Assim o gesto cai sempre no meio da entrada, e a
 * demora da máquina não conta como tempo da pessoa.
 */
const segurarEntrada = (page: Page) =>
  page.addInitScript(() => {
    const original = Element.prototype.animate;
    Element.prototype.animate = function (...argumentos) {
      const animacao = original.apply(this, argumentos);
      animacao.playbackRate = 0;
      return animacao;
    };
    // Leva ao fim o que está andando na lista do rodapé. O que o site pausou continua parado.
    const adiantar = () => {
      const lista = document.querySelector('.rodape ul');
      for (const animacao of lista?.getAnimations({ subtree: true }) ?? []) {
        if (animacao.playState !== 'running') continue;
        animacao.playbackRate = 1;
        animacao.finish();
      }
    };
    Object.assign(window, { adiantar });
  });
type ComAdiantar = { adiantar: () => void };
const adiantar = (page: Page) => page.evaluate(() => (window as unknown as ComAdiantar).adiantar());

/**
 * Quantas animações ainda vão acabar. Os fluxos de Serviços se repetem sem fim, e a transição de uma
 * tela que o navegador pulou, por content-visibility, fica congelada.
 */
const entradasEmCurso = () =>
  document
    .getAnimations()
    .filter(
      ({ effect }) =>
        effect instanceof KeyframeEffect &&
        effect.getComputedTiming().endTime !== Infinity &&
        effect.target?.checkVisibility({ contentVisibilityAuto: true }),
    ).length;

async function rolarAteOFim(page: Page) {
  for (const parte of await page
    .locator(
      'main h2, .servicos-item h3, .duvida, .sobre-foto, .sobre-promessas li, footer .logo, footer ul',
    )
    .all()) {
    await parte.scrollIntoViewIfNeeded();
    await expect(parte).toBeInViewport({ ratio: 0.6 });
  }
  // O título da chamada final só sobe quando os bots trazem a placa.
  await page.locator('.placa').scrollIntoViewIfNeeded();
  await expect(page.locator('[data-placa]')).toHaveCount(0);
  await expect(page.locator('[data-espera]')).toHaveCount(0);
}

/**
 * O lugar de cada elemento na página. O que é sticky anda junto com a tela, e esse andar não é um
 * deslocamento: a medida é a do lugar dele na página, como se não estivesse preso.
 */
const lugares = (page: Page, seletor: string) =>
  page.evaluate((seletor) => {
    const presos = [...document.querySelectorAll<HTMLElement>('body *')].filter(
      (parte) => getComputedStyle(parte).position === 'sticky',
    );
    presos.forEach((preso) => preso.style.setProperty('position', 'relative', 'important'));
    const medidas = [...document.querySelectorAll(seletor)].map((parte) =>
      parte instanceof HTMLElement
        ? [parte.offsetTop, parte.offsetLeft, parte.offsetWidth, parte.offsetHeight]
        : [],
    );
    presos.forEach((preso) => preso.style.removeProperty('position'));
    return medidas;
  }, seletor);

test('R-21: o palco preso só é acusado quando muda de lugar na página', async ({ page }) => {
  await page.goto('/');
  const secao = page.locator('#como');
  await expect(secao).toHaveAttribute('data-rolando');
  const antes = await lugares(page, '.como-palco');
  await secao.evaluate((parte) => {
    scrollBy({ top: parte.getBoundingClientRect().top + 900, behavior: 'instant' });
  });
  expect(await lugares(page, '.como-palco')).toEqual(antes);
  await page.locator('.como-palco').evaluate((palco) => (palco.style.marginTop = '9px'));
  expect(await lugares(page, '.como-palco')).not.toEqual(antes);
});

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
      compararLinhas(await linhas(page), antes);
      await soltar(page);
      await expect(page.locator('.letras')).toHaveCount(0);
      compararLinhas(await linhas(page), antes);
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
    const nomes = await titulo.getByRole('heading', { level: 2 }).allInnerTexts();
    expect(nomes).toEqual([textos.secoes.duvidas]);
  });

  test(`R-21: em ${caminho}, cada entrada acontece uma vez e nada desloca a página`, async ({
    page,
  }) => {
    await page.goto(caminho);
    await page.evaluate(() => document.fonts.ready);
    await esperarEspera(page);
    // A passagem do topo não é uma entrada, e a troca que a para também não.
    await pararOTopo(page);
    await expect(page.locator('.topo-escolha [aria-pressed="true"]')).toHaveCount(1);
    await expect.poll(() => page.evaluate(() => document.getAnimations().length)).toBe(0);
    // Os que não se movem, para medir também no meio; e todos, para medir parados.
    const partes = 'main > section, main h2, main h2 + p, footer, footer > *';
    const tudo = 'main *, footer *';
    const [partesAntes, tudoAntes] = [await lugares(page, partes), await lugares(page, tudo)];
    await rolarAteOFim(page);
    expect(await lugares(page, partes)).toEqual(partesAntes);
    await expect.poll(() => page.evaluate(entradasEmCurso), { timeout: 5000 }).toBe(0);
    expect(await lugares(page, tudo)).toEqual(tudoAntes);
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
  await pararNoMeio(page);
  await page.goto('/');
  await escolherTema(page, 'escuro');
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

/** Rola até a lista do rodapé e diz, no primeiro quadro da entrada, onde a pessoa vê o link. */
async function linkEntrando(page: Page) {
  await segurarEntrada(page);
  await page.clock.install();
  await page.goto('/');
  await esperarEspera(page);
  const lugar = await page.locator('.rodape ul').evaluate(async (lista) => {
    lista.scrollIntoView({ block: 'center' });
    while (lista.querySelector('[data-espera]'))
      await new Promise((pronto) => requestAnimationFrame(pronto));
    const { left, top, height } =
      lista.querySelector('a')?.getBoundingClientRect() ?? new DOMRect();
    const movendo = lista.getAnimations({ subtree: true }).length;
    return { x: left + 10, y: top + height / 2, borda: top + height - 6, movendo };
  });
  expect(lugar.movendo).toBeGreaterThan(0);
  await page.clock.pauseAt(Date.now() + 60_000);
  return lugar;
}

test('R-14: o clique no meio de um link que ainda entra vale', async ({ page }) => {
  const { x, y } = await linkEntrando(page);
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.clock.runFor(80);
  await adiantar(page);
  await page.mouse.up();
  await expect(page.locator('#servicos:target')).toHaveCount(1);
});

test('R-14: o clique na borda de um link que ainda entra vale, mesmo segurado', async ({
  page,
}) => {
  const { x, borda } = await linkEntrando(page);
  // Quem aperta tem de acertar o link: senão, o teste não provaria nada.
  const apertado = page.evaluate(
    () =>
      new Promise((pronto) =>
        addEventListener('pointerdown', ({ target }) =>
          pronto(target instanceof Element && target.closest('a')?.hash),
        ),
      ),
  );
  await page.mouse.move(x, borda);
  await page.mouse.down();
  expect(await apertado).toBe('#servicos');
  // Menos que o prazo da pausa, de 600 ms. Sem a pausa, o link sairia de baixo do ponteiro.
  await page.clock.runFor(400);
  await adiantar(page);
  await page.mouse.up();
  await expect(page.locator('#servicos:target')).toHaveCount(1);
});

/** O aviso de que a lista do rodapé chegou à tela só vem quando o teste chama o avisarLista. */
const segurarAviso = (page: Page) =>
  page.addInitScript(() => {
    const Original = IntersectionObserver;
    window.IntersectionObserver = class extends Original {
      constructor(aoMudar: IntersectionObserverCallback, opcoes?: IntersectionObserverInit) {
        super((entradas, observador) => {
          const daLista = entradas.at(-1)?.target.matches('.rodape ul');
          const avisar = () => aoMudar(entradas, observador);
          if (daLista && entradas.at(-1)?.isIntersecting)
            Object.assign(window, { avisarLista: avisar });
          else avisar();
        }, opcoes);
      }
    };
  });
type ComAviso = { avisarLista?: () => void };

test('R-14: o clique que começa antes de a lista entrar vale', async ({ page }) => {
  await segurarAviso(page);
  await page.goto('/');
  await esperarEspera(page);
  const link = page.locator('.rodape li a').first();
  await expect(page.locator('.rodape li').first()).toHaveAttribute('data-espera');
  await link.evaluate((elemento) =>
    elemento.scrollIntoView({ block: 'center', behavior: 'instant' }),
  );
  await page.waitForFunction(() => 'avisarLista' in window);
  // Perto do topo do link: a entrada começa 26 px abaixo, e o ponteiro ficaria fora dele.
  await link.hover({ position: { x: 10, y: 4 } });
  await page.mouse.down();
  await page.evaluate(() => (window as unknown as ComAviso).avisarLista?.());
  await page.mouse.up();
  await expect(page.locator('#servicos:target')).toHaveCount(1);
});

test('R-14: o link apertado entre dois quadros da entrada não sai do lugar', async ({ page }) => {
  // Dez vezes mais devagar: numa máquina lenta, a entrada ainda não acabou na hora do aperto.
  await page.addInitScript(() => {
    const original = Element.prototype.animate;
    Element.prototype.animate = function (quadros, opcoes) {
      return original.call(this, quadros, { ...Object(opcoes), duration: 4800 });
    };
  });
  await page.goto('/');
  await esperarEspera(page);
  const { movendo, salto } = await page.locator('.rodape ul').evaluate(async (lista) => {
    const quadro = () => new Promise((pronto) => requestAnimationFrame(pronto));
    const link = lista.querySelector('a');
    const topo = () => link?.getBoundingClientRect().top ?? NaN;
    lista.scrollIntoView({ block: 'center', behavior: 'instant' });
    while (lista.querySelector('[data-espera]')) await quadro();
    await quadro();
    // A página ocupada não desenha, e o WebKit leva o link adiante assim mesmo.
    const livre = performance.now() + 200;
    while (performance.now() < livre);
    const antes = topo();
    link?.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));
    return { movendo: lista.getAnimations({ subtree: true }).length, salto: topo() - antes };
  });
  expect(movendo).toBeGreaterThan(0);
  // Menos de meio pixel, para cima ou para baixo.
  expect(salto).toBeCloseTo(0, 0);
});

for (const gesto of ['botão direito', 'arrasto sem soltar'] as const)
  test(`R-14: ${gesto} num link que ainda entra não deixa nenhum escondido`, async ({ page }) => {
    const { x, y } = await linkEntrando(page);
    await page.mouse.move(x, y);
    await page.mouse.down({ button: gesto === 'botão direito' ? 'right' : 'left' });
    if (gesto === 'arrasto sem soltar') await page.mouse.move(x + 60, y - 40, { steps: 4 });
    await page.clock.runFor(1500);
    await adiantar(page);
    const presos = await page.locator('.rodape li').evaluateAll((itens) =>
      itens.map((item) => ({
        opacidade: getComputedStyle(item).opacity,
        paradas: item.getAnimations().filter(({ playState }) => playState === 'paused').length,
      })),
    );
    expect(presos.length).toBeGreaterThan(0);
    for (const item of presos) expect(item).toEqual({ opacidade: '1', paradas: 0 });
  });

test.describe('com toque', () => {
  test.use({ hasTouch: true });
  test('R-14: o toque num link que ainda entra vale', async ({ page }) => {
    const { x, y } = await linkEntrando(page);
    // O toque inteiro sai de uma vez: quem adianta a entrada no meio dele é a própria página. Se o
    // site não a segurasse, ou a soltasse antes do clique, o link sairia de baixo do dedo.
    await page.evaluate(() => {
      const { adiantar } = window as unknown as ComAdiantar;
      for (const nome of ['pointerdown', 'pointerup']) addEventListener(nome, adiantar);
    });
    await page.touchscreen.tap(x, y);
    await expect(page.locator('#servicos:target')).toHaveCount(1);
  });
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

test('R-21: rolando aos poucos, nada fica para trás escondido', async ({ page }) => {
  await page.goto('/');
  await esperarEspera(page);
  await page.evaluate(async () => {
    // A menor tela tem 640 px de altura: cada parte fica à vista por 16 quadros ou mais.
    for (let y = 0; y < document.documentElement.scrollHeight; y += 40) {
      scrollTo(0, y);
      await new Promise((pronto) => requestAnimationFrame(pronto));
    }
  });
  // O título da placa só aparece, ou deixa de esperar, quando ela chega.
  await expect(page.locator('[data-placa]')).toHaveCount(0);
  await expect(page.locator('[data-espera]')).toHaveCount(0);
});

test.describe('num celular, com a rolagem já depois do título da placa', () => {
  test.use({ viewport: { width: 360, height: 640 } });
  const cena = (page: Page) => page.locator('.chamada-cena');
  const titulo = (page: Page) => page.locator('.placa h2');

  /** Passa o tempo da página até a placa partir ou, com null, até ela chegar. */
  const passarAte = (page: Page, fase: 'vindo' | null) =>
    expect
      .poll(
        async () => {
          await page.clock.runFor(100);
          return cena(page).getAttribute('data-placa');
        },
        { intervals: [10] },
      )
      .toBe(fase);

  /** Abre com a placa à espera e para o relógio da página, que é o da viagem dela. */
  async function abrirParada(page: Page) {
    await page.clock.install();
    await page.goto('/');
    await esperarEspera(page);
    await expect(cena(page)).toHaveAttribute('data-placa', 'fora');
    await page.clock.pauseAt(Date.now() + 60_000);
  }

  /** No fim da página, o título já saiu por cima quando a placa parte. */
  async function irAoFim(page: Page) {
    await abrirParada(page);
    await page.evaluate(() => scrollTo(0, document.documentElement.scrollHeight));
    await passarAte(page, 'vindo');
    await expect(titulo(page)).toHaveAttribute('data-espera');
  }

  test('R-14: a placa chega com o título', async ({ page }) => {
    await irAoFim(page);
    await passarAte(page, null);
    await expect(titulo(page)).not.toBeInViewport();
    await expect(titulo(page)).toHaveCSS('opacity', '1');
  });

  test('R-21: quem para com só a beirada da cena à vista ainda vê o título subir', async ({
    page,
  }) => {
    await abrirParada(page);
    await cena(page).evaluate((parte) =>
      scrollBy(0, parte.getBoundingClientRect().top - innerHeight + 20),
    );
    await passarAte(page, 'vindo');
    await passarAte(page, null);
    await expect(titulo(page)).not.toBeInViewport();
    // As letras sobem no relógio do navegador: paradas, o teste as vê mesmo numa máquina lenta.
    await page.evaluate(() => {
      const original = Element.prototype.animate;
      Element.prototype.animate = function (...argumentos) {
        const animacao = original.apply(this, argumentos);
        animacao.pause();
        return animacao;
      };
    });
    await titulo(page).scrollIntoViewIfNeeded();
    await expect(titulo(page).locator('.letras')).toHaveCount(1);
  });

  test('R-14: quem volta rolando rápido no meio do caminho não perde o título', async ({
    page,
  }) => {
    await irAoFim(page);
    while (await page.evaluate(() => scrollY > 0)) {
      await page.evaluate(() => scrollBy(0, -400));
      await page.clock.runFor(16);
    }
    await expect(cena(page)).not.toHaveAttribute('data-placa');
    await titulo(page).scrollIntoViewIfNeeded();
    await expect(titulo(page)).toHaveCSS('opacity', '1');
  });

  test('R-14: reduzir o movimento no meio do caminho, e desfazer, não esconde o título', async ({
    page,
  }) => {
    await irAoFim(page);
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await expect(cena(page)).not.toHaveAttribute('data-placa');
    await expect(titulo(page)).toHaveCSS('opacity', '1');
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await expect(titulo(page)).toHaveCSS('opacity', '1');
  });
});

test('R-14: no alto contraste, só o texto de verdade aparece, no título, no logo e no botão', async ({
  page,
}) => {
  await page.emulateMedia({ forcedColors: 'active' });
  await pararNoMeio(page);
  await page.goto('/');
  await esperarEspera(page);
  await page.locator('.topo .botao').hover();
  await page.locator('#duvidas h2').scrollIntoViewIfNeeded();
  await page.locator('.rodape .logo').scrollIntoViewIfNeeded();
  for (const parte of ['.topo .botao', '#duvidas h2', '.rodape .logo']) {
    await expect(page.locator(parte)).toHaveAttribute('data-separado');
    await expect(page.locator(`${parte} .letras`)).toBeHidden();
    await expect(page.locator(parte)).not.toHaveCSS('-webkit-text-fill-color', 'rgba(0, 0, 0, 0)');
  }
});

test('R-14: com o espaçamento de texto da pessoa, a cópia continua no lugar', async ({ page }) => {
  await pararNoMeio(page);
  await page.goto('/');
  await esperarEspera(page);
  await page.evaluate(() => {
    document.styleSheets[0]?.insertRule('* { line-height: 1.5 !important; }');
  });
  await page.locator('#duvidas h2').scrollIntoViewIfNeeded();
  const letra = page.locator('#duvidas .letras i').first();
  const [caixa, desenho] = await letra.evaluate((elemento) => [
    getComputedStyle(elemento).height,
    getComputedStyle(elemento, '::before').lineHeight,
  ]);
  expect(desenho).toBe(caixa);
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
      rolldownOptions: {
        input: './tests/tela/apoio/exemplo-do-movimento.navegador.tsx',
        output: { codeSplitting: false },
      },
    },
  });
  const arquivos = 'output' in resultado ? resultado.output : [];
  const script = arquivos.find((arquivo) => arquivo.type === 'chunk');
  if (script?.type !== 'chunk') throw new Error('o Vite não gerou o exemplo.');
  return script.code;
}

/**
 * Põe o exemplo do contrato no fim da página, com o movimento já ligado, a página calma e o relógio
 * parado, e devolve a cena dele. Sem a calma, a espera de quando o arquivo chega seguraria a cena.
 */
async function abrirExemplo(page: Page) {
  const body = await gerarExemplo();
  await page.route('/exemplo.js', (rota) => rota.fulfill({ contentType: 'text/javascript', body }));
  await page.clock.install();
  await page.goto('/');
  await page.addScriptTag({ url: '/exemplo.js', type: 'module' });
  const cena = page.locator('#exemplo section > div');
  await expect(cena).toBeAttached();
  await pararRelogio(page);
  await page.evaluate(() => dispatchEvent(new Event('scroll')));
  await page.clock.runFor(400);
  return cena;
}

// Um bloco que sobe não pode puxar a rolagem. O Firefox ancora a página de outro jeito, e ele só roda no
// CI: por isso as duas larguras valem em todo projeto.
for (const width of [360, 768])
  for (const grupo of ['.sobre-promessas', '.rodape ul'])
    test(`R-21: a ${width} px, a página não rola sozinha enquanto ${grupo} entra`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height: 740 });
      await page.goto('/');
      const blocos = page.locator(`${grupo} > li`);
      await expect(blocos.first()).toHaveAttribute('data-espera');
      const antes = await page.locator(grupo).evaluate((lista) => {
        const { top, height } = lista.getBoundingClientRect();
        scrollBy({ top: top + height / 2 - innerHeight, behavior: 'instant' });
        return scrollY;
      });
      await expect(page.locator(`${grupo} > li[data-espera]`)).toHaveCount(0);
      await expect
        .poll(() =>
          blocos.evaluateAll((itens) => itens.flatMap((item) => item.getAnimations()).length),
        )
        .toBe(0);
      expect(await page.evaluate(() => scrollY)).toBe(antes);
    });

test('R-14: com movimento reduzido, a cena calma à vista não começa', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const cena = await abrirExemplo(page);
  await rolarAte(cena);
  await expect(cena).toBeInViewport({ ratio: 1 });
  await page.clock.runFor(400);
  await expect(cena).not.toHaveAttribute('data-comecou');
  // Ela estava ligada, e era só a preferência que a segurava.
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await expect(cena).toHaveAttribute('data-comecou');
});

test('R-21: passar direto não gasta a cena calma, e ela começa quando a pessoa volta', async ({
  page,
}) => {
  const cena = await abrirExemplo(page);
  await expect(page.locator('#exemplo h2')).toHaveAttribute('data-espera');
  // A página para na cena por menos que os 170 ms da calma e segue.
  await rolarAte(cena);
  await page.clock.runFor(100);
  await rolarAte(page.locator('header'));
  await expect(cena).not.toBeInViewport();
  await page.clock.runFor(400);
  await expect(cena).not.toHaveAttribute('data-comecou');
  await rolarAte(cena);
  await page.clock.runFor(200);
  await expect(cena).toHaveAttribute('data-comecou');
});
