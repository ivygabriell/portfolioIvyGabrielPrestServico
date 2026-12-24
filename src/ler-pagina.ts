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
