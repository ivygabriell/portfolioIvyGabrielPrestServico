// Meta "Vulnerabilidade com nota 7 ou mais: zero". Aqui, um osv-scanner de mentira, para não
// depender da rede; no CI, o de verdade, com um pacote de controle em cada execução.
import { existsSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { conferir, instalar } from '../../scripts/vulnerabilidades.mjs';

let pasta: string;
beforeEach(() => {
  pasta = mkdtempSync(join(tmpdir(), 'osv-'));
});
afterEach(() => {
  vi.unstubAllGlobals();
  rmSync(pasta, { recursive: true, force: true });
});

const pacote = (name: string, version: string, ...groups: object[]) => ({
  package: { name, version },
  groups,
});
const CONTROLE = pacote('minimist', '1.2.5', {
  ids: ['GHSA-xvch-5gv4-984h'],
  max_severity: '9.8',
});

/** Confere um projeto com o pacote "a" 1.0.0, com a resposta que o osv-scanner daria. */
function comResposta(projeto: object[], { controle = [CONTROLE] as object[], codigo = 1 } = {}) {
  const lock = join(pasta, 'package-lock.json');
  writeFileSync(
    lock,
    JSON.stringify({ packages: { '': {}, 'node_modules/a': { version: '1.0.0' } } }),
  );
  const binario = join(pasta, 'osv');
  writeFileSync(
    binario,
    `#!${process.execPath}
    const [controle, projeto] = process.argv.filter((a) => a.startsWith('package-lock.json:')).map((a) => a.slice(18));
    const results = [
      { source: { path: controle }, packages: ${JSON.stringify(controle)} },
      { source: { path: projeto }, packages: ${JSON.stringify(projeto)} },
    ];
    console.log(JSON.stringify({ results }));
    process.exitCode = ${codigo};`,
    { mode: 0o755 },
  );
  return conferir(binario, lock);
}

it('acusa a nota 7', () => {
  const a = pacote('a', '1.0.0', { ids: ['GHSA-1'], max_severity: '7.0' });
  expect(comResposta([a])).toEqual(['a@1.0.0: GHSA-1, nota 7']);
});

it('aceita a nota 6,9', () => {
  const a = pacote('a', '1.0.0', { ids: ['GHSA-1'], max_severity: '6.9' });
  expect(comResposta([a])).toEqual([]);
});

it('acusa a vulnerabilidade sem nota', () => {
  const a = pacote('a', '1.0.0', { ids: ['GHSA-1'], max_severity: '' });
  expect(comResposta([a])).toEqual(['a@1.0.0: GHSA-1, sem nota']);
});

it('acusa a vulnerabilidade que veio fora dos grupos, sem nota', () => {
  const a = { ...pacote('a', '1.0.0'), vulnerabilities: [{ id: 'GHSA-1' }] };
  expect(comResposta([a])).toEqual(['a@1.0.0: GHSA-1, sem nota']);
});

it('falha quando o controle não é acusado', () => {
  const controle = [pacote('minimist', '1.2.5')];
  expect(() => comResposta([pacote('a', '1.0.0')], { controle })).toThrow('controle');
});

it('falha quando um pacote do projeto não foi lido', () => {
  expect(() => comResposta([])).toThrow('a@1.0.0');
});

it('falha quando o osv-scanner sai com erro, como sem rede', () => {
  expect(() => comResposta([pacote('a', '1.0.0')], { codigo: 127 })).toThrow('código 127');
});

it('falha quando a resposta vem vazia', () => {
  writeFileSync(join(pasta, 'package-lock.json'), '{}');
  expect(() => conferir('/usr/bin/true', join(pasta, 'package-lock.json'))).toThrow();
});

it('não instala um binário com outra soma', async () => {
  vi.stubGlobal('fetch', () => Promise.resolve(new Response('outro programa')));
  await expect(instalar(join(pasta, 'novo'))).rejects.toThrow('soma');
  expect(existsSync(join(pasta, 'novo'))).toBe(false);
});

it('troca o binário instalado que tem outra soma, em vez de usá-lo', async () => {
  writeFileSync(join(pasta, 'osv'), 'adulterado');
  vi.stubGlobal('fetch', () => Promise.resolve(new Response(null, { status: 503 })));
  await expect(instalar(join(pasta, 'osv'))).rejects.toThrow('503');
});
