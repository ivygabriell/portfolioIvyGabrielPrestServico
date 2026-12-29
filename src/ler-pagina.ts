// Apoio dos testes que leem o HTML pronto: o do gerador e o de dist/.

/** O endereço que a página dá para a versão dela no idioma. */
export const versao = (pagina: Document, idioma: string) =>
  pagina.querySelector(`link[rel="alternate"][hreflang="${idioma}"]`)?.getAttribute('href');

/** O que a página traz em linha: script com conteúdo, estilo e manipuladores. */
export const emLinha = (pagina: Document) =>
  [...pagina.querySelectorAll('*')].flatMap((elemento) => [
    ...(elemento.matches('style, script:not([src])') ? [elemento.outerHTML] : []),
    ...elemento.getAttributeNames().filter((nome) => nome === 'style' || nome.startsWith('on')),
  ]);

/**
 * Tudo o que uma parte da página diz, inclusive ao leitor de tela. Dentro de uma tela de exemplo, o
 * que não tem letra, como "9:41", fica de fora: não muda com a língua.
 */
export const textosEscritos = (raiz: ParentNode) =>
  [...raiz.querySelectorAll('*')].flatMap((elemento) =>
    [
      ...[...elemento.childNodes].filter((no) => no.nodeType === 3).map((no) => no.nodeValue),
      ...['aria-label', 'alt', 'title'].map((nome) => elemento.getAttribute(nome)),
    ]
      .filter((texto) => texto !== null)
      .filter((texto) => !elemento.closest('.aparelho') || /\p{L}/u.test(texto)),
  );

/** Os textos de um arquivo de textos, também os que estão numa lista. */
export const folhas = (textos: unknown): string[] =>
  typeof textos === 'object' && textos !== null
    ? Object.values(textos).flatMap(folhas)
    : [String(textos)];
