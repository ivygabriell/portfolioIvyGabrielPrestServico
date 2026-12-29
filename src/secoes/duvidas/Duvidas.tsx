import type { Textos } from '../../textos/tipos';
import { Secao } from '../Secao';

export function Duvidas({ textos }: { textos: Textos }) {
  return <Secao id="duvidas" titulo={textos.secoes.duvidas} apoio={textos.duvidas.apoio} />;
}
