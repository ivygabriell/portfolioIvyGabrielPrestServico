// R-01, R-02: as duas fotos da pessoa, que só existem em privado/, no computador dela.
import { readFileSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { FOTO_DE_FRENTE, FOTO_DO_TOPO, arquivoDaFoto } from '../src/fotos/medidas.mjs';

/** @typedef {import('../src/fotos/medidas.mjs').Medidas} Medidas */

/** @param {Medidas} medidas */
const original = ({ nome }) => `privado/${nome}.webp`;

/** De 0 a 255. Abaixo disto, um ponto não se vê, mas a cor dele iria inteira no arquivo. */
const ALFA_MINIMO = 16;

/**
 * Só um arquivo com conteúdo conta.
 * @param {string} caminho
 */
export function temConteudo(caminho) {
  const arquivo = statSync(caminho, { throwIfNoEntry: false });
  return arquivo !== undefined && arquivo.isFile() && arquivo.size > 0;
}

/**
 * As fotos que existem e o caminho das que faltam. FOTOS=silhueta vale como se faltassem as duas:
 * é como os testes geram o site no computador da pessoa. Outro valor é erro: um nome digitado
 * errado não pode pôr a foto onde se pediu a silhueta.
 * @param {string} [pedido] FOTOS.
 */
export function procurarFotos(pedido) {
  if (pedido !== undefined && pedido !== 'silhueta')
    throw new Error('FOTOS desconhecido. Use "silhueta", ou nada para usar as fotos de privado/.');
  const todas = [FOTO_DO_TOPO, FOTO_DE_FRENTE];
  const achadas = todas.filter((medidas) => pedido === undefined && temConteudo(original(medidas)));
  const faltam = todas.filter((medidas) => !achadas.includes(medidas)).map(original);
  return { achadas, faltam };
}

/**
 * R-01: apaga a cor e o alfa de cada ponto quase transparente. Num recorte mal apagado, quem ignora
 * o alfa veria o lugar atrás da pessoa.
 * @param {Buffer} pontos Quatro bytes por ponto. Muda aqui mesmo.
 * @returns {boolean} Se havia algum.
 */
function apagarFundo(pontos) {
  let havia = false;
  for (let i = 0; i < pontos.length; i += 4)
    if ((pontos[i + 3] ?? 0) < ALFA_MINIMO) {
      pontos.fill(0, i, i + 4);
      havia = true;
    }
  return havia;
}

/**
 * Os pontos da foto inteira, em pé, em sRGB e sem o fundo quase transparente, ou nada se ela não
 * serve. R-01: o erro do sharp fica aqui, porque pode trazer dado do arquivo para um log.
 * @param {import('sharp').Sharp} imagem
 * @param {Medidas} medidas
 */
async function lerFoto(imagem, { largura, altura, semFundo }) {
  try {
    const { format, autoOrient } = await imagem.metadata();
    if (format !== 'webp' || autoOrient.width !== largura || autoOrient.height !== altura) return;
    const { data, info } = await imagem.ensureAlpha().raw().toBuffer({ resolveWithObject: true });
    const temVazio = apagarFundo(data);
    if (semFundo && !temVazio) return;
    return { data, raw: { width: info.width, height: info.height, channels: info.channels } };
  } catch {
    return;
  }
}

/**
 * A foto em cada largura servida. O sharp tira os metadados e converte a cor para sRGB, que é o
 * padrão dele: https://sharp.pixelplumbing.com/api-output/#tobuffer
 * @param {Buffer} foto
 * @param {Medidas} medidas
 */
export async function converterFoto(foto, medidas) {
  const { largura, altura, larguras, semFundo } = medidas;
  // Só aqui: sem foto, o build não o abre.
  const { default: sharp } = await import('sharp');
  // O limite de pixels é uma segunda barreira, sem teste próprio: a conferência das medidas já
  // recusa a imagem grande demais, antes de a abrir inteira.
  const lida = await lerFoto(
    sharp(foto, { autoOrient: true, limitInputPixels: largura * altura }),
    medidas,
  );
  if (!lida) {
    const fundo = semFundo ? ', com fundo transparente' : '';
    throw new Error(
      `${original(medidas)} não serve: precisa ser um WebP inteiro, de ${largura} × ${altura} px${fundo}.`,
    );
  }
  // O fundo já saiu: ao mudar de tamanho, ele se misturaria com a borda.
  return Promise.all(
    larguras.map(async (width) => ({
      arquivo: arquivoDaFoto(medidas, width),
      bytes: await sharp(lida.data, { raw: lida.raw }).resize({ width }).webp().toBuffer(),
    })),
  );
}

/**
 * Põe cada foto no lugar da silhueta, que o Vite copiou de public/ com o mesmo nome.
 * @param {string} saida A pasta do site gerado.
 * @param {Medidas[]} achadas
 */
export async function gravarFotos(saida, achadas) {
  for (const medidas of achadas) {
    const foto = readFileSync(original(medidas));
    // R-02: copiada para privado/, ela passaria pela trava da produção.
    if (foto.equals(readFileSync(join('public', arquivoDaFoto(medidas, medidas.largura)))))
      throw new Error(`${original(medidas)} é a silhueta de public/: ponha a foto no lugar.`);
    const convertidas = await converterFoto(foto, medidas);
    for (const { arquivo, bytes } of convertidas) {
      writeFileSync(join(saida, arquivo), bytes);
      console.log(`Foto ${arquivo}: ${bytes.length} bytes`);
    }
  }
}
