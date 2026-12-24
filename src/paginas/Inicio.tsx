import type { Textos } from '../textos/tipos';
import { Documento } from './Documento';

export function Inicio({ textos }: { textos: Textos }) {
  return (
    <Documento textos={textos}>
      <main>
        <h1>{textos.frase}</h1>
      </main>
    </Documento>
  );
}
