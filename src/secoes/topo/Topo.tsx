import type { Textos } from '../../textos/tipos';
import './topo.css';

export function Topo({ textos }: { textos: Textos['topo'] }) {
  return (
    <section className="topo">
      <h1>{textos.frase.join(' ')}</h1>
      <p className="topo-uso">{textos.usos[0]}</p>
    </section>
  );
}
