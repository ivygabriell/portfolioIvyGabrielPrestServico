import type { Textos } from '../../textos/tipos';
import { Secao } from '../Secao';

export function SobreMim({ textos }: { textos: Textos }) {
  return <Secao id="quem" titulo={textos.secoes.quem} apoio={textos.quem.apoio} />;
}
