import { BotaoConversa } from '../../componentes/BotaoConversa';
import type { Textos } from '../../textos/tipos';
import './topo.css';

export function Topo({ textos }: { textos: Textos }) {
  const { topo, comecar, linhaDoTopo } = textos;
  return (
    <section className="topo">
      <h1>{topo.frase.join(' ')}</h1>
      <p className="topo-uso">{topo.usos[0]}</p>
      <BotaoConversa texto={comecar} />
      <p className="botao-linha">{linhaDoTopo}</p>
    </section>
  );
}
