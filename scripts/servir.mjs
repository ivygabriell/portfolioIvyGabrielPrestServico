// Serve o dist/ como a Cloudflare faria com o wrangler.json e o _headers: npm run servir. Imita só o
// que o site usa; qualquer outro recurso é erro, para o teste não passar por engano. O ETag e o
// Cache-Control dela não são imitados.
// https://developers.cloudflare.com/workers/static-assets/
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { extname, join, relative, resolve, sep } from 'node:path';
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

// Mudam a resposta: só estes valores são imitados.
const ASSETS = {
  directory: './dist',
  html_handling: 'force-trailing-slash',
  not_found_handling: '404-page',
};
// Não mudam a resposta: dizem o nome do site e se ele ganha um endereço público.
const SEM_RESPOSTA = ['name', 'compatibility_date', 'workers_dev', 'preview_urls'];
const MAXIMO_DA_LINHA = 2000;

/**
 * @param {string} oQue
 * @returns {never}
 */
function recusar(oQue) {
  throw new Error(`scripts/servir.mjs não imita ${oQue}.`);
}

/** @param {string} arquivo */
function conferirConfiguracao(arquivo) {
  const { assets = {}, ...resto } = JSON.parse(readFileSync(arquivo, 'utf8'));
  for (const campo of Object.keys(resto))
    if (!SEM_RESPOSTA.includes(campo)) recusar(`${campo}, do wrangler.json`);
  for (const campo of Object.keys({ ...ASSETS, ...assets })) {
    const imitado = Object.entries(ASSETS).find(([nome]) => nome === campo)?.[1];
    if (imitado === undefined || assets[campo] !== imitado)
      recusar(`assets.${campo}: ${assets[campo]}, do wrangler.json`);
  }
}

/**
 * O caminho de uma regra do _headers: texto fixo e, no máximo, um asterisco.
 * @param {string} linha
 */
function lerCaminho(linha) {
  if (!/^\/[\w\-./]*\*?[\w\-./]*$/.test(linha) || linha.includes('..'))
    recusar(`o caminho ${linha}, do _headers`);
  return new RegExp(`^${linha.replaceAll('.', '\\.').replace('*', '.*')}$`);
}

/**
 * As regras do _headers. A Cloudflare ignora em silêncio a linha que não entende, e o site iria ao
 * ar sem o cabeçalho: aqui ela é erro.
 * https://developers.cloudflare.com/workers/static-assets/headers/#attach-a-header
 * @param {string} texto
 */
function lerCabecalhos(texto) {
  /** @type {{ caminho: RegExp, cabecalhos: [nome: string, valor: string][] }[]} */
  const regras = [];
  const usados = new Set();
  for (const linha of texto.split('\n').map((inteira) => inteira.trim())) {
    if (linha === '' || linha.startsWith('#')) continue;
    if (linha.length > MAXIMO_DA_LINHA) recusar('uma linha com mais de 2.000 letras, no _headers');
    if (/^(\/|\S+:\/\/)/.test(linha)) {
      regras.push({ caminho: lerCaminho(linha), cabecalhos: [] });
      continue;
    }
    const [, nome = '', valor = ''] = /^([\w-]+):\s*(\S.*)$/.exec(linha) ?? [];
    const regra = regras.at(-1);
    if (!regra || nome === '' || valor.includes(':splat')) recusar(`a linha ${linha}, do _headers`);
    // Em duas regras, a Cloudflare juntaria os valores com vírgula, e a política mudaria.
    if (usados.has(nome.toLowerCase())) recusar(`${nome} mais de uma vez, no _headers`);
    usados.add(nome.toLowerCase());
    regra.cabecalhos.push([nome, valor]);
  }
  if (regras.some(({ cabecalhos }) => cabecalhos.length === 0))
    recusar('uma regra sem cabeçalho, no _headers');
  return regras;
}

/**
 * Os arquivos do dist/ pelo endereço. Como na Cloudflare, só existe o que estava na pasta na hora
 * do envio, e a letra maiúscula conta.
 * @param {string} dist
 */
