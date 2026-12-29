// As telas em grupos, para o axe. Com todas numa página só, ela tem mais de 20 telas de altura, e o
// WebKit do CI leva 25 s para a desenhar e percorrer. Num grupo, o tempo não cresce com a lista.
import { TELAS, type NomeDaTela } from '../../../src/aparelhos/telas';

/** Divide a lista em grupos deste tamanho. O último fica com o que sobrar. */
export const emGrupos = <T>(lista: T[], tamanho: number): T[][] =>
  Array.from({ length: Math.ceil(lista.length / tamanho) }, (_, i) =>
    lista.slice(i * tamanho, (i + 1) * tamanho),
  );

export const GRUPOS_DE_TELAS = emGrupos(Object.keys(TELAS) as NomeDaTela[], 6);
