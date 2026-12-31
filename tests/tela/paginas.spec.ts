import type { Page } from '@playwright/test';
import { en } from '../../src/textos/en';
import { pt } from '../../src/textos/pt';
import { segurarAviso } from './apoio/aviso';
import { violacoesDoAxe } from './apoio/axe';
import { contrastesRuins } from './apoio/contraste';
import { botaoDoMenu } from './apoio/menu';
import { expect, test } from './apoio/tela';

test('R-15: abre em português', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('html')).toHaveAttribute('lang', 'pt-BR');
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
});

test('R-15: abre em inglês', async ({ page }) => {
  await page.goto('/en/');
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
});

test('R-14: o axe não acusa nada em português', async ({ page }) => {
  await page.goto('/');
  expect(await violacoesDoAxe(page)).toEqual([]);
});

test('R-14: o axe não acusa nada em inglês', async ({ page }) => {
  await page.goto('/en/');
  expect(await violacoesDoAxe(page)).toEqual([]);
});

test('R-14: o axe mede com a passagem do topo parada', async ({ page }) => {
  await page.clock.install();
  await page.goto('/');
  await violacoesDoAxe(page);
  const frase = page.locator('.topo-entra');
  const medida = await frase.textContent();
  // Mais que um passo dela, que é de 3,4 s.
  await page.clock.runFor(4000);
  await expect(frase).toHaveText(medida ?? '');
});

// Uma medida da página inteira por teste: cada seção nova a deixa mais demorada.
for (const { caminho, textos } of [
  { caminho: '/', textos: pt },
  { caminho: '/en/', textos: en },
]) {
  test(`R-14: em ${caminho}, o axe não acusa nada com o menu aberto`, async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 640 });
    await page.goto(caminho);
    await botaoDoMenu(page).click();
    const idioma = page.getByRole('banner').locator('a[hreflang]:visible');
    await expect(idioma).toHaveCount(1);
    expect(await violacoesDoAxe(page)).toEqual([]);
    await expect(idioma).toHaveCount(1);
  });

  test(`R-14: em ${caminho}, o axe não acusa nada com o aviso à vista`, async ({ page }) => {
    await page.goto(caminho);
    await segurarAviso(page);
    await page.locator('.topo').getByRole('button', { name: textos.comecar }).click();
    await expect(page.getByRole('status')).toHaveCSS('opacity', '1');
    expect(await violacoesDoAxe(page)).toEqual([]);
    await expect(page.getByText(textos.aviso)).toBeVisible();
  });
}

test('R-14: o axe só mede as cores depois que o menu para de abrir', async ({ page, guarda }) => {
  await page.setViewportSize({ width: 360, height: 640 });
  // A 404 não tem cenas: na página principal, a espera delas gastaria o tempo da câmera lenta.
  await guarda.abrir404(page, '/nao-existe/');
  await botaoDoMenu(page).click();
  // Quase no fim e em câmera lenta: sem a espera, a medida pega sempre o último item transparente.
  const itens = await page.locator('#cabecalho-lista').evaluate((lista) => {
    const animacoes = lista.getAnimations({ subtree: true });
    for (const animacao of animacoes) {
      animacao.currentTime = 380;
      animacao.playbackRate = 0.05;
    }
    return animacoes.length;
  });
  expect(itens).toBeGreaterThan(0);
  expect(await violacoesDoAxe(page)).toEqual([]);
});

test('R-14: o axe acusa um erro posto de propósito em português', async ({ page }) => {
  await page.goto('/');
  await page.evaluate(() => document.body.append(document.createElement('button')));
  expect(await violacoesDoAxe(page)).toEqual([expect.stringContaining('button-name')]);
});

test('R-14: o axe acusa um erro posto de propósito em inglês', async ({ page }) => {
  await page.goto('/en/');
  await page.evaluate(() => document.body.append(document.createElement('button')));
  expect(await violacoesDoAxe(page)).toEqual([expect.stringContaining('button-name')]);
});

test('R-14: o axe acusa um contraste ruim num bloco abaixo da dobra', async ({ page }) => {
  await page.goto('/');
  await page.evaluate(() => {
    document.styleSheets[0]?.insertRule('.rodape li a { color: #ccc !important; }');
  });
  await expect(page.getByRole('contentinfo')).not.toBeInViewport();
  expect(await violacoesDoAxe(page)).toEqual([expect.stringContaining('color-contrast')]);
});

