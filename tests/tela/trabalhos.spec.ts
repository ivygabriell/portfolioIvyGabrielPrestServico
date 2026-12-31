// Trabalhos (R-17): trocar de categoria, o arranjo de um a seis cartões e o que sobra
// sem script. A página de verdade só diz o que vale para qualquer lista; os números estão na bancada.
import type { Locator, Page } from '@playwright/test';
import { LISTA } from '../../src/secoes/trabalhos/lista.textos';
import { en } from '../../src/textos/en';
import { pt } from '../../src/textos/pt';
import { violacoesDoAxe } from './apoio/axe';
import { expect as naBancada, test as bancada } from './apoio/bancada';
import { FOLGA } from './apoio/folga';
import { tab } from './apoio/menu';
import { esperarReact } from './apoio/react';
import { expect, test } from './apoio/tela';
import { escolherTema } from './apoio/tema';

const LARGURAS = [320, 360, 768, 900, 1024, 1280, 1920];
/** O espaçamento que a WCAG 1.4.12 manda aceitar. */
const ESPACADO =
  '* { line-height: 1.5 !important; letter-spacing: 0.12em !important; word-spacing: 0.16em !important; }';

const abas = (dentro: Page | Locator) => dentro.locator('.trabalhos-abas button');
const categorias = (dentro: Page | Locator) =>
  dentro.locator('.trabalhos-categoria').filter({ visible: true }).locator('h3');
const cartoes = (dentro: Page | Locator) => dentro.locator('.trabalho').filter({ visible: true });
const caso = (page: Page, nome: 'pt' | 'en' | 'sem-endereco') =>
  page.locator(`[data-caso="${nome}"]`);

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

const TOTAL = LISTA.flatMap(({ trabalhos }) => trabalhos).length;

for (const [caminho, { trabalhos: textos }] of [['/', pt] as const, ['/en/', en] as const]) {
  const nomes = LISTA.map(({ id }) => textos.categorias[id]);

  test.describe(`Trabalhos, em ${caminho}`, () => {
    for (const [quando, espacado] of [
      ['', false] as const,
      [', com o texto mais espaçado', true] as const,
    ])
      test(`R-17, R-15, R-14: nada é cortado nem coberto, de 320 a 1920 px${quando}`, async ({
        page,
      }) => {
        await page.emulateMedia({ reducedMotion: 'reduce' });
        await page.goto(caminho);
        await esperarReact(page);
        if (espacado)
          await page.evaluate((regra) => document.styleSheets[0]?.insertRule(regra), ESPACADO);
        const achados: string[] = [];
        for (const width of LARGURAS) {
          await page.setViewportSize({ width, height: 720 });
          achados.push(...(await defeitos(page.locator('#trabalhos'))));
        }
        expect(achados).toEqual([]);
      });

    test.describe('sem JavaScript', () => {
      test.use({ javaScriptEnabled: false });

      test('R-17: as categorias todas aparecem, uma embaixo da outra', async ({ page }) => {
        await page.goto(caminho);
        await expect(categorias(page)).toHaveText(nomes);
        await expect(cartoes(page)).toHaveCount(TOTAL);
        await expect(abas(page).filter({ visible: true })).toHaveCount(0);
        const altos = await page
          .locator('.trabalhos-categoria')
          .evaluateAll((partes) => partes.map((parte) => parte.getBoundingClientRect()));
        const embaixo = altos.slice(1).every(({ top }, i) => top >= (altos[i]?.bottom ?? 0) - 1);
        expect(embaixo).toBe(true);
      });
    });
  });
}

