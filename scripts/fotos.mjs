// R-01, R-02: as duas fotos da pessoa, que só existem em privado/, no computador dela.
import { statSync } from 'node:fs';
import { FOTO_DE_FRENTE, FOTO_DO_TOPO } from '../src/fotos/medidas.mjs';

/** @typedef {import('../src/fotos/medidas.mjs').Medidas} Medidas */

/** @param {Medidas} medidas */
const original = ({ nome }) => `privado/${nome}.webp`;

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
