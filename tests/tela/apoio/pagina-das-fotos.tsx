// Uma página só de teste, com as duas fotos. Nenhum build a inclui: quem a gera é o com-fotos.ts. As
// larguras são as do desenho; a montagem de verdade é do topo e de Sobre mim.
import { FotoDeFrente, FotoDoTopo } from '../../../src/fotos/fotos';
import { pt } from '../../../src/textos/pt';

export function PaginaDasFotos() {
  return (
    <html lang="pt-BR">
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <title>Prova das fotos</title>
        <link rel="stylesheet" href="/fotos/estilo.css" />
      </head>
      <body>
        <main>
          <h1>Prova das fotos</h1>
          <div className="prova-topo">
            <FotoDoTopo alt={pt.topo.foto} />
          </div>
          <p>Depois da foto do topo.</p>
          <div className="prova-longe" />
          <div className="prova-frente">
            <FotoDeFrente alt={pt.quem.foto} />
          </div>
          <p>Depois da foto de frente.</p>
        </main>
      </body>
    </html>
  );
}
