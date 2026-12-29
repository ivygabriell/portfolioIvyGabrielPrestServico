// Violações de propósito: provam, em cada motor, que a guarda de apoio/tela.ts acusa.
import { copyFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, recusarFotoReal, recusarNumeroReal, test } from './apoio/tela';

test('acusa um script em linha, que a CSP bloqueia', async ({ page, guarda }) => {
  await page.goto('/');
  await page.evaluate(() => {
    const script = document.createElement('script');
    script.textContent = 'document.title = "invadido"';
    document.body.append(script);
  });
  await expect(page).not.toHaveTitle('invadido');
  expect(await guarda.recolher()).toContainEqual(expect.stringContaining('CSP: script-src'));
});

test('acusa um erro no console', async ({ page, guarda }) => {
  await page.goto('/');
  await page.evaluate(() => console.error('de propósito'));
  expect(await guarda.recolher()).toEqual(['console: de propósito']);
});

test('acusa um erro que a página não tratou', async ({ page, guarda }) => {
  await page.goto('/');
  await page.evaluate(() => {
    setTimeout(() => {
      throw new Error('de propósito');
    }, 0);
  });
  expect(await guarda.recolher()).toContainEqual(expect.stringMatching(/^erro da página/));
});

test('acusa um cookie', async ({ page, guarda }) => {
  await page.goto('/');
  await page.evaluate(() => {
    document.cookie = 'proposito=1';
  });
  expect(await guarda.recolher()).toEqual(['cookie: proposito']);
  await page.context().clearCookies();
});

test('acusa o localStorage', async ({ page, guarda, baseURL }) => {
  await page.goto('/');
  await page.evaluate(() => localStorage.setItem('proposito', '1'));
  expect(await guarda.recolher()).toEqual([`localStorage ou IndexedDB: ${baseURL}`]);
  await page.evaluate(() => localStorage.clear());
});

test('acusa o sessionStorage', async ({ page, guarda }) => {
  await page.goto('/');
  await page.evaluate(() => sessionStorage.setItem('proposito', '1'));
  expect(await guarda.recolher()).toEqual(['sessionStorage: proposito']);
  await page.evaluate(() => sessionStorage.clear());
});

test('acusa o IndexedDB', async ({ page, guarda, baseURL }) => {
  await page.goto('/');
  await page.evaluate(
    () =>
      new Promise<void>((pronto, falhar) => {
        const pedido = indexedDB.open('proposito');
        pedido.onerror = () => falhar(pedido.error);
        pedido.onsuccess = () => {
          pedido.result.close();
          pronto();
        };
      }),
  );
  expect(await guarda.recolher()).toEqual([`localStorage ou IndexedDB: ${baseURL}`]);
  await page.evaluate(
    () =>
      new Promise<void>((pronto, falhar) => {
        const pedido = indexedDB.deleteDatabase('proposito');
        pedido.onerror = () => falhar(pedido.error);
        pedido.onsuccess = () => pronto();
      }),
  );
});

test('acusa o Cache Storage', async ({ page, guarda }) => {
  await page.goto('/');
  await page.evaluate(async () => {
    await caches.open('proposito');
  });
  expect(await guarda.recolher()).toEqual(['Cache Storage: proposito']);
  await page.evaluate(() => caches.delete('proposito'));
});

// Uma tela montada depois da abertura, ou depois de um erro de hidratação, sai assim.
test('R-07: acusa um aparelho vazio', async ({ page, guarda }) => {
  await page.goto('/');
  await page.evaluate(() => {
    const vazio = document.createElement('span');
    vazio.className = 'aparelho';
    document.body.append(vazio);
  });
  expect(await guarda.recolher()).toEqual(['aparelho sem tela: 1 em /']);
  await page.locator('body > .aparelho').evaluate((vazio) => vazio.remove());
});

// O Playwright responde no lugar do outro domínio: o teste não sai para a rede.
test('acusa uma requisição a outro domínio', async ({ page, guarda }) => {
  await page.route('http://outro-dominio.test/', (rota) => rota.fulfill({ body: 'fora' }));
  await page.goto('http://outro-dominio.test/');
  expect(await guarda.recolher()).toContain('outro domínio: http://outro-dominio.test/');
});

test('R-16: não acusa o endereço errado aberto de propósito', async ({ page, guarda }) => {
  await guarda.abrir404(page, '/nao-existe/');
  expect(await guarda.recolher()).toEqual([]);
});

test('R-16: não acusa o endereço errado aberto com uma seção', async ({ page, guarda }) => {
  await guarda.abrir404(page, '/nao-existe/#duvidas');
  expect(await guarda.recolher()).toEqual([]);
});

test('R-16: na 404 aberta de propósito, acusa um arquivo quebrado', async ({ page, guarda }) => {
  await guarda.abrir404(page, '/nao-existe/');
  await page.evaluate(() => {
    const imagem = new Image();
    imagem.src = '/quebrada.png';
    return imagem.decode().catch(() => {});
  });
  expect(await guarda.recolher()).toContainEqual(
    expect.stringMatching(/^quebrado: 404 em .*\/quebrada\.png$/),
  );
});

