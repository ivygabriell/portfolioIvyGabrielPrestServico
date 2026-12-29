import type { Textos } from '../../textos/tipos';
import { Secao } from '../Secao';

export function Trabalhos({ textos }: { textos: Textos }) {
  return <Secao id="trabalhos" titulo={textos.secoes.trabalhos} />;
}
