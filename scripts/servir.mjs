// Serve o dist/ como a Vercel faria com o vercel.json: npm run servir. Imita só o que o site
// usa; qualquer outro recurso do vercel.json é erro, para o teste não passar por engano.
// https://vercel.com/docs/project-configuration/vercel-json
import { existsSync, readFileSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { extname, join, resolve, sep } from 'node:path';
import { pathToFileURL } from 'node:url';
import { gzipSync } from 'node:zlib';

/** @type {Record<string, string>} */
const TIPOS = {
  '.css': 'text/css; charset=utf-8',
  '.html': 'text/html; charset=utf-8',
  '.ico': 'image/x-icon',
  '.js': 'text/javascript; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.txt': 'text/plain; charset=utf-8',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2',
};

/**
 * @param {object} objeto
 * @param {string[]} aceitas
 * @param {string} onde
 */
function recusarOutrasChaves(objeto, aceitas, onde) {
  const outras = Object.keys(objeto).filter((chave) => !aceitas.includes(chave));
  if (outras.length > 0)
    throw new Error(`scripts/servir.mjs não entende ${outras.join(', ')} em ${onde}.`);
}

/**
 * Só texto fixo e (.*). Os outros padrões da Vercel são recusados.
 * @param {string} source
 */
function padrao(source) {
  const partes = source.split('(.*)');
  if (!source.startsWith('/') || partes.some((parte) => /[^\w\-./]/.test(parte)))
    throw new Error(`scripts/servir.mjs não entende o source ${source}.`);
  return new RegExp(`^${partes.map((parte) => parte.replaceAll('.', '\\.')).join('.*')}$`);
}

/**
 * As regras de rewrites. O statusCode está no esquema oficial, mas não na página da documentação.
 * https://openapi.vercel.sh/vercel.json
 * @param {{ source: string, destination: string, statusCode?: number }[]} rewrites
 */
function lerRewrites(rewrites) {
  return rewrites.map((regra) => {
    const { source, destination, statusCode = 200 } = regra;
    recusarOutrasChaves(regra, ['source', 'destination', 'statusCode'], `rewrites (${source})`);
    if (!/^\/(?!\/)[\w\-./]*$/.test(destination))
      throw new Error(`scripts/servir.mjs não entende o destination ${destination}.`);
    return { padrao: padrao(source), destination, codigo: statusCode };
  });
}

/** @param {{ headers?: { source: string, headers: { key: string, value: string }[] }[] }} config */
function lerCabecalhos(config) {
  const regras = config.headers ?? [];
  const usados = new Set();
  return regras.map((regra) => {
    recusarOutrasChaves(regra, ['source', 'headers'], `headers (${regra.source})`);
    for (const { key } of regra.headers) {
      // A documentação não diz qual das duas regras valeria.
      const nome = key.toLowerCase();
      if (usados.has(nome)) throw new Error(`o vercel.json define ${nome} mais de uma vez.`);
      usados.add(nome);
    }
    return { padrao: padrao(regra.source), headers: regra.headers };
  });
}

/** @param {string} arquivo */
function lerRegras(arquivo) {
  const config = JSON.parse(readFileSync(arquivo, 'utf8'));
  // O git só decide quando a Vercel publica: não muda a resposta.
  const aceitas = ['$schema', 'git', 'headers', 'rewrites', 'trailingSlash'];
  recusarOutrasChaves(config, aceitas, 'vercel.json');
  if (config.trailingSlash !== true)
    throw new Error('scripts/servir.mjs só imita a Vercel com trailingSlash: true.');
  return { cabecalhos: lerCabecalhos(config), rewrites: lerRewrites(config.rewrites ?? []) };
}

/**
 * O caminho com uma barra só no início. Com duas, ou com a barra invertida, que o navegador lê como
 * barra, o redirecionamento levaria a outro site.
 * @param {string} caminho
 */
function comUmaBarraNoInicio(caminho) {
  return caminho.replace(/^[/\\]*/, '/');
}

/** @param {string} arquivo */
function ehArquivo(arquivo) {
  try {
    return statSync(arquivo, { throwIfNoEntry: false })?.isFile() ?? false;
  } catch (erro) {
    // Um nome que o sistema não aceita, de tão longo, não existe no dist/.
    if (erro instanceof Error && 'code' in erro && erro.code === 'ENAMETOOLONG') return false;
    throw erro;
  }
}

/**
 * O arquivo do dist/ que responde ao caminho, ou undefined.
 * @param {string} dist
 * @param {string} caminho
 */
function acharArquivo(dist, caminho) {
  let nome;
  try {
    nome = decodeURIComponent(caminho);
  } catch {
    return undefined;
  }
  const arquivo = join(dist, nome.endsWith('/') ? `${nome}index.html` : nome);
  const dentro = arquivo.startsWith(dist + sep) && !nome.includes('\0');
  return dentro && ehArquivo(arquivo) ? arquivo : undefined;
}

/**
 * O arquivo e o código da resposta. Primeiro o arquivo que existe, depois a regra de rewrites e,
 * por fim, o 404.html da raiz.
 * https://vercel.com/docs/routing/custom-404-pages#add-a-404.html-file-to-a-static-site
 * @param {string} dist
 * @param {string} caminho
 * @param {ReturnType<typeof lerRewrites>} rewrites
 */
function escolherResposta(dist, caminho, rewrites) {
  const pedido = acharArquivo(dist, caminho);
  if (pedido) return { arquivo: pedido, codigo: 200 };
  const regra = rewrites.find((rewrite) => rewrite.padrao.test(caminho));
  const daRegra = regra && acharArquivo(dist, regra.destination);
  if (daRegra) return { arquivo: daRegra, codigo: regra.codigo };
  return { arquivo: acharArquivo(dist, '/404.html'), codigo: 404 };
}

/** @param {string} pasta A pasta com o vercel.json e o dist/. */
export function criarServidor(pasta) {
  const { cabecalhos, rewrites } = lerRegras(join(pasta, 'vercel.json'));
  const dist = resolve(pasta, 'dist');
  if (!existsSync(dist)) throw new Error('falta o dist/: rode npm run build antes.');

  return createServer((pedido, resposta) => {
    const [pedida = '/', ...busca] = (pedido.url ?? '/').split('?');
    const caminho = comUmaBarraNoInicio(pedida);
    for (const regra of cabecalhos)
      if (regra.padrao.test(caminho))
        for (const { key, value } of regra.headers) resposta.setHeader(key, value);

    // Sem barra no fim e sem extensão: 308 para o mesmo endereço com a barra.
    // https://vercel.com/docs/project-configuration/vercel-json#trailingslash
    if (!caminho.endsWith('/') && extname(caminho) === '') {
      resposta.writeHead(308, { location: [`${caminho}/`, ...busca].join('?') }).end();
      return;
    }
    const { arquivo, codigo } = escolherResposta(dist, caminho, rewrites);
    if (!arquivo) {
      resposta.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' }).end('404');
      return;
    }
    const tipo = TIPOS[extname(arquivo)] ?? 'application/octet-stream';
    resposta.setHeader('content-type', tipo);
    const bytes = readFileSync(arquivo);
    // A Vercel comprime o texto para o navegador que aceita, e o Lighthouse mede o que chega.
    // https://vercel.com/docs/how-vercel-cdn-works/compression
    const comprimir = /^text|svg/.test(tipo) && /gzip/.test(`${pedido.headers['accept-encoding']}`);
    if (comprimir) resposta.setHeader('content-encoding', 'gzip');
    resposta.writeHead(codigo).end(comprimir ? gzipSync(bytes) : bytes);
  });
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const porta = Number(process.env.PORTA ?? 4321);
  // Só nesta máquina: é um servidor de teste.
  criarServidor(process.cwd()).listen(porta, '127.0.0.1', () => {
    console.log(`http://127.0.0.1:${porta}`);
  });
}
