import { Bot, type CorDoBot } from '../../componentes/Bot';
import { BotaoConversa } from '../../componentes/BotaoConversa';
import type { Textos } from '../../textos/tipos';
import { trazerPlaca } from './placa';
import './chamada-final.css';

const CORES: CorDoBot[] = ['cobalto', 'mostarda', 'laranja', 'verde', 'tinta'];

/** Os cinco bots carregam a placa, com o convite dentro dela. */
export function ChamadaFinal({ textos }: { textos: Textos }) {
  return (
    <section id="orcamento" className="chamada">
      <div className="chamada-cena" ref={trazerPlaca}>
        <div className="placa">
          <h2>{textos.orcamento.titulo}</h2>
          <p>{textos.orcamento.apoio}</p>
          <BotaoConversa texto={textos.comecar} />
          <p className="botao-linha">{textos.linhaDaChamada}</p>
        </div>
        {CORES.map((cor) => (
          <Bot key={cor} cor={cor} />
        ))}
      </div>
    </section>
  );
}
