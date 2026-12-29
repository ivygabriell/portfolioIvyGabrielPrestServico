// Metas de carregamento, com o lhci assert de verdade sobre relatórios montados aqui: o teste não
// abre navegador. Quem mede as páginas é o job do Lighthouse, no CI.
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { stripVTControlCharacters } from 'node:util';
import { afterEach, beforeEach, expect, it } from 'vitest';
import config from '../../lighthouserc.mjs';

let pasta: string;
beforeEach(() => {
  pasta = mkdtempSync(join(tmpdir(), 'lighthouse-'));
  mkdirSync(join(pasta, '.lighthouseci'));
});
afterEach(() => rmSync(pasta, { recursive: true, force: true }));

type Medicao = [lcp: number, cls: number, tbt: number, javascript: number];

/** Roda o lhci assert com um relatório por medição. */
function afirmar(...medicoes: Medicao[]) {
  for (const [i, [lcp, cls, tbt, script]] of medicoes.entries()) {
    const requestedUrl = 'http://127.0.0.1/';
    const audits = {
      'largest-contentful-paint': { numericValue: lcp },
      'cumulative-layout-shift': { numericValue: cls },
      'total-blocking-time': { numericValue: tbt },
      'resource-summary': {
        details: { items: [{ resourceType: 'script', transferSize: script }] },
      },
    };
    const relatorio = { requestedUrl, finalUrl: requestedUrl, audits };
    writeFileSync(join(pasta, `.lighthouseci/lhr-${i}.json`), JSON.stringify(relatorio));
  }
  const lhci = resolve('node_modules/@lhci/cli/src/cli.js');
  const { status, stdout, stderr } = spawnSync(
    process.execPath,
    [lhci, 'assert', `--config=${resolve('lighthouserc.mjs')}`],
    { cwd: pasta, encoding: 'utf8' },
  );
  return { codigo: status, saida: stripVTControlCharacters(stdout + stderr) };
}

it('aceita as quatro metas no limite e mostra o valor de cada uma', () => {
  const { codigo, saida } = afirmar([2500, 0.1, 200, 90_000]);
  expect(saida.match(/(?<=found: )\S+/g)).toEqual(['0.1', '2500', '90000', '200']);
  expect(codigo, saida).toBe(0);
});

it('acusa as quatro metas logo acima do limite', () => {
  const { codigo, saida } = afirmar([2501, 0.101, 201, 90_001]);
  expect(saida.match(/<=\S+/g)).toEqual(['<=0.1', '<=2500', '<=90000', '<=200']);
  expect(codigo).toBe(1);
});

it('usa a mediana: uma medição ruim em cinco não reprova, três reprovam', () => {
  const boa: Medicao = [2000, 0, 0, 1];
  const ruim: Medicao = [9000, 0, 0, 1];
  expect(afirmar(boa, boa, boa, boa, ruim).codigo).toBe(0);
  expect(afirmar(boa, boa, ruim, ruim, ruim).codigo).toBe(1);
});

it('mede as quatro páginas, cinco vezes cada, no perfil de celular, sem enviar o relatório', () => {
  const { collect, ...resto } = config.ci;
  expect(collect.url.map((url) => new URL(url).pathname)).toEqual([
    '/',
    '/en/',
    '/404.html',
    '/en/404.html',
  ]);
  expect(collect.numberOfRuns).toBe(5);
  // Igual, e não só parecido: um throttling mais leve aqui afrouxaria as metas. As duas últimas
  // chaves só tiram do relatório as três capturas da tela, que guardariam a foto da pessoa (R-01).
  expect(collect.settings).toEqual({
    formFactor: 'mobile',
    throttlingMethod: 'simulate',
    onlyCategories: ['performance'],
    skipAudits: ['final-screenshot', 'screenshot-thumbnails'],
    disableFullPageScreenshot: true,
  });
  expect(Object.keys(resto)).toEqual(['assert']);
});
