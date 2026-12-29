// Os textos de todos os desenhos de exemplo: cada arquivo .textos.ts de src/, na ordem do caminho.
import type { Idioma } from '../../src/textos/tipos';

const arquivos = import.meta.glob<Record<Idioma, unknown>>('../../src/**/*.textos.ts', {
  eager: true,
  import: 'TEXTOS',
});

/** Os textos de cada seção. O nome que o arquivo exporta é a chave dela em pt.ts e en.ts. */
const secoes = import.meta.glob<Record<string, unknown>>('../../src/secoes/*/pt.ts', {
  eager: true,
});

export interface Desenho {
  /** A chave da seção que é dona do desenho. As telas que várias seções usam não têm. */
  secao: string | undefined;
  textos: unknown;
}

/** A chave da seção: o único nome que o pt.ts dela exporta. */
export function chaveDaSecao(arquivo: string, textos: object): string {
  const [chave, ...outras] = Object.keys(textos);
  if (chave === undefined || outras.length > 0)
    throw new Error(
      `${arquivo} exporta ${Object.keys(textos).join(', ') || 'nada'}: exporte só os textos da seção, num nome só.`,
    );
  return chave;
}

function secaoDe(arquivo: string): string | undefined {
  const dona = Object.entries(secoes).find(([pt]) => arquivo.startsWith(pt.replace(/pt\.ts$/, '')));
  return dona && chaveDaSecao(...dona);
}

export const desenhos = (idioma: Idioma): Desenho[] =>
  Object.keys(arquivos)
    .sort()
    .map((arquivo) => ({ secao: secaoDe(arquivo), textos: arquivos[arquivo]?.[idioma] }));

export const textosDasTelas = (idioma: Idioma) => desenhos(idioma).map(({ textos }) => textos);

export const textosDaTela = (nome: string, idioma: Idioma) =>
  arquivos[`../../src/aparelhos/telas/${nome}.textos.ts`]?.[idioma];

/**
 * A ordem de processo/textos.md: os desenhos de uma seção vêm logo depois dos textos dela, e os
 * outros, no fim. Assim, cada seção só mexe na sua parte de lá.
 */
export const comDesenhos = (textos: object, todos: Desenho[]): unknown[] => [
  ...Object.entries(textos).map(([chave, daParte]) => [
    daParte,
    todos.filter(({ secao }) => secao === chave).map((desenho) => desenho.textos),
  ]),
  ...todos
    .filter(({ secao }) => secao === undefined || !(secao in textos))
    .map((desenho) => desenho.textos),
];
