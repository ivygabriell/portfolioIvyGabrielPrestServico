import type { Textos } from '../textos/tipos';
import { Documento } from './Documento';

export function Inicio({ textos }: { textos: Textos }) {
  return (
    <Documento textos={textos}>
      <main>
        <h1>{textos.topo.frase.join(' ')}</h1>
      </main>
    </Documento>
  );
}