for (const width of [700, 1050])
  test(`R-17: no papel de ${width} px, sai o texto de todos os trabalhos, sem seta nem espaço vazio`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/');
    await page.emulateMedia({ media: 'print' });
    await expect(categorias(page)).toHaveText(LISTA.map(({ id }) => pt.trabalhos.categorias[id]));
    await expect(cartoes(page)).toHaveCount(TOTAL);
    await expect(
      page.locator('.trabalho-seta, .trabalho-tela').filter({ visible: true }),
    ).toHaveCount(0);
    const medidas = await cartoes(page).evaluateAll((itens) =>
      itens.map((item) => {
        const texto = item.querySelector('.trabalho-texto')?.getBoundingClientRect();
        const { width: largura, height: altura } = item.getBoundingClientRect();
        const selo = getComputedStyle(item.querySelector('.trabalho-selo') ?? item);
        return {
          // Com ou sem os fundos impressos, o selo se lê.
          selo: [selo.color, selo.backgroundColor],
          textoNaLarguraToda: Math.abs((texto?.width ?? 0) - largura) < 1,
          semVazio: altura - (texto?.height ?? 0) < 1,
        };
      }),
    );
    expect(medidas).toEqual(
      Array(TOTAL).fill({
        selo: ['rgb(27, 22, 19)', 'rgba(0, 0, 0, 0)'],
        textoNaLarguraToda: true,
        semVazio: true,
      }),
    );
  });

/** Cada degrau das larguras máximas em trabalhos.css, dos dois lados, e as telas mais comuns. */
const DEGRAUS = [
  320, 339, 340, 349, 350, 360, 375, 389, 390, 404, 405, 412, 430, 689, 690, 768, 900, 1024, 1059,
  1060, 1150, 1279, 1280, 1366, 1440, 1529, 1530, 1920,
];

/** Os textos dos cartões que mudam de linha com a FOLGA a menos ou a mais, ou de uma fonte para outra. */
const semFolga = (page: Page) =>
  page.evaluate((folga) => {
    const folha = document.styleSheets[0];
    if (!folha) throw new Error('falta o estilo');
    const textos = [...document.querySelectorAll<HTMLElement>('.trabalho :is(h4, p)')];
    if (textos.length === 0) throw new Error('faltam os textos');
    // A largura que o texto pode ocupar, e não a que ele ocupa.
    textos.forEach(({ style }) => (style.width = '100%'));
    const larguras = textos.map((texto) => {
      const { marginRight } = getComputedStyle(texto);
      const limite = parseFloat(getComputedStyle(texto).maxWidth) || Infinity;
      return Math.min(limite, texto.offsetWidth - Math.min(0, parseFloat(marginRight)));
    });
    const linhasCom = (parte: number) => {
      textos.forEach(({ style }, i) => {
        style.maxWidth = 'none';
        style.width = `${(larguras[i] ?? 0) * parte}px`;
      });
      return textos.map((texto) =>
        Math.round(texto.offsetHeight / parseFloat(getComputedStyle(texto).lineHeight)),
      );
    };
    const achados: string[] = [];
    const emCadaFonte: number[][] = [];
    for (const fonte of ['Figtree', '"Figtree reserva"', 'Arial']) {
      const regra = folha.insertRule(
        `.trabalho * { font-family: ${fonte} !important; }`,
        folha.cssRules.length,
      );
      const [menos, certo = [], mais] = [1 - folga, 1, 1 + folga].map(linhasCom);
      emCadaFonte.push(certo);
      textos.forEach(({ textContent }, i) => {
        const linhas = [menos?.[i], certo[i], mais?.[i]];
        if (new Set(linhas).size > 1)
          achados.push(`${innerWidth} px, ${fonte}, "${textContent}": ${linhas.join(', ')} linhas`);
      });
      folha.deleteRule(regra);
    }
    textos.forEach((texto, i) => {
      const linhas = emCadaFonte.map((certo) => certo[i]);
      if (new Set(linhas).size > 1)
        achados.push(
          `${innerWidth} px, "${texto.textContent}": ${linhas.join(', ')} linhas nas fontes`,
        );
      texto.removeAttribute('style');
    });
    return achados;
  }, FOLGA);

