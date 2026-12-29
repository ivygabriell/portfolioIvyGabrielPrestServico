import type { pt } from './pt';

/** O valor do lang da página. */
export type Idioma = 'pt-BR' | 'en';

/** A mesma forma, com qualquer texto no lugar de cada um. */
export type Forma<T> = T extends string ? string : { readonly [Chave in keyof T]: Forma<T[Chave]> };

/** Os textos de um idioma. O en.ts tem as chaves e as listas do pt.ts: faltou uma, o build falha. */
export type Textos = {
  readonly [Chave in keyof typeof pt]: Chave extends 'lang' ? Idioma : Forma<(typeof pt)[Chave]>;
};
