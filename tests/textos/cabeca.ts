// Apoio do teste de cada seção, que roda no jsdom.
import type { ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';

/** O que a seção diz antes do conteúdo dela: o título e o apoio. */
export function cabecaDe(secao: ReactNode) {
  const pagina = new DOMParser().parseFromString(renderToStaticMarkup(secao), 'text/html');
  return [...pagina.querySelectorAll('h1, h2, h1 + p, h2 + p')].map((parte) => parte.textContent);
}