test('R-14: o axe falha se um bloco fica preso, escondido', async ({ page }) => {
  await page.goto('/');
  await page.evaluate(() => {
    const preso = document.createElement('p');
    preso.dataset.espera = '';
    document.body.append(preso);
  });
  await expect(violacoesDoAxe(page)).rejects.toThrow('continua escondido');
});

test('R-14: o axe falha se um título fica preso, com as letras separadas', async ({ page }) => {
  await page.goto('/');
  await page.evaluate(() => {
    const preso = document.createElement('p');
    preso.dataset.separado = '';
    document.body.append(preso);
  });
  await expect(violacoesDoAxe(page)).rejects.toThrow('continua escondido');
});

test('R-14: o axe acusa um contraste ruim na placa, que só aparece quando os bots a trazem', async ({
  page,
}) => {
  await page.goto('/');
  await page.evaluate(() => {
    // Os parafusos são um fundo no ::before, e com ele o axe não decide o contraste: aqui, saem.
    document.styleSheets[0]?.insertRule('.placa::before { display: none !important; }');
    document.styleSheets[0]?.insertRule('.placa h2 + p { color: #7f97e8 !important; }');
  });
  expect(await violacoesDoAxe(page)).toEqual([expect.stringContaining('color-contrast')]);
});

test.describe('onde o axe não decide, a conta pela imagem', () => {
  // A captura no WebKit viola a CSP, como conta o tela.ts.
  test.use({ bypassCSP: true, viewport: { width: 360, height: 640 } });

  test('R-14: acusa um contraste ruim na placa', async ({ page }) => {
    await page.goto('/');
    await page.evaluate(() => {
      document.styleSheets[0]?.insertRule('.placa h2 + p { color: #7f97e8 !important; }');
    });
    expect(await violacoesDoAxe(page, { pelaImagem: true })).toEqual([
      expect.stringMatching(/^color-contrast: p "Você vai ter uma reunião.* tem 2\.[34]\d:1/),
    ]);
  });

  test('R-14: acusa um contraste ruim no menu aberto', async ({ page }) => {
    await page.goto('/');
    await page.evaluate(() => {
      document.styleSheets[0]?.insertRule(
        '#cabecalho-lista li:first-child a { color: #999 !important; }',
      );
    });
    await botaoDoMenu(page).click();
    expect(await violacoesDoAxe(page, { pelaImagem: true })).toEqual([
      expect.stringMatching(/^color-contrast: a "Serviços" tem 2\.8\d:1/),
    ]);
  });

  test('R-14: acusa um contraste ruim na pergunta aberta de Dúvidas, que o axe pula', async ({
    page,
  }) => {
    // Só no computador ela não fecha, e o axe a pula.
    await page.setViewportSize({ width: 1280, height: 720 });
    await page.goto('/');
    await page.evaluate(() => {
      document.styleSheets[0]?.insertRule(
        '#duvidas [aria-disabled="true"] * { color: #7f97e8 !important; }',
      );
    });
    expect(await violacoesDoAxe(page, { pelaImagem: true })).toEqual([
      expect.stringMatching(/^color-contrast: span "Quanto custa\?" tem 2\.[34]\d:1/),
    ]);
  });

  /** Um texto claro no começo da página, dentro de uma caixa de 100 px que pode cortá-lo. */
  const porTexto = (page: Page, { aEsquerda, coberto }: { aEsquerda: number; coberto: boolean }) =>
    page.evaluate(
      ({ aEsquerda, coberto }) => {
        const caixa = document.createElement('div');
        caixa.style.cssText = 'position: relative; width: 100px; height: 40px; overflow: hidden';
        const texto = document.createElement('p');
        texto.className = 'de-prova';
        texto.textContent = 'Prova';
        texto.style.cssText = `position: absolute; left: ${aEsquerda}px; margin: 0; color: #eee`;
        const tampa = document.createElement('div');
        tampa.style.cssText = 'position: absolute; inset: 0; background: #fff';
        caixa.append(texto, ...(coberto ? [tampa] : []));
        document.body.prepend(caixa);
      },
      { aEsquerda, coberto },
    );

  test('R-14: não cobra o texto que uma caixa corta por inteiro', async ({ page }) => {
    await page.goto('/');
    await porTexto(page, { aEsquerda: 120, coberto: false });
    expect(await contrastesRuins(page, { semDecisao: ['.de-prova'] })).toEqual([]);
  });

  test('R-14: acusa o texto que outra coisa cobre, porque não deu para medir', async ({ page }) => {
    await page.goto('/');
    await porTexto(page, { aEsquerda: 0, coberto: true });
    expect(await contrastesRuins(page, { semDecisao: ['.de-prova'] })).toEqual([
      'color-contrast: p.de-prova "Prova" não deu para medir',
    ]);
  });

  test('R-14: acusa o texto que não para de andar, porque não deu para medir', async ({ page }) => {
    await page.goto('/');
    await porTexto(page, { aEsquerda: 0, coberto: false });
    await page.locator('.de-prova').evaluate((texto: HTMLElement) => {
      let passos = 0;
      setInterval(() => (texto.style.left = `${(passos += 1) / 10}px`), 10);
    });
    expect(await contrastesRuins(page, { semDecisao: ['.de-prova'] })).toEqual([
      'color-contrast: p.de-prova "Prova" não deu para medir',
    ]);
  });

  test('R-14: acusa o campo que o axe não decidiu, porque não deu para medir', async ({ page }) => {
    await page.goto('/');
    await page.evaluate(() => {
      const campo = document.createElement('input');
      campo.className = 'de-prova';
      document.body.prepend(campo);
    });
    expect(await contrastesRuins(page, { semDecisao: ['.de-prova'] })).toEqual([
      'color-contrast: input.de-prova "" não deu para medir',
    ]);
  });

  test('R-14: acusa uma palavra ilegível no meio de um parágrafo longo', async ({ page }) => {
    await page.goto('/');
    await page.evaluate(() => {
      const caixa = document.createElement('div');
      caixa.style.cssText = 'position: relative; width: 300px; background: #fff';
      const mancha = document.createElement('div');
      mancha.style.cssText = 'position: absolute; width: 60px; height: 24px; background: #222';
      const texto = document.createElement('p');
      texto.className = 'de-prova';
      texto.textContent = 'Uma frase comprida. '.repeat(30);
      texto.style.cssText =
        'position: relative; margin: 0; font: 16px/24px sans-serif; color: #222';
      caixa.append(mancha, texto);
      document.body.prepend(caixa);
    });
    expect(await contrastesRuins(page, { semDecisao: ['.de-prova'] })).toEqual([
      expect.stringMatching(/^color-contrast: p\.de-prova "Uma frase.* tem 1\.00:1/),
    ]);
  });

  test('R-14: mede de novo o texto que sai do lugar no meio da conta', async ({ page }) => {
    await page.goto('/');
    await porTexto(page, { aEsquerda: 0, coberto: false });
    // Como a câmera de Como funciona, que a captura da página inteira acorda.
    await page.locator('.de-prova').evaluate((texto: HTMLElement) => {
      new MutationObserver((_, observador) => {
        observador.disconnect();
        texto.style.left = '50px';
      }).observe(texto, { attributeFilter: ['style'] });
    });
    expect(await contrastesRuins(page, { semDecisao: ['.de-prova'] })).toEqual([
      expect.stringContaining('p.de-prova "Prova" tem 1.'),
    ]);
  });

  test('R-14: devolve a página como estava', async ({ page }) => {
    await page.goto('/');
    await porTexto(page, { aEsquerda: 0, coberto: false });
    const antes = await page.locator('.de-prova').evaluate(({ outerHTML }) => outerHTML);
    expect(await contrastesRuins(page, { semDecisao: ['.de-prova'] })).toEqual([
      expect.stringContaining('p.de-prova "Prova" tem 1.'),
    ]);
    expect(await page.locator('.de-prova').evaluate(({ outerHTML }) => outerHTML)).toBe(antes);
    await expect(page.locator('[data-contraste], [style*="text-fill-color"]')).toHaveCount(0);
  });
});

test('R-14: o axe só mede depois que cada cena chega ao fim', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('.chamada-cena')).toHaveAttribute('data-placa', 'fora');
  await expect(page.locator('.ia-cena')).toHaveAttribute('data-cena', 'espera');
  await violacoesDoAxe(page);
  await expect(page.locator('.chamada-cena')).not.toHaveAttribute('data-placa');
  await expect(page.locator('.ia-cena')).not.toHaveAttribute('data-cena', /espera|procura/);
});

