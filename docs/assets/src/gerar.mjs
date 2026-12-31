// Gera as imagens de docs/assets: os desenhos desta pasta, em claro e escuro, e as capturas do site.
//
//   node docs/assets/src/gerar.mjs                 todas
//   node docs/assets/src/gerar.mjs banner topo     só estas
//
// O site das capturas é gerado aqui, numa pasta temporária, sempre com a silhueta e sem o número do
// WhatsApp (R-01). SITE=<pasta> aproveita um já gerado do mesmo jeito, com o wrangler.json e o dist/.
import { spawnSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { chromium } from '@playwright/test';
import { criarServidor } from '../../../scripts/servir.mjs';
import { olho } from '../../../src/movimento/contas.ts';
import { gravarDemonstracao } from './demonstracao.mjs';
import { gravarPng } from './imagem.mjs';

const AQUI = import.meta.dirname;
const DESTINO = join(AQUI, '..');
const RAIZ = join(AQUI, '../../..');

const DESENHOS = ['banner', 'pecas', 'capa'];
const COMPUTADOR = { width: 1280, height: 720 };
const CAPTURAS = {
  topo: {},
  servicos: { secao: '#servicos' },
  trabalhos: { secao: '#trabalhos' },
  escuro: { escuro: true, secao: '#medida' },
};
const DEMONSTRACAO = 'demonstracao';

const pedidos = process.argv.slice(2);
const todos = [...DESENHOS, ...Object.keys(CAPTURAS), DEMONSTRACAO];
const desconhecidos = pedidos.filter((nome) => !todos.includes(nome));
if (desconhecidos.length > 0)
  throw new Error(`não conheço ${desconhecidos.join(', ')}. Existem: ${todos.join(', ')}`);
const pedido = (nome) => pedidos.length === 0 || pedidos.includes(nome);

/** Os olhos saem da mesma conta do site: data-giro e data-inclina dizem para onde o bot olha. */
const olhosDe = ({ giro = 0, inclina = 0 }) =>
  [-1, 1].map((lado) => olho(lado, { giro: Number(giro), inclina: Number(inclina) })).join('');

async function desenhar(navegador, nome) {
  // A capa vai só para o PDF, que é claro.
  for (const tema of nome === 'capa' ? ['light'] : ['light', 'dark']) {
    const pagina = await navegador.newPage({ colorScheme: tema, deviceScaleFactor: 2 });
    await pagina.setViewportSize({ width: 1280, height: 800 });
    await pagina.goto(pathToFileURL(join(AQUI, `${nome}.html`)).href);
    for (const bot of await pagina.locator('svg.bot').all()) {
      const olhos = olhosDe(await bot.evaluate((svg) => ({ ...svg.dataset })));
      await bot.evaluate((svg, d) => {
        svg.setAttribute('viewBox', '0 0 200 200');
        svg.innerHTML = `<circle cx="100" cy="100" r="98"/><path d="${d}"/>`;
      }, olhos);
    }
    await pagina.evaluate(() => document.fonts.ready);
    const sobra = await pagina.evaluate(() =>
      [...document.querySelectorAll('h1, h2, p, code')]
        .filter((parte) => parte.scrollWidth > parte.clientWidth + 1 && parte.clientWidth > 0)
        .map((parte) => parte.textContent?.trim().slice(0, 40)),
    );
    if (sobra.length > 0) console.warn(`${nome}: texto que passa da caixa: ${sobra.join(' | ')}`);
    const arquivo = nome === 'capa' ? 'capa.png' : `${nome}-${tema}.png`;
    await gravarPng(join(DESTINO, arquivo), await pagina.locator('body').screenshot());
    await pagina.close();
    console.log(arquivo);
  }
}

/** Um site novo, sem foto nem número, numa pasta que some no fim. */
function gerarSite() {
  const pasta = mkdtempSync(join(tmpdir(), 'site-das-capturas-'));
  copyFileSync(join(RAIZ, 'wrangler.json'), join(pasta, 'wrangler.json'));
  const { status } = spawnSync('node', ['scripts/build.mjs', join(pasta, 'dist')], {
    cwd: RAIZ,
    stdio: ['ignore', 'ignore', 'inherit'],
    env: { ...process.env, AMBIENTE: 'previa', FOTOS: 'silhueta', WHATSAPP: '' },
  });
  if (status !== 0) throw new Error('o build do site das capturas falhou.');
  return pasta;
}

/** R-01: para antes da primeira captura se o site tiver uma foto ou o número. */
function conferirSite(pasta) {
  const dist = join(pasta, 'dist');
  if (readFileSync(join(dist, 'index.html'), 'utf8').includes('wa.me'))
    throw new Error('o site das capturas tem o número do WhatsApp.');
  for (const foto of ['foto-756', 'foto-topo-480', 'foto-topo-640', 'foto-topo-839']) {
    const [silhueta, servida] = [join(RAIZ, 'public'), dist].map((onde) =>
      readFileSync(join(onde, `${foto}.webp`)),
    );
    if (!silhueta.equals(servida)) throw new Error(`${foto}.webp não é a silhueta.`);
  }
}

/** Com movimento reduzido: cada seção aparece no estado final, igual a cada vez. */
async function capturar(navegador, endereco, nome) {
  const { escuro, secao } = CAPTURAS[nome];
  const pagina = await navegador.newPage({
    reducedMotion: 'reduce',
    deviceScaleFactor: 2,
    viewport: COMPUTADOR,
  });
  pagina.setDefaultTimeout(PRAZO);
  await pagina.goto(endereco);
  if (escuro) {
    // O site abre sempre no claro: quem troca é o botão, depois de o React assumir a página.
    await pagina.waitForFunction(() =>
      Object.keys(document.body).some((chave) => chave.startsWith('__react')),
    );
    await pagina.getByRole('button', { name: 'Tema escuro' }).click();
    await pagina.locator('html[data-tema="escuro"]').waitFor();
  }
  if (secao) await pagina.locator(secao).evaluate((parte) => parte.scrollIntoView());
  await pagina.mouse.move(5, COMPUTADOR.height - 5);
  await pagina.waitForLoadState('networkidle');
  // Só as fotos à vista: a de longe e a de uma tela escondida não são pedidas.
  await pagina.waitForFunction(() =>
    [...document.images].every((foto) => {
      const { top, bottom } = foto.getBoundingClientRect();
      const aVista =
        foto.checkVisibility({ visibilityProperty: true }) && bottom > 0 && top < innerHeight;
      return foto.complete || !aVista;
    }),
  );
  await pagina.evaluate(() => document.fonts.ready);
  await gravarPng(join(DESTINO, `tela-${nome}.png`), await pagina.screenshot());
  await pagina.close();
  console.log(`tela-${nome}.png`);
}

// Uma espera que não acaba vira erro em 15 segundos.
const PRAZO = 15_000;
const navegador = await chromium.launch({ timeout: PRAZO });
let pasta;
let servidor;
try {
  for (const nome of DESENHOS.filter(pedido)) await desenhar(navegador, nome);

  const capturas = Object.keys(CAPTURAS).filter(pedido);
  if (capturas.length > 0 || pedido(DEMONSTRACAO)) {
    pasta = process.env.SITE ?? gerarSite();
    if (!existsSync(join(pasta, 'dist'))) throw new Error('SITE não tem um dist/.');
    conferirSite(pasta);
    servidor = criarServidor(pasta).listen(0, '127.0.0.1');
    await new Promise((pronto) => servidor.once('listening', pronto));
    const endereco = `http://127.0.0.1:${servidor.address().port}/`;
    for (const nome of capturas) await capturar(navegador, endereco, nome);
    if (pedido(DEMONSTRACAO)) await gravarDemonstracao(navegador, endereco, DESTINO);
  }
} finally {
  await navegador.close();
  servidor?.close();
  if (pasta && !process.env.SITE) rmSync(pasta, { recursive: true, force: true });
}
