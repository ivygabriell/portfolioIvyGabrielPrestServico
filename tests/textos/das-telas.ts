// Os textos de todas as telas de exemplo: cada arquivo .textos.ts de src/, na ordem do caminho.
import type { Idioma } from '../../src/textos/tipos';

const arquivos = import.meta.glob<Record<Idioma, unknown>>('../../src/**/*.textos.ts', {
  eager: true,
  import: 'TEXTOS',
});

export const textosDasTelas = (idioma: Idioma) =>
  Object.keys(arquivos)
    .sort()
    .map((arquivo) => arquivos[arquivo]?.[idioma]);

export const textosDaTela = (nome: string, idioma: Idioma) =>
  arquivos[`../../src/aparelhos/telas/${nome}.textos.ts`]?.[idioma];
