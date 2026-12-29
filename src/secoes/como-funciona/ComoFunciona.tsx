import type { Textos } from '../../textos/tipos';
import { Secao } from '../Secao';

export function ComoFunciona({ textos }: { textos: Textos }) {
  return <Secao id="como" titulo={textos.secoes.como} />;
}