test('R-16: na 404 aberta de propósito, acusa o script que pede o endereço errado de novo', async ({
  page,
  guarda,
}) => {
  await guarda.abrir404(page, '/nao-existe/');
  await page.evaluate(() => fetch(location.href).then((resposta) => resposta.text()));
  expect(await guarda.recolher()).toContainEqual(
    expect.stringMatching(/^quebrado: 404 em .*\/nao-existe\/$/),
  );
});

test('R-16: acusa a página que caiu num endereço errado sem querer', async ({ page, guarda }) => {
  await page.goto('/link-quebrado/');
  expect(await guarda.recolher()).toContainEqual(
    expect.stringMatching(/^quebrado: 404 em .*\/link-quebrado\/$/),
  );
});

// Só passa se a guarda falhar sozinha: o teste não a pede nem chama o recolher().
test('falha o teste que não a chama', async ({ page }) => {
  test.fail();
  await page.goto('/');
  await page.evaluate(() => console.error('de propósito'));
});

// R-01: um dist/ com o número de verdade para o teste antes de a página abrir e ir parar num relato.
test.describe('com um número do WhatsApp no site gerado', () => {
  test.use({ htmlPronto: '<a href="https://wa.me/1?text=oi">Vamos começar</a>' });
  // Só passa se a guarda falhar sozinha. O par logo abaixo prova que o motivo é o número.
  test.fail('falha qualquer teste', async () => {});
});

test.describe('sem número do WhatsApp no site gerado', () => {
  test.use({ htmlPronto: '<button type="button">Vamos começar</button>' });
  test('deixa o teste rodar', async () => {});
});

test('diz como gerar o site sem o número, e não o repete', () => {
  expect(() => recusarNumeroReal('<a href="https://wa.me/123?text=oi">')).toThrow(
    /^o dist\/ tem um número do WhatsApp: gere de novo com FOTOS=silhueta WHATSAPP= npm run build$/,
  );
});

const SERVIDAS = [
  'foto-topo-480.webp',
  'foto-topo-640.webp',
  'foto-topo-839.webp',
  'foto-756.webp',
];
/** Um site de mentira numa pasta do teste, com as silhuetas e, se pedida, uma imagem trocada. */
function montarSite(pasta: string, trocada?: string) {
  mkdirSync(pasta, { recursive: true });
  writeFileSync(join(pasta, 'index.html'), '<p>Um site de mentira.</p>');
  for (const arquivo of SERVIDAS) copyFileSync(`public/${arquivo}`, join(pasta, arquivo));
  if (trocada) writeFileSync(join(pasta, trocada), 'uma foto de mentira');
  return pasta;
}

// R-01: a foto de verdade iria para a captura e para o trace, que o CI guarda. O teste para antes de a
// página abrir.
test.describe('com uma foto no lugar da silhueta', () => {
  test.use({
    pastaDoSite: async ({ browserName }, usar) =>
      usar(montarSite(test.info().outputPath(browserName), 'foto-756.webp')),
  });
  // Só passa se a guarda falhar sozinha. O par logo abaixo prova que o motivo é a foto.
  test.fail('falha qualquer teste', async () => {});
});

test.describe('com as silhuetas, na mesma pasta de mentira', () => {
  test.use({
    pastaDoSite: async ({ browserName }, usar) =>
      usar(montarSite(test.info().outputPath(browserName))),
  });
  test('deixa o teste rodar', async () => {});
});

test('confere o dist/, se ninguém pede outra pasta', ({ pastaDoSite }) => {
  expect(pastaDoSite).toBe('dist');
});

for (const trocada of SERVIDAS)
  test(`recusa a ${trocada} que não é a silhueta e diz como gerar o site sem ela`, () => {
    const pasta = montarSite(test.info().outputPath('site'), trocada);
    expect(() => recusarFotoReal(pasta)).toThrow(
      /^o dist\/ tem uma foto de verdade: gere de novo com FOTOS=silhueta WHATSAPP= npm run build$/,
    );
  });

// A leitura da primeira página nunca termina: só a troca de documento a interrompe.
test('lê de novo quando a página navega no meio da leitura', async ({ page }) => {
  await page.route('/en/', async (rota) => {
    await new Promise((pronto) => setTimeout(pronto, 500));
    await rota.continue();
  });
  await page.goto('/');
  await page.evaluate(() => {
    caches.keys = () => new Promise(() => {});
    location.href = '/en/';
  });
});

test.describe('com o relógio da página parado', () => {
  test.beforeEach(async ({ page }) => {
    await page.clock.install();
    await page.goto('/');
    await page.clock.pauseAt(Date.now() + 60_000);
  });

  test('não trava', async ({ page }) => {
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  });

  test('acusa um erro no console', async ({ page, guarda }) => {
    await page.evaluate(() => console.error('de propósito'));
    expect(await guarda.recolher()).toEqual(['console: de propósito']);
  });
});

test.describe('sem JavaScript', () => {
  test.use({ javaScriptEnabled: false });

  test('não trava', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  });

  test('acusa uma imagem de outro domínio', async ({ page, guarda }) => {
    await page.route('/', async (rota) => {
      const resposta = await rota.fetch();
      const imagem = '<img src="http://outro-dominio.test/foto.png" alt="" /></body>';
      const body = (await resposta.text()).replace('</body>', imagem);
      await rota.fulfill({ response: resposta, body });
    });
    await page.goto('/');
    expect(await guarda.recolher()).toContainEqual(expect.stringContaining('outro-dominio.test'));
  });
});
