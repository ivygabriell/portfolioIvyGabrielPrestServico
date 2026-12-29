import { BotaoConversa } from '../../componentes/BotaoConversa';
import type { Textos } from '../../textos/tipos';
import { Secao } from '../Secao';

export function ChamadaFinal({ textos }: { textos: Textos }) {
  return (
    <Secao id="orcamento" titulo={textos.orcamento.titulo} apoio={textos.orcamento.apoio}>
      <BotaoConversa texto={textos.comecar} />
      <p className="botao-linha">{textos.linhaDaChamada}</p>
    </Secao>
  );
}