test('R-14: o axe leva ao fim a cena que não acaba ao sair da tela, sem a esperar inteira', async ({
  page,
}) => {
  await page.goto('/');
  // Em câmera lenta, a cena de Sob medida não acabaria sozinha no tempo do teste.
  await page.locator('.medida').evaluate((cena) => {
    new MutationObserver(() => {
      for (const animacao of cena.getAnimations()) animacao.playbackRate = 0.01;
    }).observe(cena, { attributeFilter: ['data-cena'] });
  });
  await expect(page.locator('.medida')).toHaveAttribute('data-cena', 'espera');
  expect(await violacoesDoAxe(page)).toEqual([]);
  await expect(page.locator('.medida')).not.toHaveAttribute('data-cena');
});

for (const { estado, marca } of [
  { estado: 'na espera', marca: 'espera' },
  { estado: 'num estado que o axe não conhece', marca: 'anda-sem-parar' },
])
  test(`R-14: o axe falha se uma cena fica presa ${estado}, e diz qual`, async ({ page }) => {
    await page.goto('/');
    await page.evaluate((cena) => {
      const presa = document.createElement('p');
      presa.className = 'cena-presa';
      presa.dataset.cena = cena;
      document.body.append(presa);
    }, marca);
    await expect(violacoesDoAxe(page)).rejects.toThrow('cena-presa');
  });

