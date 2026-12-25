// As metas só bloqueiam o PR se o CI e o npm chamarem cada comando: aqui se prende essa ligação.
// O gatilho em toda branch está preso em tests/dados-privados/verificacao.test.ts.
import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';

const ci = readFileSync('.github/workflows/ci.yml', 'utf8');
const verify = /^ {2}verify:\n(?: {4}.*\n|\n)+/m.exec(ci)?.[0] ?? '';
const { scripts } = JSON.parse(readFileSync('package.json', 'utf8'));

it('o CI cobra a cobertura com todo o histórico e a base de cada envio', () => {
  const passo = /^ {6}- run: npm run check:cobertura(?: #.*)?\n(?: {8}.*\n)+/m.exec(verify)?.[0];
  expect(passo).toContain(
    "\n          BASE_DO_DIFF: ${{ github.ref == 'refs/heads/main' && github.event.before || 'origin/main' }}\n",
  );
  expect(verify).toContain('fetch-depth: 0');
});

it('o CI roda o check inteiro', () => {
  expect(verify).toMatch(/^ {6}- run: npm run check(?: #.*)?$/m);
});

it('nada no job pula um passo nem aceita a falha dele', () => {
  expect(verify).not.toMatch(/\bif:|continue-on-error/);
});

it('o check junta silenciados, tipos, lint e formato', () => {
  expect(scripts.check).toBe(
    'npm run check:silenciados && npm run check:tipos && npm run check:lint && npm run check:formato',
  );
  expect(scripts['check:silenciados']).toBe('node scripts/silenciados.mjs');
});

it('a check:rapida só deixa de fora os dois testes declarados no CONSTRAINTS.md', () => {
  const fora = ['tests/dados-privados/gancho.test.ts', 'tests/metas/tipos-lint-formato.test.ts'];
  expect(scripts['check:rapida']).toBe(
    `vitest run --coverage --exclude ${fora.join(' --exclude ')} && node scripts/cobertura.mjs`,
  );
  const metas = readFileSync('CONSTRAINTS.md', 'utf8');
  expect(fora.filter((teste) => !metas.includes(teste))).toEqual([]);
});
