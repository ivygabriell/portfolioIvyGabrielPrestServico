import type { pt } from './pt';

/** A mesma forma, com qualquer texto no lugar de cada um. */
export type Forma<T> = T extends string ? string : { readonly [Chave in keyof T]: Forma<T[Chave]> };

/** Os textos de um idioma. O en.ts tem as chaves e as listas do pt.ts: faltou uma, o build falha. */
export type Textos = Forma<typeof pt>;