function lerArquivos(dist) {
  const daPasta = readdirSync(dist, { recursive: true, withFileTypes: true })
    .filter((item) => item.isFile())
    .map((item) => join(item.parentPath, item.name));
  const arquivos = new Map(
    daPasta.map((arquivo) => [
      `/${relative(dist, arquivo).split(sep).join('/')}`,
      readFileSync(arquivo),
    ]),
  );
  for (const especial of ['/_redirects', '/.assetsignore', '/_worker.js'])
    if (arquivos.has(especial)) recusar(`${especial.slice(1)}, no dist/`);
  for (const nome of arquivos.keys()) {
    const endereco = nome.replace(/\/index\.html$/, '/');
    if (endereco !== nome && arquivos.has(`${endereco.slice(0, -1)}.html`))
      recusar(`duas páginas para ${endereco}, no dist/`);
  }
  arquivos.delete('/_headers');
  return arquivos;
}

/**
 * Decodifica cada parte do caminho e junta as barras repetidas, que levariam a outro site.
 * @param {string} caminho
 */
function decodificar(caminho) {
  const partes = caminho.split('/').map((parte) => {
    try {
      return decodeURIComponent(parte);
    } catch {
      return parte;
    }
  });
  return partes.join('/').replace(/\/+/g, '/');
}

/** @param {string} caminho */
const codificar = (caminho) => caminho.split('/').map(encodeURIComponent).join('/');

/** @typedef {ReturnType<typeof lerArquivos>} Arquivos */

/**
 * O nome da página de um endereço com a barra final, ou undefined.
 * @param {Arquivos} arquivos @param {string} endereco
 */
const acharPagina = (arquivos, endereco) =>
  [`${endereco}index.html`, `${endereco.slice(0, -1)}.html`].find((nome) => arquivos.has(nome));

/**
 * O 404.html da pasta mais próxima, subindo até a raiz, ou undefined.
 * https://developers.cloudflare.com/workers/static-assets/routing/static-site-generation/#custom-404-pages
 * @param {Arquivos} arquivos @param {string} caminho
 */
function acharNaoEncontrada(arquivos, caminho) {
  const pastas = caminho.split('/').slice(0, -1);
  return pastas
    .map((_, indice) => `${pastas.slice(0, indice + 1).join('/')}/404.html`)
    .findLast((nome) => arquivos.has(nome));
}

/**
 * O arquivo e o código da resposta, ou o endereço certo da página.
 * https://developers.cloudflare.com/workers/static-assets/routing/advanced/html-handling/#force-trailing-slashes
 * @param {Arquivos} arquivos
 * @param {string} caminho Já decodificado.
 * @returns {{ nome?: string, codigo?: number, destino: string }}
 */
function escolherResposta(arquivos, caminho) {
  if (arquivos.has(caminho) && !caminho.endsWith('.html'))
    return { nome: caminho, codigo: 200, destino: caminho };
  const comBarra = caminho.endsWith('/')
    ? caminho
    : `${caminho.replace(/(\/index)?(\.html)?$/, '')}/`;
  const pagina = acharPagina(arquivos, comBarra);
  if (pagina) return { nome: pagina, codigo: 200, destino: comBarra };
  return { nome: acharNaoEncontrada(arquivos, caminho), codigo: 404, destino: caminho };
}

/** @param {string} pasta A pasta com o wrangler.json e o dist/. */
export function criarServidor(pasta) {
  conferirConfiguracao(join(pasta, 'wrangler.json'));
  const dist = resolve(pasta, 'dist');
  if (!existsSync(dist)) throw new Error('falta o dist/: rode npm run build antes.');
  const regras = lerCabecalhos(readFileSync(join(dist, '_headers'), 'utf8'));
  const arquivos = lerArquivos(dist);

  return createServer((pedido, resposta) => {
    // O URL lê o endereço como o navegador: a barra invertida vira a comum.
    const { pathname, search } = new URL(`http://127.0.0.1/${pedido.url?.replace(/^\//, '')}`);
    for (const { caminho, cabecalhos } of regras)
      if (caminho.test(pathname))
        for (const [nome, valor] of cabecalhos) resposta.setHeader(nome, valor);

    const { nome, codigo = 404, destino } = escolherResposta(arquivos, decodificar(pathname));
    const bytes = nome === undefined ? undefined : arquivos.get(nome);
    if (nome === undefined || bytes === undefined) {
      resposta.writeHead(404).end();
      return;
    }
    // Também na 404: a Cloudflare primeiro acerta o endereço.
    if (codificar(destino) !== pathname) {
      resposta.writeHead(307, { location: codificar(destino) + search }).end();
      return;
    }
    const tipo = TIPOS[extname(nome)] ?? 'application/octet-stream';
    resposta.setHeader('content-type', tipo);
    // A Cloudflare comprime o texto para o navegador que aceita, e o Lighthouse mede o que chega.
    // https://developers.cloudflare.com/speed/optimization/content/compression/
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
