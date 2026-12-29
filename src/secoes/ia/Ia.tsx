import type { Textos } from '../../textos/tipos';
import { Secao } from '../Secao';

export function Ia({ textos }: { textos: Textos }) {
  return <Secao id="ia" titulo={textos.ia.rotulo} />;
}
