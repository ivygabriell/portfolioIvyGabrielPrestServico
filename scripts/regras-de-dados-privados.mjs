// R-01: o que não entra no repositório público. Regras puras, sem disco nem Git.
// Nenhuma devolve o dado achado, só o tipo e a linha.
// Limites: não vê DDD ausente em número fixo, e-mail escrito por extenso ("arroba"), texto
// dentro de imagem, conteúdo comprimido de PDF, "$" seguido de número inteiro nem imagem escrita em
// hexadecimal ou em lista de números.
import { isUtf8 } from 'node:buffer';
import { createHash } from 'node:crypto';

/** @typedef {{ tipo: string, linha: number }} Achado */

// Até três espaços, pontos ou hífens, também os tipográficos, e uma quebra de linha no meio.
const SEP = '[\\s.\\-\\u2010-\\u2015\\u2212]{0,3}';
/** Os DDDs que existem. O scripts/ambiente.mjs usa a mesma lista. */
export const DDD = '(?:1[1-9]|2[12478]|3[1-578]|4[1-9]|5[1345]|6[1-9]|7[134579]|8[1-9]|9[1-9])';
// Antes e depois: nem letra nem dígito, para não acusar hash; nem ponto decimal. A vírgula não
// conta, porque separa colunas de CSV, nem a letra de um "\n" escrito em código. Só noves é
// z-index, e 2147483647 é o maior inteiro de 32 bits: nenhum dos dois é telefone.
const ANTES = '(?<!(?<!\\\\)[A-Za-z0-9]|[0-9]\\.)(?!(?:9{9,}|2147483647)(?![0-9]))';
const DEPOIS = '(?![A-Za-z0-9])';
const CELULAR = `9${SEP}(?:\\d{4}${SEP}\\d{4}|\\d{2}${SEP}\\d{3}${SEP}\\d{3})`;
const ANO = '(?:19|20)\\d{2}';
const NAO_ANOS = `(?!${ANO}${SEP}${ANO})`;
const FIXO = `${NAO_ANOS}[2-5]\\d{3}${SEP}\\d{4}`;

const TELEFONES = [
  `${ANTES}(?:55${SEP})?(?:\\(\\s?)?(?:0?[xX]{2}\\s?\\(?)?0?${DDD}\\s?\\)?/?${SEP}(?:${CELULAR}|${FIXO})${DEPOIS}`,
  // Com o código do país, qualquer número de oito dígitos: o WhatsApp ainda mostra celular sem o nono.
  `${ANTES}55\\s?\\)?${SEP}(?:\\(\\s?)?${DDD}\\s?\\)?${SEP}${NAO_ANOS}[2-9]${SEP}\\d{3}${SEP}\\d{4}${DEPOIS}`,
  // O mesmo, sem o 55. Os parênteses do DDD separam um telefone de um número qualquer.
  `\\(\\s?0?${DDD}\\s?\\)${SEP}[6-9]${SEP}\\d{3}${SEP}\\d{4}${DEPOIS}`,
  // Sem DDD, também junto, como num campo "numero" ao lado do "ddd".
  `${ANTES}9\\s?\\d{4}[\\s.\\-\\u2010-\\u2015\\u2212]?\\d{4}${DEPOIS}`,
  // Qualquer país, com o "+" na frente.
  '(?<![\\w+])\\+[1-9](?:[\\s.()\\-]{0,2}\\d){7,14}(?!\\d)',
  // Links de conversa e de ligação.
  '(?:wa\\.me/|[?&]phone=|\\b(?:tel|sms):)[\\s+(]*\\d(?:[\\s().\\-]{0,2}\\d){5}',
];

