// Meta do CONSTRAINTS.md: nenhuma dependência com vulnerabilidade de nota 7 ou mais, sem nota ou
// maliciosa.
//   npm run check:vulnerabilidades
// Usa o osv-scanner fixado por versão e soma, que manda à api.osv.dev só nome e versão de pacote.
// Qualquer dúvida falha: ferramenta fora do ar, pacote não lido ou controle que não acusa.
// Somas: https://github.com/google/osv-scanner/releases/download/v2.8.1/osv-scanner_SHA256SUMS
// Saída e códigos: https://google.github.io/osv-scanner/output/
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import {
  copyFileSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  realpathSync,
  renameSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';

const VERSAO = '2.8.1';
/** @type {Record<string, [arquivo: string, soma: string]>} */
const BINARIOS = {
  'darwin-arm64': [
    'osv-scanner_darwin_arm64',
    '93c32a5854767fe0d99a5065ee082d9d9f62a20499b3dae2d0d7d21e62d84fe5',
  ],
  'darwin-x64': [
    'osv-scanner_darwin_amd64',
    'a4c9f489224ef5e0696fb7bb4d85bacdf24b668107af0c072f91298d68662c45',
  ],
  'linux-arm64': [
    'osv-scanner_linux_arm64',
    '883a9bd165b837e92a745ec87d7a307d663420009f553d1a78415a399a7d63fc',
  ],
  'linux-x64': [
    'osv-scanner_linux_amd64',
    '57f5f728d1d2e5fe74c38e9e900d3ce707316b206360cfc3a798eb997d183b1f',
  ],
};
const BINARIO = join(import.meta.dirname, '..', '.ferramentas', `osv-scanner-${VERSAO}`);
const NOTA_QUE_BARRA = 7;
// https://osv.dev/vulnerability/GHSA-xvch-5gv4-984h, nota 9,8. Só o nome e a versão: nada é instalado.
const CONTROLE = { nome: 'minimist', versao: '1.2.5', id: 'GHSA-xvch-5gv4-984h' };

/**
 * @typedef {{ ids: string[], max_severity?: string }} Grupo
 * @typedef {{ id: string, severity?: object[] }} Aviso
 * @typedef {{ package: { name: string, version: string }, groups?: Grupo[], vulnerabilities?: Aviso[] }} Pacote
 */

/** @param {Uint8Array} bytes */
const somaDe = (bytes) => createHash('sha256').update(bytes).digest('hex');

/** Confere o binário e, se faltar ou for outro, baixa o fixado. */
export async function instalar(destino = BINARIO) {
  const [arquivo, soma] = BINARIOS[`${process.platform}-${process.arch}`] ?? [];
  if (!arquivo) throw new Error('não há osv-scanner conferido para este computador.');
  if (existsSync(destino) && somaDe(readFileSync(destino)) === soma) return;
  const resposta = await fetch(
    `https://github.com/google/osv-scanner/releases/download/v${VERSAO}/${arquivo}`,
    { signal: AbortSignal.timeout(60_000) },
  );
  if (!resposta.ok) throw new Error(`não deu para baixar o osv-scanner (${resposta.status}).`);
  const bytes = Buffer.from(await resposta.arrayBuffer());
  if (somaDe(bytes) !== soma) throw new Error('a soma do osv-scanner baixado não confere.');
  mkdirSync(dirname(destino), { recursive: true });
  const temporaria = mkdtempSync(join(dirname(destino), 'instalar-'));
  try {
    writeFileSync(join(temporaria, 'osv-scanner'), bytes, { mode: 0o755 });
    // Trocar de uma vez: duas instalações ao mesmo tempo não se atrapalham.
    renameSync(join(temporaria, 'osv-scanner'), destino);
  } finally {
    rmSync(temporaria, { recursive: true, force: true });
  }
}

/**
 * Por que o grupo barra, ou nada se ele passa. A nota do grupo é a maior dele e esconderia o aviso
 * sem nota: por isso cada aviso precisa da sua.
 * @param {Grupo} grupo
 * @param {Aviso[]} avisos
 */
function motivoDe({ ids, max_severity = '' }, avisos) {
  const nota = Number.parseFloat(max_severity);
  const comNota = avisos.filter(({ severity = [] }) => severity.length > 0).map(({ id }) => id);
  if (ids.some((id) => id.startsWith('MAL-'))) return 'pacote malicioso';
  if (nota >= NOTA_QUE_BARRA) return `nota ${nota}`;
  if (Number.isNaN(nota) || !ids.every((id) => comNota.includes(id))) return 'com aviso sem nota';
  return undefined;
}

/** As vulnerabilidades que barram, também as que vieram fora dos grupos. @param {Pacote[]} pacotes */
function gravesDe(pacotes) {
  return pacotes.flatMap(({ package: { name, version }, groups = [], vulnerabilities = [] }) => {
    const semGrupo = vulnerabilities.filter(
      ({ id }) => !groups.some(({ ids }) => ids.includes(id)),
    );
    return [...groups, ...semGrupo.map(({ id }) => ({ ids: [id] }))].flatMap((grupo) => {
      const motivo = motivoDe(grupo, vulnerabilities);
      return motivo ? [`${name}@${version}: ${grupo.ids.join(', ')}, ${motivo}`] : [];
    });
  });
}

/** Uma linha por vulnerabilidade que barra. @param {string} binario @param {string} lock */
export function conferir(binario, lock) {
  // Cópias numa pasta temporária: um osv-scanner.toml no projeto não esconde nada.
  const pasta = realpathSync(mkdtempSync(join(tmpdir(), 'vulnerabilidades-')));
  try {
    const controle = join(pasta, 'controle-package-lock.json');
    const projeto = join(pasta, 'projeto-package-lock.json');
    const packages = { '': {}, [`node_modules/${CONTROLE.nome}`]: { version: CONTROLE.versao } };
    writeFileSync(controle, JSON.stringify({ lockfileVersion: 3, packages }));
    copyFileSync(lock, projeto);
    const { error, status, stdout, stderr } = spawnSync(
      binario,
      [
        ...['scan', 'source', '--all-packages', '--all-vulns', '--format', 'json'],
        ...['-L', `package-lock.json:${controle}`, '-L', `package-lock.json:${projeto}`],
      ],
      { encoding: 'utf8', maxBuffer: Infinity, timeout: 120_000 },
    );
    // 0: nada. 1: achou. O resto é falha da ferramenta.
    if (error || (status !== 0 && status !== 1))
      throw new Error(`o osv-scanner falhou (código ${status}): ${error?.message ?? stderr}`);

    /** @type {{ results: { source: { path: string }, packages: Pacote[] }[] }} */
    const { results } = JSON.parse(stdout);
    const pacotesDe = (/** @type {string} */ arquivo) =>
      results.filter(({ source }) => source.path === arquivo).flatMap((r) => r.packages);

    if (!gravesDe(pacotesDe(controle)).some((linha) => linha.includes(CONTROLE.id)))
      throw new Error(`o osv-scanner não acusou o pacote de controle, ${CONTROLE.nome}.`);

    const lidos = pacotesDe(projeto);
    const nomes = new Set(lidos.map(({ package: { name, version } }) => `${name}@${version}`));
    /** @type {[string, { name?: string, version?: string }][]} */
    const doLock = Object.entries(JSON.parse(readFileSync(lock, 'utf8')).packages);
    const faltam = doLock
      .filter(([caminho]) => caminho !== '')
      .map(
        ([caminho, { name, version }]) =>
          `${name ?? caminho.split('node_modules/').at(-1)}@${version}`,
      )
      .filter((nome) => !nomes.has(nome));
    if (faltam.length > 0) throw new Error(`o osv-scanner não leu ${faltam.join(', ')}.`);
    return gravesDe(lidos);
  } finally {
    rmSync(pasta, { recursive: true, force: true });
  }
}

if (import.meta.main) {
  await instalar();
  const graves = conferir(BINARIO, 'package-lock.json');
  if (graves.length > 0) {
    console.error(
      `Vulnerabilidade com nota ${NOTA_QUE_BARRA} ou mais, sem nota ou maliciosa:\n  ${graves.join('\n  ')}`,
    );
    process.exitCode = 1;
  } else console.log('Nenhuma vulnerabilidade com nota 7 ou mais; o controle foi acusado.');
}
