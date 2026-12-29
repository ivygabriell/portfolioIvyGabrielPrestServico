import type { Textos } from '../../textos/tipos';
import { Secao } from '../Secao';

export function Servicos({ textos }: { textos: Textos }) {
  return <Secao id="servicos" titulo={textos.secoes.servicos} apoio={textos.servicos.apoio} />;
}
