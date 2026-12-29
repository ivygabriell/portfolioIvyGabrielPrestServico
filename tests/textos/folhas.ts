/** Todos os textos de um conjunto de textos, na ordem, também os que estão numa lista. */
export const folhas = (textos: unknown): string[] =>
  typeof textos === 'object' && textos !== null
    ? Object.values(textos).flatMap(folhas)
    : [String(textos)];
