// Gera os scripts do navegador, o estilo e o HTML de cada página e grava tudo em dist/, ou na
// pasta nova passada por parâmetro: node scripts/build.mjs <pasta>. AMBIENTE, SITE_URL e WHATSAPP
// decidem a versão.
// https://vite.dev/guide/ssr#pre-rendering-ssg
import { existsSync, mkdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve, sep } from 'node:path';
import { pathToFileURL } from 'node:url';
import { gzipSync } from 'node:zlib';
import { build } from 'vite';
import { decidirVersao } from './ambiente.mjs';

const [, , PASTA] = process.argv;
const SAIDA = resolve(PASTA ?? 'dist');
const SAIDA_DO_GERADOR = 'dist-ssr';
const FOTO = 'privado/foto.webp';
const NUMERO_DO_WHATSAPP = 'privado/whatsapp.txt';
// Meta do CONSTRAINTS.md: 90 KB comprimidos com gzip.
const MAXIMO_DE_JAVASCRIPT = 90_000;

if ((SAIDA + sep).startsWith(resolve(SAIDA_DO_GERADOR) + sep))
  throw new Error(
    `a pasta de saída ${PASTA} é a do gerador, que o build apaga no fim: escolha outra.`,
  );
// O build apaga a pasta de saída. Só o dist/ é dele: outra, só se ainda não existir.
if (PASTA !== undefined && existsSync(SAIDA))
  throw new Error(`a pasta de saída ${PASTA} já existe: escolha uma nova.`);

/**
 * Só um arquivo com conteúdo conta. Se a foto é mesmo uma imagem, a trava não confere.
 * @param {string} caminho
 */
function temConteudo(caminho) {
  const arquivo = statSync(caminho, { throwIfNoEntry: false });
  return arquivo !== undefined && arquivo.isFile() && arquivo.size > 0;
}

/**
 * O número como a pessoa o escreveu. A variável vale mais que o arquivo, mesmo vazia: assim um
 * teste gera o site sem o número de verdade. R-01: só o HTML pronto o recebe, nunca um log.
 */
function lerWhatsapp() {
  if (process.env.WHATSAPP !== undefined) return process.env.WHATSAPP;
  return temConteudo(NUMERO_DO_WHATSAPP) ? readFileSync(NUMERO_DO_WHATSAPP, 'utf8') : undefined;
}

/** Gera os scripts e o estilo e devolve os arquivos e o endereço de cada um, com o hash. */
async function gerarArquivos() {
  const resultado = await build({ build: { outDir: SAIDA } });
  const arquivos = 'output' in resultado ? resultado.output : [];

  /** @param {string} entrada */
  const endereco = (entrada) => {
    const arquivo = arquivos.find((item) => item.type === 'chunk' && item.name === entrada);
    if (!arquivo) throw new Error(`o Vite não gerou o script ${entrada}.`);
    return `/${arquivo.fileName}`;
  };
  const importados = arquivos.flatMap((item) =>
    item.type === 'chunk' && item.isEntry ? item.imports : [],
  );
  const comuns = [...new Set(importados)].map((nome) => `/${nome}`);
  const css = arquivos.find(({ fileName }) => fileName.endsWith('.css'));
  if (!css) throw new Error('o Vite não gerou o estilo.');
  const estilo = `/${css.fileName}`;
  return { arquivos, comuns, estilo, pt: endereco('navegador.pt'), en: endereco('navegador.en') };
}

/**
 * Falha se a página carregar JavaScript demais na abertura: os scripts e os modulepreload do HTML
 * e tudo o que eles importam.
 * @param {string} pagina
 * @param {string} html
 * @param {Awaited<ReturnType<typeof gerarArquivos>>['arquivos']} arquivos
 */
function conferirJavaScript(pagina, html, arquivos) {
  const nomes = new Set(
    [...html.matchAll(/(?:src|href)="\/([^"]+\.js)"/g)].map(([, nome]) => nome),
  );
  if (nomes.size === 0) throw new Error(`${pagina} não carrega nenhum script.`);
  // O Set percorre também o que entra durante a volta.
  for (const nome of nomes) {
    const arquivo = arquivos.find(({ fileName }) => fileName === nome);
    if (arquivo?.type === 'chunk') for (const importado of arquivo.imports) nomes.add(importado);
  }
  const bytes = [...nomes]
    .map((nome) => gzipSync(readFileSync(join(SAIDA, nome ?? ''))).length)
    .reduce((soma, tamanho) => soma + tamanho, 0);
  if (bytes > MAXIMO_DE_JAVASCRIPT)
    throw new Error(
      `${pagina} carrega ${bytes} bytes de JavaScript; o máximo é ${MAXIMO_DE_JAVASCRIPT}.`,
    );
  console.log(`JavaScript de ${pagina}: ${bytes} de ${MAXIMO_DE_JAVASCRIPT} bytes`);
}

/** @returns {Promise<typeof import('../src/gerar')>} */
async function carregarGerador() {
  await build({ build: { ssr: 'src/gerar.tsx', outDir: SAIDA_DO_GERADOR, copyPublicDir: false } });
  return import(pathToFileURL(resolve(SAIDA_DO_GERADOR, 'gerar.js')).href);
}

try {
  // Um build que falha não pode deixar o dist/ do anterior parecendo o novo.
  rmSync(SAIDA, { recursive: true, force: true });
  // O React publicado é sempre o de produção, mesmo que quem chama use outro NODE_ENV.
  process.env.NODE_ENV = 'production';

  const versao = decidirVersao({
    ambiente: process.env.AMBIENTE,
    siteUrl: process.env.SITE_URL,
    whatsapp: lerWhatsapp(),
    temFoto: temConteudo(FOTO),
  });
  const { gerarPaginas } = await carregarGerador();
  const { arquivos, ...enderecos } = await gerarArquivos();
  const paginas = await gerarPaginas(enderecos, versao);
  for (const [arquivo, html] of paginas) {
    const destino = join(SAIDA, arquivo);
    mkdirSync(dirname(destino), { recursive: true });
    writeFileSync(destino, html);
    conferirJavaScript(arquivo, html, arquivos);
  }
} catch (erro) {
  rmSync(SAIDA, { recursive: true, force: true });
  throw erro;
} finally {
  rmSync(SAIDA_DO_GERADOR, { recursive: true, force: true });
}
