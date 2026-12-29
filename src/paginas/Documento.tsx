// O <html> comum às páginas. O React assume o documento inteiro, então o que muda aqui entre
// o build e o navegador vira erro de hidratação.
// https://react.dev/reference/react-dom/client/hydrateRoot#hydrating-an-entire-document
import type { ReactNode } from 'react';
import '../estilos/fonte.css';
import '../estilos/tokens.css';
import '../estilos/base.css';
import type { Textos } from '../textos/tipos';

interface Props {
  textos: Textos;
  /** O título da aba. Sem ele, o da página inicial. */
  titulo?: string;
  children: ReactNode;
}

export function Documento({ textos, titulo = textos.titulo, children }: Props) {
  return (
    <html lang={textos.lang}>
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        {/* O fundo da página vazia, antes de o estilo chegar. Depois, quem manda é o tokens.css. */}
        <meta name="color-scheme" content="light dark" />
        {/* A cor da barra do navegador: a do --papel de cada tema. O layout/tema.ts a troca. */}
        <meta name="theme-color" content="#fbf7f0" media="(prefers-color-scheme: light)" />
        <meta name="theme-color" content="#1b1613" media="(prefers-color-scheme: dark)" />
        <title>{titulo}</title>
        <meta name="description" content={textos.descricao} />
        {/* A fonte está no CSS: sem isto, o navegador só a pediria depois de ler o estilo. */}
        <link rel="preload" href="/figtree.woff2" as="font" type="font/woff2" crossOrigin="" />
        <link rel="icon" href="/icone.svg" type="image/svg+xml" />
      </head>
      <body>{children}</body>
    </html>
  );
}
