import { Ilha } from '../../aparelhos/Ilha';
import { BotaoConversa } from '../../componentes/BotaoConversa';
import type { Textos } from '../../textos/tipos';
import { Secao } from '../Secao';
import { Figura } from './figuras';
import { DESENHOS } from './linha';
import './como-funciona.css';

/** As quatro etapas prontas, cada uma com a sua figura e o seu pedaço da linha (R-09). */
export function ComoFunciona({ textos }: { textos: Textos }) {
  const { etapas, pronto } = textos.como;
  return (
    <Secao id="como" titulo={textos.secoes.como}>
      <ol className="como-etapas">
        {DESENHOS.map(({ janela, traco }, i) => (
          <li key={janela}>
            <span className="como-desenho" aria-hidden="true">
              <Ilha>
                {import.meta.env.SSR && <Figura etapa={i} janela={janela} idioma={textos.lang} />}
              </Ilha>
              <svg viewBox={janela}>
                <path className="como-linha" d={traco} />
              </svg>
            </span>
            <h3>{etapas[i]?.nome}</h3>
            <p>{etapas[i]?.texto}</p>
          </li>
        ))}
      </ol>
      <p className="como-pronto">
        <b>{pronto.pergunta}</b> {pronto.resposta}
      </p>
      <BotaoConversa texto={textos.comecar} />
    </Secao>
  );
}
