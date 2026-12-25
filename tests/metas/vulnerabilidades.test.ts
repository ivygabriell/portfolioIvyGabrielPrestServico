// Meta "Vulnerabilidade com nota 7 ou mais: zero". Aqui, um osv-scanner de mentira, para não
// depender da rede; no CI, o de verdade, com um pacote de controle em cada execução.
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { chmodSync, existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { conferir, instalar } from '../../scripts/vulnerabilidades.mjs';
import { copiarProjeto, escrever } from '../trava/projeto';

let pasta: string;
beforeEach(() => {
  pasta = mkdtempSync(join(tmpdir(), 'osv-'));
});
afterEach(() => {
  vi.unstubAllGlobals();
  rmSync(pasta, { recursive: true, force: true });
});

interface Aviso {
  id: string;
  /** Sem ela, o aviso vem sem o campo severity, como nos MAL- de verdade. */
  nota?: string;
}

/** Um pacote como o osv-scanner o mostra. Cada grupo junta os avisos da mesma falha. */
const pacote = (name: string, version: string, ...grupos: Aviso[][]) => ({
  package: { name, version },
  groups: grupos.map((avisos) => ({
    ids: avisos.map(({ id }) => id),
    max_severity: avisos
      .map(({ nota = '' }) => nota)
      .toSorted()
      .at(-1),
  })),
  vulnerabilities: grupos.flat().map(({ id, nota }) => ({
    id,
    ...(nota && { severity: [{ type: 'CVSS_V3', score: 'CVSS' }] }),
  })),
});
const CONTROLE = pacote('minimist', '1.2.5', [{ id: 'GHSA-xvch-5gv4-984h', nota: '9.8' }]);
const LOCK = JSON.stringify({ packages: { '': {}, 'node_modules/a': { version: '1.0.0' } } });

/** Um osv-scanner que responde sempre o mesmo, com o caminho dos dois arquivos que recebeu. */
const falso = (projeto: object[], controle: object[], codigo: number) => `#!/bin/sh
for a; do case "$a" in
  package-lock.json:*controle-*) controle=\${a#package-lock.json:} ;;
  package-lock.json:*) projeto=\${a#package-lock.json:} ;;
esac; done
cat <<FIM
{ "results": [
  { "source": { "path": "$controle" }, "packages": ${JSON.stringify(controle)} },
  { "source": { "path": "$projeto" }, "packages": ${JSON.stringify(projeto)} }
] }
FIM
exit ${codigo}
`;

/** Confere um projeto com o pacote "a" 1.0.0, com a resposta que o osv-scanner daria. */
function comResposta(projeto: object[], { controle = [CONTROLE] as object[], codigo = 1 } = {}) {
  const [lock, binario] = [join(pasta, 'package-lock.json'), join(pasta, 'osv')];
  writeFileSync(lock, LOCK);
  writeFileSync(binario, falso(projeto, controle, codigo), { mode: 0o755 });
  return conferir(binario, lock);
}

it('acusa a nota 7', () => {
  const a = pacote('a', '1.0.0', [{ id: 'GHSA-1', nota: '7.0' }]);
  expect(comResposta([a])).toEqual(['a@1.0.0: GHSA-1, nota 7']);
});

it('aceita a nota 6,9', () => {
  const a = pacote('a', '1.0.0', [{ id: 'GHSA-1', nota: '6.9' }]);
  expect(comResposta([a])).toEqual([]);
});

it('acusa a vulnerabilidade sem nota', () => {
  const a = pacote('a', '1.0.0', [{ id: 'GHSA-1' }]);
  expect(comResposta([a])).toEqual(['a@1.0.0: GHSA-1, com aviso sem nota']);
});

it('acusa o aviso sem nota escondido num grupo de nota 6,5', () => {
  const a = pacote('a', '1.0.0', [{ id: 'GHSA-1', nota: '6.5' }, { id: 'GHSA-2' }]);
  expect(comResposta([a])).toEqual(['a@1.0.0: GHSA-1, GHSA-2, com aviso sem nota']);
});

it('acusa o pacote malicioso, com qualquer nota', () => {
  const a = pacote('a', '1.0.0', [
    { id: 'GHSA-1', nota: '6.5' },
    { id: 'MAL-1', nota: '1.0' },
  ]);
  expect(comResposta([a])).toEqual(['a@1.0.0: GHSA-1, MAL-1, pacote malicioso']);
});

it('acusa a vulnerabilidade que veio fora dos grupos, onde fica a nota', () => {
  const a = { ...pacote('a', '1.0.0'), vulnerabilities: [{ id: 'GHSA-1', severity: [{}] }] };
  expect(comResposta([a])).toEqual(['a@1.0.0: GHSA-1, com aviso sem nota']);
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

// O comando inteiro, numa cópia: o osv-scanner de mentira passa pela soma, trocada só na cópia.
it.each([
  { nota: '9.8', codigo: 1, diz: 'a@1.0.0: GHSA-1, nota 9.8' },
  { nota: '6.9', codigo: 0, diz: 'Nenhuma vulnerabilidade' },
])('o comando sai com $codigo na nota $nota', ({ nota, codigo, diz }) => {
  const projeto = copiarProjeto();
  const binario = falso([pacote('a', '1.0.0', [{ id: 'GHSA-1', nota }])], [CONTROLE], 1);
  const soma = createHash('sha256').update(binario).digest('hex');
  const script = readFileSync('scripts/vulnerabilidades.mjs', 'utf8');
  escrever(projeto, 'scripts/vulnerabilidades.mjs', script.replace(/'[\da-f]{64}'/g, `'${soma}'`));
  escrever(projeto, 'package-lock.json', LOCK);
  escrever(projeto, '.ferramentas/osv-scanner-2.8.1', binario);
  chmodSync(join(projeto, '.ferramentas/osv-scanner-2.8.1'), 0o755);
  const resultado = spawnSync('npm', ['run', 'check:vulnerabilidades'], {
    cwd: projeto,
    encoding: 'utf8',
  });
  rmSync(projeto, { recursive: true, force: true });
  expect(resultado.stdout + resultado.stderr).toContain(diz);
  expect(resultado.status).toBe(codigo);
});