// Entre a moeda e o número cabem espaços, uma marca de HTML e os sinais do Markdown.
const JUNTO = '(?:\\s|</?[a-z][^<>]{0,80}>|[*_~`]){0,6}';
const PRECOS = [
  // "header$1" e "$dir$1" são código: antes da moeda não vem letra, dígito, "_" nem "$".
  `(?<![\\w$])(?:R|US)\\$${JUNTO}\\d`,
  `(?:€|£|\\b(?:BRL|USD|EUR|GBP)\\b)${JUNTO}\\d`,
  `\\d${JUNTO}(?:€|£|(?:BRL|USD|EUR|GBP)\\b)`,
  `\\d${JUNTO}(?:mil\\s{1,3})?(?:reais|d[óo]lares|euros)\\b`,
  '(?<![\\w$\\\\])\\$\\s?(?:\\d{1,3}(?:[.,]\\d{3})+|\\d{1,9}[.,]\\d{2})(?!\\d)',
];

const MIDIAS = [
  'data:(?:image|video|audio|font|application)/[\\w.+\\-]{1,40}(?:;[\\w=\\-]{1,40}){0,3};base64,',
  // O começo de JPEG, PNG, WebP, GIF e PDF em base64, inteiro ou quebrado em linhas.
  '(?<![A-Za-z0-9+/])(?:/9j/|iVBORw0KGgo|UklGR|R0lGOD|JVBERi0)(?:[A-Za-z0-9+/]|(?:\\r?\\n|\\\\n)[ \\t]{0,40}){100}',
];

const REGRAS = [
  { tipo: 'telefone', expressao: new RegExp(TELEFONES.join('|'), 'g') },
  { tipo: 'preço', expressao: new RegExp(PRECOS.join('|'), 'gi') },
  { tipo: 'mídia embutida em texto', expressao: new RegExp(MIDIAS.join('|'), 'g') },
  { tipo: 'e-mail', expressao: /[\w.%+-]{1,64}@(?:[a-z0-9-]{1,63}\.){1,8}[a-z]{2,24}/gi },
];

const EMAILS_ACEITOS = [
  /@(?:[a-z0-9-]+\.)*(?:example\.(?:com|net|org)|test|example|invalid|localhost)$/i,
  /^[\w+[\]-]+@users\.noreply\.github\.com$/i,
  /^(?:git|noreply)@github\.com$/i,
  // A linha Co-Authored-By das sessões do Claude Code.
  /^noreply@anthropic\.com$/i,
  // logo@2x.png
  /@\dx\.(?:png|jpe?g|webp|avif|gif)$/i,
];

const TEXTOS_APROVADOS = ['processo/textos.md', 'processo/textos-desenho-novo.md'];

/** Onde os dados de uma tela valem. Este arquivo entra porque também os traz, nas listas abaixo. */
const arquivosDaTela = (/** @type {string} */ tela) => [
  `src/aparelhos/telas/${tela}.textos.ts`,
  ...TEXTOS_APROVADOS,
  'scripts/regras-de-dados-privados.mjs',
];

/**
 * Os valores fictícios de cada tela, como ela os escreve em português e em inglês.
 * @type {Record<string, string[]>}
 */
const VALORES_DE_EXEMPLO = {
  cafe: ['R$ 7', 'R$ 10', 'R$ 12'],
  cliente: ['R$ 210', 'R$ 890'],
  integra: [
    ...['R$ 180', 'R$ 2.235', 'R$ 2,235', 'R$ 8.940', 'R$ 8,940', 'R$ 340,00', 'R$ 340.00'],
    ...['R$ 615,00', 'R$ 615.00', 'R$ 920,00', 'R$ 920.00', 'R$ 1.280,00', 'R$ 1,280.00'],
  ],
  painel: ['R$ 145', 'R$ 2.980', 'R$ 2,980', 'R$ 12.480', 'R$ 12,480'],
  pizza: ['R$ 58', 'R$ 58,00', 'R$ 58.00', 'R$ 6,00', 'R$ 6.00', 'R$ 64,00', 'R$ 64.00'],
  rotina: ['R$ 200,00', 'R$ 200.00'],
  saas: ['R$ 1.862', 'R$ 1,862'],
  sistema: [
    ...['R$ 340,00', 'R$ 340.00', 'R$ 615,00', 'R$ 615.00', 'R$ 740,00', 'R$ 740.00'],
    ...['R$ 920,00', 'R$ 920.00', 'R$ 1.280,00', 'R$ 1,280.00', 'R$ 1.960,00', 'R$ 1,960.00'],
  ],
  site: ['R$ 75', 'R$ 210', 'R$ 890'],
};