for (const caminho of ['/', '/en/'])
  test(`R-15: em ${caminho}, cada texto dos cartões tem as mesmas linhas nas três fontes, com folga`, async ({
    page,
  }) => {
    await page.goto(caminho);
    await page.evaluate(() =>
      Promise.all(
        ['Figtree', 'Figtree reserva'].flatMap((fonte) =>
          [500, 800].map((peso) => document.fonts.load(`${peso} 16px "${fonte}"`)),
        ),
      ),
    );
    const achados: string[] = [];
    for (const width of DEGRAUS) {
      await page.setViewportSize({ width, height: 800 });
      achados.push(...(await semFolga(page)));
    }
    expect(achados).toEqual([]);
  });

// Uma medida por teste: no Firefox do CI, cada uma leva vários segundos.
for (const tema of ['claro', 'escuro'] as const)
  for (const { id } of LISTA) {
    const nome = pt.trabalhos.categorias[id];
    test(`R-14: o axe não acusa nada em ${nome}, no tema ${tema}`, async ({ page }) => {
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await page.goto('/');
      await esperarReact(page);
      await escolherTema(page, tema);
      await abas(page).filter({ hasText: nome }).click();
      await expect(categorias(page)).toHaveText([nome]);
      expect(await violacoesDoAxe(page)).toEqual([]);
    });
  }

