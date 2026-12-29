import { BotaoConversa } from '../../componentes/BotaoConversa';
import type { Textos } from '../../textos/tipos';
import './topo.css';

interface Props {
  textos: Textos['topo'];
  comecar: string;
  linha: string;
}

export function Topo({ textos, comecar, linha }: Props) {
  return (
    <section className="topo">
      <h1>{textos.frase.join(' ')}</h1>
      <p className="topo-uso">{textos.usos[0]}</p>
      <BotaoConversa texto={comecar} />
      <p className="botao-linha">{linha}</p>
    </section>
  );
}
