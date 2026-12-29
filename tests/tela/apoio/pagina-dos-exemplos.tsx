// Uma página só de teste, com os exemplos do contrato (src/aparelhos/LEIA.md). Fica fora da lista de
// telas, para as fotos das telas novas não se misturarem com a do exemplo.
import { Aparelho } from '../../../src/aparelhos/Aparelho';
import { Ilha } from '../../../src/aparelhos/Ilha';
import { BotaoDeTema } from '../../../src/layout/BotaoDeTema';
import { Documento } from '../../../src/paginas/Documento';
import { pt } from '../../../src/textos/pt';
import { ExemploDeTela } from './exemplo-de-tela';
import { ExemploDeTroca } from './exemplo-de-troca';
import './pagina-dos-exemplos.css';

export function Pagina() {
  return (
    <Documento textos={pt}>
      <header>
        <BotaoDeTema nome={pt.temaEscuro} />
      </header>
      <main>
        <h1>Bancada dos exemplos</h1>
        <ExemploDeTroca idioma="pt-BR" />
        <div className="bancada-longe" />
        <div className="bancada-meio">
          <Aparelho tela="ia" idioma="pt-BR" />
        </div>
        <div className="bancada-longe" />
        <div className="troca bancada-fim">
          <div data-escolhida="true">
            <Ilha>{import.meta.env.SSR && <ExemploDeTela />}</Ilha>
          </div>
        </div>
      </main>
    </Documento>
  );
}
