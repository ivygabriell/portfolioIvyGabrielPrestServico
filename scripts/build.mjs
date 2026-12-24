// Gera os scripts do navegador, o HTML de cada página e grava tudo em dist/.
// https://vite.dev/guide/ssr#pre-rendering-ssg
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { build } from 'vite';

const SAIDA = 'dist';
const SAIDA_DO_GERADOR = 'dist-ssr';

/** Gera os scripts do navegador e devolve o endereço de cada um, com o hash. */
async function gerarScripts() {
  const resultado = await build({ build: { outDir: SAIDA } });
  const arquivos = 'output' in resultado ? resultado.output : [];

  /** @param {string} entrada */
  const endereco = (entrada) => {
    const arquivo = arquivos.find((item) => item.type === 'chunk' && item.name === entrada);
    if (!arquivo) throw new Error(`o Vite não gerou o script ${entrada}.`);
    return `/${arquivo.fileName}`;
  };
  return { pt: endereco('navegador.pt'), en: endereco('navegador.en') };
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

  const { gerarPaginas } = await carregarGerador();
  const paginas = await gerarPaginas(await gerarScripts());
  for (const [arquivo, html] of paginas) {
    const destino = join(SAIDA, arquivo);
    mkdirSync(dirname(destino), { recursive: true });
    writeFileSync(destino, html);
  }
} catch (erro) {
  rmSync(SAIDA, { recursive: true, force: true });
  throw erro;
} finally {
  rmSync(SAIDA_DO_GERADOR, { recursive: true, force: true });
}
