// O <html> comum às páginas. O React assume o documento inteiro, então o que muda aqui entre
// o build e o navegador vira erro de hidratação.
// https://react.dev/reference/react-dom/client/hydrateRoot#hydrating-an-entire-document
import type { ReactNode } from 'react';
import type { Textos } from '../textos/tipos';

export function Documento({ textos, children }: { textos: Textos; children: ReactNode }) {
  return (
    <html lang={textos.lang}>
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <title>{textos.titulo}</title>
        <meta name="description" content={textos.descricao} />
        <link rel="alternate" hrefLang="pt-BR" href="/" />
        <link rel="alternate" hrefLang="en" href="/en/" />
      </head>
      <body>{children}</body>
    </html>
  );
}