test('R-14: com cenas presas e uma que troca de marca sem parar, o axe falha com o nome de cada uma, e não pelo tempo', async ({
  page,
}) => {
  await page.goto('/');
  await page.evaluate(() => {
    const por = (nome: string) => {
      const cena = document.createElement('p');
      cena.className = nome;
      cena.dataset.cena = 'espera';
      document.body.append(cena);
      return cena;
    };
    ['presa-a', 'presa-b', 'presa-c', 'presa-d', 'presa-e'].forEach(por);
    const inquieta = por('inquieta');
    let trocas = 0;
    setInterval(() => (inquieta.dataset.cena = `troca-${++trocas}`), 50);
  });
  await expect(violacoesDoAxe(page)).rejects.toThrow(
    /presa-a[^]*presa-b[^]*presa-c[^]*presa-d[^]*presa-e[^]*inquieta/,
  );
});

test('R-14: rolar para medir com o axe não faz girar o botão sob o ponteiro', async ({ page }) => {
  await page.goto('/');
  const botao = page.locator('.topo .botao');
  await botao.hover();
  await expect(botao).not.toHaveAttribute('data-separado');
  await botao.evaluate((alvo) => {
    alvo.addEventListener('pointerenter', () => (alvo.dataset.chegadas = 'sim'));
  });
  await violacoesDoAxe(page);
  await expect(botao).not.toHaveAttribute('data-chegadas');
});

test('R-14: medir com o axe não muda a posição, o foco nem fecha o menu', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 640 });
  await page.goto('/');
  await page.evaluate(() => scrollTo(0, 40));
  await botaoDoMenu(page).click();
  await botaoDoMenu(page).focus();
  const antes = await page.evaluate(() => scrollY);
  await violacoesDoAxe(page);
  await expect(page.locator('#cabecalho-lista')).toBeVisible();
  await expect(botaoDoMenu(page)).toBeFocused();
  expect(await page.evaluate(() => scrollY)).toBe(antes);
});

test('/en sem a barra leva à página em inglês', async ({ page }) => {
  const resposta = await page.goto('/en');
  expect(resposta?.status()).toBe(200);
  await expect(page).toHaveURL('/en/');
});

test('R-16: um endereço errado responde 404', async ({ request }) => {
  expect((await request.get('/nao-existe')).status()).toBe(404);
});
