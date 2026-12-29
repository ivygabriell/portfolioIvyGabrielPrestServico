// As metas só bloqueiam o PR se o CI e o npm chamarem cada comando: aqui se prende essa ligação.
// O gatilho em toda branch e o job privado estão presos em tests/dados-privados/verificacao.test.ts.
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, it } from 'vitest';

const ci = readFileSync('.github/workflows/ci.yml', 'utf8');
const { scripts } = JSON.parse(readFileSync('package.json', 'utf8'));
const { packages } = JSON.parse(readFileSync('package-lock.json', 'utf8'));

const jobDe = (nome: string) =>
  new RegExp(`^ {2}${nome}:\\n(?: {4}.*\\n|\\n)+`, 'm').exec(ci)?.[0] ?? '';
/** Os comandos do job, na ordem, sem o comentário do fim da linha. */
const comandosDe = (nome: string) =>
  [...jobDe(nome).matchAll(/^ {6}- run: (.*?)(?: #.*)?$/gm)].map(([, comando]) => comando);

it.each([
  [
    'verify',
    [
      'npm ci',
      'node scripts/gitleaks.mjs',
      'npm run check:cobertura',
      'npm run check',
      'npm run build',
    ],
  ],
  ['vulnerabilidades', ['npm run check:vulnerabilidades']],
  ['lighthouse', ['npm ci', 'npm run build', 'npm run lhci']],
  [
    'partes-chromium',
    [
      'npm ci',
      'npm run build',
      'echo "FONTCONFIG_FILE=$PWD/.github/fontes-do-ci.conf" >> "$GITHUB_ENV"',
      '|', // confere as fontes: o teste dele está abaixo
      'npm run test:tela -- --shard=${{ matrix.parte }}/${{ strategy.job-total }} --reporter=list,blob',
    ],
  ],
  [
    'tela',
    [
      'test "$RESULTADO_DAS_PARTES" = success',
      'npm ci',
      'npx --no-install playwright test --list --reporter=json > todos.json',
      'npx --no-install playwright merge-reports --reporter=json partes > rodaram.json',
      'node tests/metas/soma-das-partes.ts todos.json rodaram.json',
    ],
  ],
])('o job %s roda os comandos das metas dele', (nome, comandos) => {
  expect(comandosDe(nome)).toEqual(comandos);
});

it('a cobertura tem todo o histórico e a base de cada envio', () => {
  const passo = /^ {6}- run: npm run check:cobertura.*\n(?: {8}.*\n)+/m.exec(jobDe('verify'))?.[0];
  expect(passo).toContain(
    "\n          BASE_DO_DIFF: ${{ github.ref == 'refs/heads/main' && github.event.before || 'origin/main' }}\n",
  );
  expect(jobDe('verify')).toContain('fetch-depth: 0');
});

it('o Chromium roda em três partes, e a falha de uma não cancela as outras', () => {
  const chromium = jobDe('partes-chromium');
  expect(chromium).toContain(
    '\n    strategy:\n      fail-fast: false # a falha numa parte não esconde o resultado das outras\n' +
      '      matrix:\n        parte: [1, 2, 3]\n',
  );
  expect(chromium).toContain('\n    steps: &passos-da-parte\n');
});

it('o Firefox e o WebKit rodam os mesmos passos do Chromium, em cinco partes', () => {
  const jobDoMotor = (motor: string, estrategia: string[]) =>
    [
      `  partes-${motor}:`,
      `    name: Parte \${{ matrix.parte }} de \${{ strategy.job-total }} (${motor})`,
      '    runs-on: ubuntu-latest',
      '    timeout-minutes: 30',
      '    container: *navegadores',
      ...estrategia,
      '    env:',
      `      TELA_MOTOR: ${motor}`,
      '    steps: *passos-da-parte',
    ].join('\n');
  expect(jobDe('partes-firefox').trimEnd()).toBe(
    jobDoMotor('firefox', [
      '    strategy: &firefox-e-webkit',
      '      fail-fast: false',
      '      matrix:',
      '        parte: [1, 2, 3, 4, 5]',
    ]),
  );
  expect(jobDe('partes-webkit').trimEnd()).toBe(
    jobDoMotor('webkit', ['    strategy: *firefox-e-webkit']),
  );
});

// Um número escrito à mão no nome ou no --shard ficaria para trás quando a lista mudasse.
it('o total de partes no nome vem da lista de partes', () => {
  expect(jobDe('partes-chromium')).toContain(
    '\n    name: Parte ${{ matrix.parte }} de ${{ strategy.job-total }} (chromium)\n',
  );
  expect(ci).not.toMatch(/Parte .* de \d|--shard=\S+ \}\}\/\d/);
});

// Com outra versão, o Playwright não acha os navegadores da imagem.
it('a imagem dos navegadores é a da versão do Playwright instalado', () => {
  const { version } = packages['node_modules/@playwright/test'];
  expect(jobDe('partes-chromium')).toContain(
    `\n    container: &navegadores\n      image: mcr.microsoft.com/playwright:v${version}-resolute\n`,
  );
});

// Sem o ipc, o Chromium cai de vez em quando; com outro usuário, o Firefox não abre.
it('o contêiner usa o usuário do executor e a memória compartilhada da máquina', () => {
  expect(jobDe('partes-chromium')).toContain('\n      options: --user 1001 --ipc=host\n');
});

it('a configuração de fontes vale só nas partes dos testes de tela', () => {
  expect(ci.split('FONTCONFIG_FILE')).toHaveLength(2);
  expect(jobDe('partes-chromium')).toContain('FONTCONFIG_FILE');
});

/** Roda o passo que confere as fontes, com um fc-match de mentira que responde pelo nome pedido. */
const conferirFontes = (respostas: Record<string, string>) => {
  const passo = /^ {6}- run: \|\n((?: {10}.*\n)+)/m.exec(jobDe('partes-chromium'))?.[1] ?? 'exit 9';
  const casos = Object.entries(respostas).map(([nome, fonte]) => `'${nome}') printf '${fonte}';;`);
  const pasta = mkdtempSync(join(tmpdir(), 'fontes-'));
  writeFileSync(join(pasta, 'fc-match'), `#!/bin/sh\ncase "$3" in\n${casos.join('\n')}\nesac\n`, {
    mode: 0o755,
  });
  const { status, stdout } = spawnSync('sh', ['-e', '-c', passo], {
    encoding: 'utf8',
    env: { ...process.env, PATH: `${pasta}:${process.env.PATH}` },
  });
  rmSync(pasta, { recursive: true });
  return { status, stdout };
};

// Sem a barra, o fc-match lê o hífen como o começo do tamanho e procura a família "sans".
const CERTAS = {
  'sans\\-serif': 'Liberation Sans',
  serif: 'Liberation Serif',
  monospace: 'Liberation Mono',
};

it('a conferência das fontes passa quando as três genéricas caem na Liberation', () => {
  expect(conferirFontes(CERTAS).status).toBe(0);
});

it('a conferência das fontes falha e diz qual genérica caiu em qual fonte', () => {
  const { status, stdout } = conferirFontes({ ...CERTAS, serif: 'WenQuanYi Zen Hei' });
  expect(status).toBe(1);
  expect(stdout).toContain(
    '::error::serif caiu em "WenQuanYi Zen Hei", e não em "Liberation Serif"',
  );
});

it('os testes de cada parte têm limite próprio, dentro do limite do job', () => {
  expect(jobDe('partes-chromium')).toMatch(/- run: npm run test:tela.*\n {8}timeout-minutes: 12\n/);
  expect(jobDe('partes-chromium')).toContain('\n    timeout-minutes: 30 #');
});

// Um job pulado conta como verde na proteção da main: o resumo roda sempre e lê o resultado.
it('o check de cada navegador roda sempre e exige as partes dele', () => {
  const resumo = jobDe('tela');
  expect(resumo).toContain('\n    name: Testes de tela (${{ matrix.motor }})\n');
  expect(resumo).toContain('\n    needs: [partes-chromium, partes-firefox, partes-webkit]\n');
  expect(resumo).toContain('\n    if: always()\n');
  expect(resumo).toContain('\n        motor: [chromium, firefox, webkit]\n');
  expect(resumo).toContain(
    "RESULTADO_DAS_PARTES: ${{ needs[format('partes-{0}', matrix.motor)].result }}\n",
  );
});

it.each([
  ['verify', 'Testes, tipos e build'],
  ['privado', 'Dados privados'],
  ['vulnerabilidades', 'Vulnerabilidades'],
  ['lighthouse', 'Lighthouse'],
])('o job %s tem o nome de check que a proteção da main exige', (job, nome) => {
  expect(jobDe(job)).toMatch(new RegExp(`^ {2}${job}:\\n {4}name: ${nome}\\n`));
});

it('os artefatos têm nome próprio por parte e somem em 3 dias', () => {
  const envios = jobDe('partes-chromium').split('- uses: actions/upload-artifact@v7\n').slice(1);
  expect(envios).toHaveLength(2);
  const [relatorio, falha] = envios;
  expect(relatorio).toContain('name: parte-${{ env.TELA_MOTOR }}-${{ matrix.parte }}\n');
  expect(relatorio).toContain('retention-days: 3\n');
  expect(falha).toContain(
    'name: tela-${{ env.TELA_MOTOR }}-${{ matrix.parte }}-${{ github.run_attempt }}\n',
  );
  expect(falha).toContain('retention-days: 3\n');
});

it('nenhum outro job espera, pula um passo ou aceita a falha dele', () => {
  // As exceções: o resumo das partes e o relatório de uma falha que já aconteceu.
  const semExcecoes = ci
    .replace(/(- uses: actions\/upload-artifact@v7\n) {8}if: failure\(\)\n/, '$1')
    .replace(
      / {4}needs: \[partes-chromium, partes-firefox, partes-webkit\]\n {4}if: always\(\)\n/,
      '',
    );
  expect(semExcecoes).not.toMatch(/\b(?:if|needs|defaults|continue-on-error)["']?\s*:/);
});

it('cada comando do npm faz o que a meta pede', () => {
  expect(scripts).toMatchObject({
    build:
      'node -e "fs.rmSync(\'dist\', { recursive: true, force: true })" && npm run check:tipos && node scripts/build.mjs',
    check:
      'npm run check:silenciados && npm run check:tipos && npm run check:lint && npm run check:formato',
    'check:silenciados': 'node scripts/silenciados.mjs',
    'check:tipos': 'tsc --noEmit',
    'check:lint': 'eslint --max-warnings 0 .',
    'check:formato': 'prettier --check .',
    'check:cobertura': 'vitest run --coverage && node scripts/cobertura.mjs',
    'check:vulnerabilidades': 'node scripts/vulnerabilidades.mjs',
    lhci: 'lhci collect && lhci assert',
    'test:tela': 'playwright test',
  });
});

it('a check:rapida só deixa de fora os dois testes declarados no CONSTRAINTS.md', () => {
  const fora = ['tests/dados-privados/gancho.test.ts', 'tests/metas/tipos-lint-formato.test.ts'];
  expect(scripts['check:rapida']).toBe(
    `vitest run --coverage --exclude ${fora.join(' --exclude ')} && node scripts/cobertura.mjs`,
  );
  const metas = readFileSync('CONSTRAINTS.md', 'utf8');
  expect(fora.filter((teste) => !metas.includes(teste))).toEqual([]);
});

it('o CONSTRAINTS.md não deixa meta sem cobrança', () => {
  expect(readFileSync('CONSTRAINTS.md', 'utf8')).not.toMatch(/PR 2|\| –/);
});
