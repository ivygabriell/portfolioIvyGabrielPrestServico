// R-01: o que não entra no repositório público. Regras puras, sem disco nem Git.
// Nenhuma devolve o dado achado, só o tipo e a linha.
// Limites: não vê DDD ausente em número fixo, e-mail escrito por extenso ("arroba"), texto
// dentro de imagem, conteúdo comprimido de PDF nem "$" seguido de número inteiro.
import { isUtf8 } from 'node:buffer';
import { createHash } from 'node:crypto';

/** @typedef {{ tipo: string, linha: number }} Achado */

// Até três espaços, pontos ou hífens, também os tipográficos, e uma quebra de linha no meio.
const SEP = '[\\s.\\-\\u2010-\\u2015\\u2212]{0,3}';
const DDD = '(?:1[1-9]|2[12478]|3[1-578]|4[1-9]|5[1345]|6[1-9]|7[134579]|8[1-9]|9[1-9])';
// Antes e depois: nem letra nem dígito, para não acusar hash; nem casa decimal. A letra de um
// "\n" escrito em código não conta.
const ANTES = '(?<!(?<!\\\\)[A-Za-z0-9]|[0-9][.,])';
const DEPOIS = '(?![A-Za-z0-9])';
const CELULAR = `9${SEP}(?:\\d{4}${SEP}\\d{4}|\\d{2}${SEP}\\d{3}${SEP}\\d{3})`;
const ANO = '(?:19|20)\\d{2}';
const FIXO = `(?!${ANO}${SEP}${ANO})[2-5]\\d{3}${SEP}\\d{4}`;

const TELEFONES = [
  `${ANTES}(?:55${SEP})?\\(?\\s?0?${DDD}\\s?\\)?/?${SEP}(?:${CELULAR}|${FIXO})${DEPOIS}`,
  `${ANTES}9\\s?\\d{4}[\\s\\-\\u2010-\\u2015\\u2212]\\d{4}${DEPOIS}`,
  // Qualquer país, com o "+" na frente.
  '(?<![\\w+])\\+[1-9](?:[\\s.()\\-]{0,2}\\d){7,14}(?!\\d)',
  // Links de conversa e de ligação, com o número codificado ou não.
  '(?:wa\\.me/|[?&]phone=|\\b(?:tel|sms):)(?:%2B|%20|[\\s+(])*\\d(?:(?:%20|[\\s().\\-]){0,2}\\d){5}',
];

const PRECOS = [
  '(?:R|US)\\$\\s{0,3}\\d',
  '\\b(?:BRL|USD)\\s{0,3}\\d',
  '\\d\\s{0,3}(?:mil\\s{1,3})?(?:reais|d[óo]lares)\\b',
  '(?<![\\w$\\\\])\\$\\s?(?:\\d{1,3}(?:[.,]\\d{3})+|\\d{1,9}[.,]\\d{2})(?!\\d)',
];

const MIDIAS = [
  'data:(?:image|video|audio|font|application)/[\\w.+\\-]{1,40}(?:;[\\w=\\-]{1,40}){0,3};base64,',
  // O começo de JPEG, PNG, WebP, GIF e PDF em base64.
  '(?<![A-Za-z0-9+/])(?:/9j/|iVBORw0KGgo|UklGR|R0lGOD|JVBERi0)[A-Za-z0-9+/]{100}',
];

const REGRAS = [
  { tipo: 'telefone', expressao: new RegExp(TELEFONES.join('|'), 'g') },
  { tipo: 'preço', expressao: new RegExp(PRECOS.join('|'), 'gi') },
  { tipo: 'mídia embutida em texto', expressao: new RegExp(MIDIAS.join('|'), 'g') },
];

const EMAIL = /[\w.%+-]{1,64}@(?:[a-z0-9-]{1,63}\.){1,8}[a-z]{2,24}/gi;
const EMAILS_ACEITOS = [
  /@(?:[a-z0-9-]+\.)*(?:example\.(?:com|net|org)|test|example|invalid|localhost)$/i,
  /^[\w+[\]-]+@users\.noreply\.github\.com$/i,
  /^(?:git|noreply)@github\.com$/i,
  // A linha Co-Authored-By das sessões do Claude Code.
  /^noreply@anthropic\.com$/i,
  // logo@2x.png
  /@\dx\.(?:png|jpe?g|webp|avif|gif)$/i,
];

/** @param {string} email */
export function emailDeAutorAceito(email) {
  return /^(?:[^@\s]+@users\.noreply\.github\.com|noreply@github\.com)$/i.test(email);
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
 * @param {string} texto
 * @param {RegExp[]} termos os de lerTermos
 * @returns {Achado[]}
 */
export function acharNoTexto(texto, termos) {
  // NFKC iguala dígitos de largura inteira e espaços especiais. As quebras de linha ficam.
  const normal = texto
    .normalize('NFKC')
    .replace(/[\u00ad\u200b-\u200d\u2060\ufeff]/g, '')
    .replaceAll('%40', '@');
  /** @type {Achado[]} */
  const achados = [];
  /** @param {string} tipo @param {string} onde @param {number} indice */
  const acusar = (tipo, onde, indice) =>
    achados.push({ tipo, linha: onde.slice(0, indice).split('\n').length });

  for (const { tipo, expressao } of REGRAS)
    for (const { index } of normal.matchAll(expressao)) acusar(tipo, normal, index);
  for (const { 0: email, index } of normal.matchAll(EMAIL))
    if (!EMAILS_ACEITOS.some((aceito) => aceito.test(email))) acusar('e-mail', normal, index);
  const dobrado = semAcento(normal);
  for (const termo of termos)
    for (const { index } of dobrado.matchAll(termo))
      acusar('termo da lista privada', dobrado, index);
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
  return problemas;
}
