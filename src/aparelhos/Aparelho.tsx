import type { Idioma } from '../textos/tipos';
import { Ilha } from './Ilha';
import { TELAS, type NomeDaTela } from './telas';

interface Props {
  tela: NomeDaTela;
  /** O lang dos textos da página. */
  idioma: Idioma;
}

function desenhar({ tela, idioma }: Props) {
  const Tela = TELAS[tela];
  return <Tela idioma={idioma} />;
}

/** Uma tela de exemplo no aparelho dela. A largura é a do lugar. As regras de uso estão em LEIA.md. */
export function Aparelho(props: Props) {
  return <Ilha>{import.meta.env.SSR && desenhar(props)}</Ilha>;
}