bancada.describe('na bancada', () => {
  bancada.use({ nomeDaBancada: 'dos-trabalhos' });

  bancada(
    'R-17: o clique mostra só a categoria escolhida e diz qual é',
    async ({ page, abrirBancada }) => {
      await abrirBancada();
      await esperarReact(page);
      const janela = caso(page, 'en');
      const grupo = janela.getByRole('group', { name: 'Choose the type of work' });
      await naBancada(categorias(janela)).toHaveText(['Systems']);
      await naBancada(cartoes(janela)).toHaveCount(1);
      await grupo.getByRole('button', { name: 'Dashboards', pressed: false }).click();
      await naBancada(grupo.getByRole('button', { pressed: true })).toHaveText(['Dashboards']);
      await naBancada(categorias(janela)).toHaveText(['Dashboards']);
      await naBancada(cartoes(janela)).toHaveCount(5);
    },
  );

  bancada(
    'R-17: o teclado chega à aba seguinte e a escolhe, sem perder o foco',
    async ({ page, abrirBancada, browserName }) => {
      await abrirBancada();
      await esperarReact(page);
      const janela = caso(page, 'pt');
      await abas(janela).first().focus();
      await page.keyboard.press(tab(browserName));
      const seguinte = abas(janela).nth(1);
      await naBancada(seguinte).toBeFocused();
      await page.keyboard.press('Enter');
      await naBancada(seguinte).toHaveAttribute('aria-pressed', 'true');
      await naBancada(seguinte).toBeFocused();
      await naBancada(categorias(janela)).toHaveText(['Aplicativos']);
    },
  );

  bancada(
    'R-14: no celular, o Tab vai de aba em aba, e cada uma entra na tela com o foco',
    async ({ page, abrirBancada, browserName }) => {
      await page.setViewportSize({ width: 320, height: 640 });
      await abrirBancada();
      await esperarReact(page);
      const todas = await abas(caso(page, 'pt')).all();
      naBancada(todas).toHaveLength(5);
      // Volta um passo e vem pelo Tab: a fileira que rola não pode ser uma parada.
      await todas[0]?.focus();
      await page.keyboard.press(`Shift+${tab(browserName)}`);
      for (const aba of todas) {
        await page.keyboard.press(tab(browserName));
        await naBancada(aba).toBeFocused();
        // A borda da fileira arredonda, e sobra uma fração de pixel.
        await naBancada(aba).toBeInViewport({ ratio: 0.99 });
      }
    },
  );

  bancada(
    'R-17: no celular, a aba escolhida fica inteira à vista, e a página não rola',
    async ({ page, abrirBancada }) => {
      await page.setViewportSize({ width: 320, height: 640 });
      await abrirBancada();
      await esperarReact(page);
      const ultima = abas(caso(page, 'pt')).last();
      // A fileira, e não a aba: rolar até a aba já a traria para a tela, e quem faz isso é a escolha.
      await caso(page, 'pt').locator('.trabalhos-abas').scrollIntoViewIfNeeded();
      const antes = await page.evaluate(() => scrollY);
      await ultima.evaluate((aba: HTMLButtonElement) => aba.click());
      await naBancada
        .poll(() =>
          ultima.evaluate((aba) => {
            const { left, right } = aba.getBoundingClientRect();
            return left >= 20 && right <= innerWidth - 20;
          }),
        )
        .toBe(true);
      naBancada(await page.evaluate(() => scrollY)).toBe(antes);
    },
  );

  bancada(
    'R-14: com menos movimento, a aba, o endereço e os cartões já estão no fim depois do clique',
    async ({ page, abrirBancada }) => {
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await page.setViewportSize({ width: 320, height: 640 });
      await abrirBancada();
      await esperarReact(page);
      const janela = caso(page, 'pt');
      await janela.locator('.trabalhos-abas').scrollIntoViewIfNeeded();
      // Uma leitura só, na mesma volta do clique: esperar esconderia uma troca que anda.
      const depois = await janela.evaluate(async (raiz) => {
        const aba = [...raiz.querySelectorAll<HTMLButtonElement>('.trabalhos-abas button')].at(-1);
        aba?.click();
        await new Promise((pronto) => setTimeout(pronto));
        const { left = 0, right = 0 } = aba?.getBoundingClientRect() ?? {};
        return {
          abaAVista: left >= 20 && right <= innerWidth - 20,
          endereco: raiz.querySelector('[data-escolhida="true"] .trabalhos-endereco')?.textContent,
          andando: raiz.getAnimations({ subtree: true }).length,
        };
      });
      naBancada(depois).toEqual({
        abaAVista: true,
        endereco: 'Trabalhos / Atendimento',
        andando: 0,
      });
    },
  );

  bancada(
    'R-21: depois da troca, o bot fica em cima da aba escolhida',
    async ({ page, abrirBancada }) => {
      await page.setViewportSize({ width: 1280, height: 720 });
      await abrirBancada();
      await esperarReact(page);
      const janela = caso(page, 'pt');
      const aba = abas(janela).nth(2);
      await aba.click();
      await naBancada
        .poll(async () => {
          const embaixo = await aba.boundingBox();
          const bot = await janela.locator('.bot').boundingBox();
          if (!embaixo || !bot) return 'sem caixa';
          return Math.abs(embaixo.x + embaixo.width / 2 - bot.x - bot.width / 2);
        })
        .toBeLessThan(2);
    },
  );

  bancada(
    'R-15: a foto de uma categoria só é buscada quando ela é escolhida',
    async ({ page, abrirBancada }) => {
      const pedidas: string[] = [];
      page.on('request', (pedido) => pedidas.push(new URL(pedido.url()).pathname));
      await abrirBancada();
      await esperarReact(page);
      const janela = caso(page, 'pt');
      await janela.locator('.trabalhos-janela').scrollIntoViewIfNeeded();
      await page.waitForLoadState('networkidle');
      naBancada(pedidas.filter((caminho) => caminho.endsWith('foto-coado.webp'))).toEqual([]);
      await abas(janela).nth(3).click();
      await naBancada
        .poll(() => pedidas.some((caminho) => caminho.endsWith('foto-coado.webp')))
        .toBe(true);
    },
  );

  bancada(
    'R-17: com 1 a 6 trabalhos, nada é cortado nem coberto, nas duas línguas',
    async ({ page, abrirBancada }) => {
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await abrirBancada();
      await esperarReact(page);
      const achados: string[] = [];
      for (const width of LARGURAS) {
        await page.setViewportSize({ width, height: 720 });
        for (const nome of ['pt', 'en', 'sem-endereco'] as const)
          achados.push(...(await defeitos(caso(page, nome).locator('section'))));
      }
      naBancada(achados).toEqual([]);
    },
  );

  bancada('R-17: a 1280 px, cada quantidade tem o seu arranjo', async ({ page, abrirBancada }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.setViewportSize({ width: 1280, height: 720 });
    await abrirBancada();
    await esperarReact(page);
    const arranjos = (nome: 'pt' | 'sem-endereco') =>
      caso(page, nome).evaluate(async (raiz) => {
        const achados: { porLinha: number[]; alturaDoPrimeiro: number }[] = [];
        for (const aba of raiz.querySelectorAll<HTMLButtonElement>('.trabalhos-abas button')) {
          aba.click();
          await new Promise((pronto) => setTimeout(pronto));
          const caixas = [...raiz.querySelectorAll('[data-escolhida="true"] .trabalho')].map(
            (item) => item.getBoundingClientRect(),
          );
          const alto = Math.min(...caixas.map(({ top }) => top));
          const baixo = Math.max(...caixas.map(({ bottom }) => bottom));
          const linhas = [...new Set(caixas.map(({ top }) => Math.round(top)))];
          achados.push({
            porLinha: linhas.map(
              (linha) => caixas.filter(({ top }) => Math.round(top) === linha).length,
            ),
            // 1 é a altura do arranjo todo.
            alturaDoPrimeiro: Math.round(((caixas[0]?.height ?? 0) / (baixo - alto)) * 10) / 10,
          });
        }
        return achados;
      });
    naBancada(await arranjos('sem-endereco')).toEqual([{ porLinha: [2], alturaDoPrimeiro: 1 }]);
    naBancada(await arranjos('pt')).toEqual([
      { porLinha: [1], alturaDoPrimeiro: 1 },
      { porLinha: [2, 1], alturaDoPrimeiro: 1 },
      { porLinha: [2, 2], alturaDoPrimeiro: 0.5 },
      { porLinha: [2, 2, 1], alturaDoPrimeiro: 0.3 },
      { porLinha: [2, 2, 2], alturaDoPrimeiro: 0.3 },
    ]);
  });

  bancada(
    'R-17: com endereço, o cartão todo é o link do seu trabalho',
    async ({ page, abrirBancada }) => {
      await abrirBancada();
      await esperarReact(page);
      const destinos = await caso(page, 'en')
        .locator('[data-escolhida="true"] .trabalho')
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

  bancada(
    'R-17: na prévia, o clique em qualquer parte do cartão sem endereço avisa',
    async ({ page, abrirBancada }) => {
      await abrirBancada();
      await esperarReact(page);
      const janela = caso(page, 'sem-endereco');
      await cartoes(janela)
        .first()
        .click({ position: { x: 20, y: 20 } });
      await naBancada(janela.locator('[aria-live]')).toHaveText(
        "This project's site opens here: Sales and finance together 1. It hasn't been built yet.",
      );
      await naBancada(page).toHaveURL('/bancada/');
    },
  );

  bancada.describe('sem JavaScript', () => {
    bancada.use({ javaScriptEnabled: false });

    bancada(
      'R-17: o cartão com endereço abre o site do seu trabalho',
      async ({ page, abrirBancada, guarda }) => {
        await page.route('https://producao.example/', (rota) =>
          rota.fulfill({ contentType: 'text/html', body: '<h1>O site</h1>' }),
        );
        await abrirBancada();
        await cartoes(caso(page, 'pt')).last().click();
        await naBancada(page).toHaveURL('https://producao.example/');
        // O único aviso da guarda é a saída para o outro site, feita pelo clique.
        naBancada(await guarda.recolher()).toEqual(['outro domínio: https://producao.example/']);
      },
    );

    for (const width of [360, 1280])
      bancada(
        `R-17: a ${width} px, só o cartão com endereço mostra a seta de abrir`,
        async ({ page, abrirBancada }) => {
          await page.setViewportSize({ width, height: 720 });
          await abrirBancada();
          const setas = (nome: 'pt' | 'sem-endereco') =>
            caso(page, nome).locator('.trabalho-seta').filter({ visible: true });
          await naBancada(setas('pt')).toHaveCount(19);
          await naBancada(cartoes(caso(page, 'sem-endereco'))).toHaveCount(2);
          await naBancada(setas('sem-endereco')).toHaveCount(0);
        },
      );
  });
});
