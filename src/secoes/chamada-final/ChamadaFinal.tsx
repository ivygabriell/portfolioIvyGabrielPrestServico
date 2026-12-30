import { Bot, type CorDoBot } from '../../componentes/Bot';
import { BotaoConversa } from '../../componentes/BotaoConversa';
import { refQueChega } from '../../movimento/depois';
import type { Textos } from '../../textos/tipos';
import './chamada-final.css';

const CORES: CorDoBot[] = ['cobalto', 'mostarda', 'laranja', 'verde', 'tinta'];

const trazerPlaca = refQueChega('trazerPlaca');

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
