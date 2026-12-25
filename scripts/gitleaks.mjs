// O gitleaks fixado por versão e soma SHA-256: instala em .ferramentas/ e procura chaves.
// Direto (node scripts/gitleaks.mjs), só instala.
// Somas dos pacotes: https://github.com/gitleaks/gitleaks/releases/download/v8.30.1/gitleaks_8.30.1_checksums.txt
// Somas dos binários: calculadas sobre o executável extraído de cada pacote conferido.
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import {
  chmodSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  renameSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';

const VERSAO = '8.30.1';
/** @type {Record<string, { pacote: string, binario: string }>} */
const SOMAS = {
  darwin_arm64: {
    pacote: 'b40ab0ae55c505963e365f271a8d3846efbc170aa17f2607f13df610a9aeb6a5',
    binario: 'ba52fb1bfabbcde42f032afad3d6e0b19dff8ed105229a16e7caa338bbc0e84f',
  },
  darwin_x64: {
    pacote: 'dfe101a4db2255fc85120ac7f3d25e4342c3c20cf749f2c20a18081af1952709',
    binario: 'cee01fea7173f1b779dff188e1c26ecbcb4027d394acc573b23aaf0be260e291',
  },
  linux_arm64: {
    pacote: 'e4a487ee7ccd7d3a7f7ec08657610aa3606637dab924210b3aee62570fb4b080',
    binario: '00e91bbe655bd7c47753e8cfe61cb76ea1a5d7e7702fe161ee40102b46b3823b',
  },
  linux_x64: {
    pacote: '551f6fc83ea457d62a0d98237cbad105af8d557003051f41f3e7ca7b3f2470eb',
    binario: '88f91962aa2f93ac6ab281d553b9e125f5197bbbce38f9f2437f7299c32e5509',
  },
};
const BINARIO = join(import.meta.dirname, '..', '.ferramentas', `gitleaks-${VERSAO}`);
const ACHOU = 10;
// Linhas vazias na frente de cada texto. O gitleaks pula o arquivo que começa como um executável
// ou um PDF ("MZ", "%PDF"); com elas, nenhum começo engana.
const MARGEM = 600;

/** Um erro cuja mensagem é segura para o log público: nunca traz conteúdo conferido. */
export class Falha extends Error {}

/** @param {Uint8Array} bytes */
const somaDe = (bytes) => createHash('sha256').update(bytes).digest('hex');

/** Confere o binário e, se faltar ou for outro, baixa o fixado. */
export async function instalarGitleaks(binario = BINARIO) {
  const plataforma = `${process.platform}_${process.arch}`;
  const somas = SOMAS[plataforma];
  if (!somas) throw new Falha(`não há gitleaks conferido para ${plataforma}`);
  if (existsSync(binario) && somaDe(readFileSync(binario)) === somas.binario) return;

  const pacote = `gitleaks_${VERSAO}_${plataforma}.tar.gz`;
  const resposta = await fetch(
    `https://github.com/gitleaks/gitleaks/releases/download/v${VERSAO}/${pacote}`,
    { signal: AbortSignal.timeout(60_000) },
  ).catch(() => null);
  if (!resposta?.ok) throw new Falha('não deu para baixar o gitleaks; confira a rede');
  const bytes = Buffer.from(await resposta.arrayBuffer());
  if (somaDe(bytes) !== somas.pacote) throw new Falha('a soma do pacote do gitleaks não confere');

  mkdirSync(dirname(binario), { recursive: true });
  const temporaria = mkdtempSync(join(dirname(binario), 'instalar-'));
  try {
    writeFileSync(join(temporaria, 'pacote'), bytes);
    const tar = spawnSync('tar', ['-xzf', 'pacote', 'gitleaks'], { cwd: temporaria });
    if (tar.status !== 0) throw new Falha('não deu para abrir o pacote do gitleaks');
    const extraido = join(temporaria, 'gitleaks');
    if (somaDe(readFileSync(extraido)) !== somas.binario)
      throw new Falha('a soma do gitleaks extraído não confere');
    chmodSync(extraido, 0o755);
    // Trocar de uma vez: duas instalações ao mesmo tempo não se atrapalham.
    renameSync(extraido, binario);
  } finally {
    rmSync(temporaria, { recursive: true, force: true });
  }
}

/**
 * Procura chaves em cada texto. Cada um vira um arquivo de nome neutro, porque o gitleaks pula
 * arquivos pelo nome (package-lock.json, .svg). A extensão só fica onde uma regra dele a usa.
 * Uma chave falsa, montada aqui, vai junto: se ela não for achada, a ferramenta não rodou direito.
 * @param {{ texto: string, caminho?: string }[]} textos
 * @param {string} [binario]
 * @returns {{ indice: number, regra: string, linha: number }[]}
 */
export function acharChaves(textos, binario = BINARIO) {
  const pasta = mkdtempSync(join(tmpdir(), 'conferir-chaves-'));
  try {
    const alvo = join(pasta, 'alvo');
    const relatorio = join(pasta, 'relatorio.json');
    mkdirSync(alvo);
    const prova = ['ghp', 'q8Zr3Xv6Bn1Mk5Tj9Wd2Hc7Lf4Ps0GyRaUeY'].join('_');
    for (const [indice, { texto, caminho = '' }] of [...textos, { texto: prova }].entries()) {
      const extensao = /\.(?:ya?ml|php|tf|hcl)$/i.exec(caminho)?.[0] ?? '.txt';
      writeFileSync(join(alvo, `${indice}${extensao}`), '\n'.repeat(MARGEM) + texto);
    }
    const env = Object.fromEntries(
      Object.entries(process.env).filter(([nome]) => !nome.startsWith('GITLEAKS_')),
    );
    const { error, status } = spawnSync(
      binario,
      [
        ...['dir', '.', '--redact', '--ignore-gitleaks-allow', '--no-banner'],
        ...['--exit-code', String(ACHOU)],
        ...['--report-format', 'json', '--report-path', relatorio],
      ],
      { cwd: alvo, env, stdio: 'ignore', timeout: 120_000 },
    );
    if (error) throw new Falha('não deu para rodar o gitleaks');
    if (status !== 0 && status !== ACHOU)
      throw new Falha(`o gitleaks falhou (código ${status ?? 'nenhum'})`);

    /** @type {{ File: string, RuleID: string, StartLine: number }[]} */
    const lidos = existsSync(relatorio) ? JSON.parse(readFileSync(relatorio, 'utf8')) : [];
    const achados = lidos.map(({ File, RuleID, StartLine }) => ({
      indice: Number.parseInt(File, 10),
      regra: RuleID,
      linha: StartLine - MARGEM,
    }));
    if (!achados.some(({ indice }) => indice === textos.length))
      throw new Falha('o gitleaks não achou a chave de prova');
    return achados.filter(({ indice }) => indice !== textos.length);
  } finally {
    rmSync(pasta, { recursive: true, force: true });
  }
}

if (import.meta.main) {
  try {
    await instalarGitleaks();
  } catch (erro) {
    console.error(erro instanceof Falha ? erro.message : 'erro inesperado ao instalar o gitleaks');
    process.exitCode = 2;
  }
}
