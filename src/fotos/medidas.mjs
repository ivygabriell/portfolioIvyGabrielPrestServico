// As medidas das duas fotos, para o build, que as grava, e para a página, que as pede.
// Em .mjs, e só com constantes, porque o scripts/fotos.mjs o importa direto no Node.

/**
 * @typedef {object} Medidas
 * @property {string} nome O nome em privado/ e o começo do nome dos arquivos servidos.
 * @property {number} largura A do arquivo da pessoa, em px, que a página reserva antes de ele chegar.
 * @property {number} altura Idem.
 * @property {number[]} larguras As larguras servidas, da menor para a maior.
 * @property {boolean} semFundo Se o que aparece atrás é a cor da página.
 */

/**
 * De perfil, sem fundo, no topo. A maior largura é a do arquivo: aumentar a foto só pesaria.
 * @type {Medidas}
 */
export const FOTO_DO_TOPO = {
  nome: 'foto-topo',
  largura: 839,
  altura: 964,
  larguras: [480, 640, 839],
  semFundo: true,
};

/**
 * De frente, em Sobre mim.
 * @type {Medidas}
 */
export const FOTO_DE_FRENTE = {
  nome: 'foto',
  largura: 756,
  altura: 652,
  larguras: [756],
  semFundo: false,
};

/**
 * O arquivo de uma largura: a silhueta, em public/, e o que o build deixa em dist/.
 * @param {Medidas} medidas @param {number} largura
 */
export const arquivoDaFoto = ({ nome }, largura) => `${nome}-${largura}.webp`;