/**
 * Os dados de exemplo das telas que a pessoa aprovou em 2026-12-29 (issue #82), e os arquivos em que
 * cada um vale. Fora deles, ou com qualquer coisa a mais, o mesmo texto é acusado. Um dado novo aqui
 * pede a aprovação dela.
 * @type {{ tipo: string, texto: string, arquivos: string[] }[]}
 */
export const EXEMPLOS_ACEITOS = [
  {
    tipo: 'e-mail',
    texto: 'ivy.techh@gmail.com',
    arquivos: arquivosDaTela('entrar'),
  },
  ...Object.entries(VALORES_DE_EXEMPLO).flatMap(([tela, valores]) =>
    valores.map((texto) => ({
      tipo: 'preço',
      texto,
      arquivos: arquivosDaTela(tela),
    })),
  ),
];

// Antes do exemplo, só espaço, aspas, crase ou o começo do texto.
const ANTES_DO_EXEMPLO = /^[\s'"`]?$/;
// Depois, só o que encerra o texto: aspas, crase, o "·" e o "|" das tabelas ou o fim. Um espaço
// sozinho não basta: "7 mil" não é o 7 aprovado. Nem letra nem número colados ao que encerra: "7'500"
// é um número maior.
const DEPOIS_DO_EXEMPLO = /^(?:$|(?:['"`]|\s?[·|])(?![\p{L}\p{N}]))/u;

/**
 * O exemplo inteiro, sozinho, começa onde a regra achou o dado. A comparação é com o texto, e não com
 * o trecho achado, porque o de um preço para no primeiro dígito.
 * @param {string} tipo @param {string} texto @param {number} inicio
 * @param {string | undefined} caminho
 */
const ehExemploAceito = (tipo, texto, inicio, caminho) =>
  EXEMPLOS_ACEITOS.some((exemplo) => {
    const fim = inicio + exemplo.texto.length;
    return (
      exemplo.tipo === tipo &&
      caminho !== undefined &&
      exemplo.arquivos.includes(caminho) &&
      texto.startsWith(exemplo.texto, inicio) &&
      ANTES_DO_EXEMPLO.test(texto.charAt(inicio - 1)) &&
      DEPOIS_DO_EXEMPLO.test(texto.slice(fim, fim + 3))
    );
  });

/** @param {string} email */
export function emailDeAutorAceito(email) {
  return /^(?:[^@\s]+@users\.noreply\.github\.com|noreply@github\.com)$/i.test(email);
}

/** @type {Record<string, string>} */
const NOMES_DE_HTML = {
  ...{ nbsp: ' ', ensp: ' ', emsp: ' ', thinsp: ' ', shy: '' },
  ...{ hyphen: '-', dash: '-', ndash: '-', mdash: '-', minus: '-' },
  ...{ commat: '@', plus: '+', dollar: '$', euro: '€', pound: '£' },
};

/** @param {string} trecho sem quebra de linha nova, para a contagem de linhas não mudar */
const semControle = (trecho) => trecho.replace(/\p{Cc}/gu, ' ');

/** @param {string} numero @param {number} base */
function caractere(numero, base) {
  const codigo = Number.parseInt(numero, base);
  return codigo <= 0x10ffff ? semControle(String.fromCodePoint(codigo)) : ' ';
}

/**
 * O texto como a pessoa o lê: um espaço escrito como código em JavaScript, em HTML ou num
 * endereço vira espaço, e assim com o hífen, o "@" e os outros.
 * @param {string} texto
 */
function decodificar(texto) {
  return texto
    .replace(/\\u\{([0-9a-f]{1,6})\}|\\u([0-9a-f]{4})|\\x([0-9a-f]{2})/gi, (_, a, b, c) =>
      caractere(a ?? b ?? c, 16),
    )
    .replace(/&#x([0-9a-f]{1,6});/gi, (_, numero) => caractere(numero, 16))
    .replace(/&#([0-9]{1,7});/g, (_, numero) => caractere(numero, 10))
    .replace(/&([a-z])(?:acute|grave|circ|tilde|uml|cedil);/gi, '$1')
    .replace(/&([a-z]{3,6});/g, (tudo, nome) => NOMES_DE_HTML[nome] ?? tudo)
    .replace(/(?:%[0-9a-f]{2})+/gi, (codigo) => {
      try {
        return semControle(decodeURIComponent(codigo));
      } catch {
        return codigo;
      }
    });
}

// As coordenadas de um SVG, que podem ter a forma de um telefone. O separador obrigatório entre os
// números do viewBox evita que a expressão tente todas as divisões de um número longo.
const DESENHO =
  /\b(?:viewBox=["']\s*-?[\d.]+(?:[\s,]+-?[\d.]+){3}\s*["']|d=["']\s*M[-MLHVCSQTAZ\d\s.,]*["'])/gi;

/**
 * Diz a linha de cada posição, pedidas em ordem crescente, sem recontar o texto a cada uma.
 * @param {string} texto
 */
function contadorDeLinhas(texto) {
  let linha = 1;
  let quebra = texto.indexOf('\n');
  return (/** @type {number} */ indice) => {
    while (quebra !== -1 && quebra < indice) {
      linha += 1;
      quebra = texto.indexOf('\n', quebra + 1);
    }
    return linha;
  };
}

/** @param {string} texto */
function semAcento(texto) {
  return texto.normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase();
}

/**
 * Um termo por linha. Entre as palavras de um termo cabem espaços, hífens ou nada.
 * @param {string} conteudo
 */
export function lerTermos(conteudo) {
  return conteudo
    .split('\n')
    .map((linha) =>
      semAcento(linha)
        .split(/[\s_-]+/)
        .filter(Boolean),
    )
    .filter((palavras) => palavras.length > 0)
    .map((palavras) => {
      const termo = palavras
        .map((palavra) => palavra.replace(/[\\^$.*+?()[\]{}|]/g, '\\$&'))
        .join('[\\s_-]*');
      return new RegExp(`(?<![\\p{L}\\p{N}])${termo}(?![\\p{L}\\p{N}])`, 'gu');
    });
}

/**
 * O que procura o número de verdade, de privado/whatsapp.txt, escrito de qualquer jeito: os oito
 * últimos dígitos, com até seis sinais ou marcas de HTML entre eles. Um por linha com número.
 * @param {string} conteudo
 */
export function lerNumeros(conteudo) {
  return conteudo
    .normalize('NFKC')
    .split('\n')
    .map((linha) => linha.replace(/\D/g, '').slice(-8))
    .filter((digitos) => digitos.length === 8)
    .map(
      (digitos) =>
        new RegExp([...digitos].join('(?:</?[A-Za-z][^<>]{0,80}>|[^\\p{L}\\p{N}]){0,6}'), 'gu'),
    );
}

/**
 * @param {string} texto
 * @param {RegExp[]} termos os de lerTermos
 * @param {RegExp[]} [numeros] os de lerNumeros
 * @param {string} [caminho] o do arquivo, se o texto for o conteúdo de um
 * @returns {Achado[]}
 */
export function acharNoTexto(texto, termos, numeros = [], caminho = undefined) {
  // NFKC iguala dígitos de largura inteira e espaços especiais, e \p{Cf} são as marcas invisíveis.
  // As quebras de linha ficam.
  const legivel = decodificar(texto)
    .normalize('NFKC')
    .replace(/\p{Cf}/gu, '');
  const normal = legivel
    // O {" "} do JSX é um espaço, e o recuo de uma linha vale por um só.
    .replace(/\{(["'`])[ \t]+\1\}/g, ' ')
    .replace(/[ \t]+/g, ' ')
    .replace(DESENHO, (trecho) => trecho.replace(/[^\n]/g, ' '));
  /** @type {Achado[]} */
  const achados = [];
  /** @param {string} tipo @param {string} onde @param {RegExp} expressao */
  const acusar = (tipo, onde, expressao) => {
    const linhaDe = contadorDeLinhas(onde);
    for (const { 0: trecho, index } of onde.matchAll(expressao))
      if (
        !(tipo === 'e-mail' && EMAILS_ACEITOS.some((aceito) => aceito.test(trecho))) &&
        !ehExemploAceito(tipo, onde, index, caminho)
      )
        achados.push({ tipo, linha: linhaDe(index) });
  };

  for (const { tipo, expressao } of REGRAS) acusar(tipo, normal, expressao);
  for (const numero of numeros) acusar('número do WhatsApp', legivel, numero);
  const dobrado = semAcento(normal);
  for (const termo of termos) acusar('termo da lista privada', dobrado, termo);
  return achados;
}

const EXTENSAO_DE_BINARIO =
  /\.(?:svgz?|png|jpe?g|jfif|webp|avif|hei[cf]|gif|tiff?|bmp|ico|jxl|pdf|mp4|m4v|mov|webm|mp3|m4a|wav|ogg|woff2?|[ot]tf|eot|zip|gz)$/i;

/**
 * Pelo conteúdo, e também pelo nome: um SVG é texto, mas é imagem.
 * @param {string} caminho
 * @param {Buffer} bytes
 */
export function ehBinario(caminho, bytes) {
  return (
    bytes.includes(0) ||
    !isUtf8(bytes) ||
    EXTENSAO_DE_BINARIO.test(caminho) ||
    /^(?:%PDF-|version https:\/\/git-lfs\.github\.com\/)/.test(bytes.toString('latin1', 0, 64))
  );
}

/**
 * O texto inteiro ou, num binário, só os trechos legíveis, um por linha.
 * @param {Buffer} bytes
 */
export function textoDe(bytes) {
  if (isUtf8(bytes) && !bytes.includes(0)) return bytes.toString('utf8');
  return (bytes.toString('latin1').match(/[\x20-\x7e]{10,}/g) ?? []).join('\n');
}

/**
 * EXIF, XMP, IPTC, texto de PNG e localização de vídeo. Recusa a presença, sem interpretar:
 * um metadado que ninguém vê ao abrir a imagem não tem motivo para estar aqui.
 * @param {Buffer} bytes
 */
function temMetadados(bytes) {
  const texto = bytes.toString('latin1');
  if (texto.startsWith('\x89PNG') && /eXIf|tEXt|zTXt|iTXt/.test(texto)) return true;
  if (texto.startsWith('RIFF') && /EXIF|XMP /.test(texto)) return true;
  return /^(?:II\*\0|MM\0\*)|Exif|ns\.adobe\.com|<x:xmpmeta|<\?xpacket|Photoshop 3\.0|\xa9xyz|ISO6709|\/Author/.test(
    texto,
  );
}

/**
 * As silhuetas são WebP sem perda (VP8L), e a foto que o build converte sai com perda (VP8 ou VP8X).
 * @param {string} caminho
 * @param {Buffer} bytes
 */
const fotoNoLugarDaSilhueta = (caminho, bytes) =>
  /^public\/foto[^/]*\.webp$/i.test(caminho) && bytes.toString('latin1', 12, 16) !== 'VP8L';

/**
 * @param {string} caminho
 * @param {Buffer} bytes
 * @param {string} lista no formato do shasum: soma, dois espaços e caminho
 */
export function conferirBinario(caminho, bytes, lista) {
  const soma = createHash('sha256').update(bytes).digest('hex');
  const linhas = lista.split(/\r?\n/);
  const problemas = [];
  if (!linhas.includes(`${soma}  ${caminho}`))
    problemas.push(
      linhas.some((linha) => linha.slice(66) === caminho)
        ? 'binário diferente do da lista'
        : 'binário fora da lista',
    );
  if (temMetadados(bytes)) problemas.push('metadados no binário');
  // Mesmo na lista: quem troca a silhueta pela foto troca a soma também.
  if (fotoNoLugarDaSilhueta(caminho, bytes)) problemas.push('foto no lugar da silhueta');
  return problemas;
}
