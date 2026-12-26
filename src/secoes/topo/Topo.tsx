import { BotaoOrcamento } from '../../componentes/BotaoOrcamento';
import type { Textos } from '../../textos/tipos';
import './topo.css';

interface Props {
  textos: Textos['topo'];
  pedir: string;
}

export function Topo({ textos, pedir }: Props) {
  return (
    <section className="topo">
      <h1>{textos.frase.join(' ')}</h1>
      <p className="topo-uso">{textos.usos[0]}</p>
      <BotaoOrcamento texto={pedir} />
    </section>
  );
}
