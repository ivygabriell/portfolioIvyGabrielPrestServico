// Apoio do teste de cada seção, que roda no jsdom.
import type { ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';

/** O que a seção diz antes do conteúdo dela: o título, o apoio e a linha embaixo do botão. */
export function cabecaDe(secao: ReactNode) {
  const pagina = new DOMParser().parseFromString(renderToStaticMarkup(secao), 'text/html');
  return [...pagina.querySelectorAll('h1, h2, h1 + p, h2 + p, .botao-linha')].map(
    (parte) => parte.textContent,
  );
}
