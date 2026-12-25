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

/** @param {string} arquivo */
function lerRegras(arquivo) {
  const config = JSON.parse(readFileSync(arquivo, 'utf8'));
  // O git só decide quando a Vercel publica: não muda a resposta.
  recusarOutrasChaves(config, ['$schema', 'git', 'headers', 'trailingSlash'], 'vercel.json');
  if (config.trailingSlash !== true)
    throw new Error('scripts/servir.mjs só imita a Vercel com trailingSlash: true.');

  /** @type {{ source: string, headers: { key: string, value: string }[] }[]} */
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
  return dentro && statSync(arquivo, { throwIfNoEntry: false })?.isFile() ? arquivo : undefined;
}

/** @param {string} pasta A pasta com o vercel.json e o dist/. */
export function criarServidor(pasta) {
  const regras = lerRegras(join(pasta, 'vercel.json'));
  const dist = resolve(pasta, 'dist');
  if (!existsSync(dist)) throw new Error('falta o dist/: rode npm run build antes.');

  return createServer((pedido, resposta) => {
    const [caminho = '/', ...busca] = (pedido.url ?? '/').split('?');
    for (const regra of regras)
      if (regra.padrao.test(caminho))
        for (const { key, value } of regra.headers) resposta.setHeader(key, value);

    // Sem barra no fim e sem extensão: 308 para o mesmo endereço com a barra.
    // https://vercel.com/docs/project-configuration/vercel-json#trailingslash
    if (!caminho.endsWith('/') && extname(caminho) === '') {
      resposta.writeHead(308, { location: [`${caminho}/`, ...busca].join('?') }).end();
      return;
    }
    const arquivo = acharArquivo(dist, caminho);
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
    resposta.writeHead(200).end(comprimir ? gzipSync(bytes) : bytes);
  });
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const porta = Number(process.env.PORTA ?? 4321);
  // Só nesta máquina: é um servidor de teste.
  criarServidor(process.cwd()).listen(porta, '127.0.0.1', () => {
    console.log(`http://127.0.0.1:${porta}`);
  });
}
