import type { Textos } from '../../textos/tipos';
import { Secao } from '../Secao';

export function SobMedida({ textos }: { textos: Textos }) {
  return <Secao id="medida" titulo={textos.secoes.medida} />;
}
