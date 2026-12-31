import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { Ilha } from '../../aparelhos/Ilha';
import { Bot } from '../../componentes/Bot';
import { BotaoConversa } from '../../componentes/BotaoConversa';
import { quandoChegar } from '../../movimento/depois';
import type { Textos } from '../../textos/tipos';
import { Secao } from '../Secao';
import { Figura } from './figuras';
import { DESENHOS } from './desenhos';
import type { prenderNaRolagem } from './rolar';
import { segurarAntesDeLigar } from './segurar';
import './como-funciona.css';

/**
 * As quatro etapas, cada uma com a sua figura e o seu pedaço da linha (R-09). Do build saem prontas;
 * onde o movimento é permitido, a rolagem as desenha, com o bot na ponta da linha.
 */
export function ComoFunciona({ textos }: { textos: Textos }) {
  const { etapas, pronto } = textos.como;
  const palco = useRef<HTMLDivElement>(null);
  // O que liga a linha à rolagem. Só está aqui enquanto a seção pode rolar.
  const [prender, setPrender] = useState<typeof prenderNaRolagem>();
  const rolando = prender !== undefined;

  useEffect(() => {
    const secao = palco.current?.closest('section');
    if (!secao) return;
    // Na hora, e não quando o React puder: a janela que mudasse nesse meio-tempo deixaria a seção
    // parada, porque a medida seria de um tamanho, e a decisão, de outro.
    // https://react.dev/reference/react-dom/flushSync#flushing-updates-for-third-party-integrations
    return quandoChegar(({ acompanharComo, prenderComo }) =>
      acompanharComo(secao, (pode) =>
        flushSync(() => setPrender(() => (pode ? prenderComo : undefined))),
      ),
    );
  }, []);
  useEffect(() => {
    const secao = palco.current?.closest('section');
    if (secao) return segurarAntesDeLigar(secao);
  }, []);
  // Antes de a página ser pintada: a troca não pisca.
  useLayoutEffect(() => {
    const secao = palco.current?.closest('section');
    if (!prender || !secao) return;
    const ficarParada = () => setPrender(undefined);
    // Também na hora: o aviso da janela que volta a crescer precisa achar a seção já parada.
    const soltar = prender(secao, () => flushSync(ficarParada));
    if (!soltar) ficarParada();
    return soltar;
  }, [prender]);

  return (
    <Secao id="como" titulo={textos.secoes.como}>
      <div className="como-palco" ref={palco}>
        <span className="como-janela" aria-hidden="true" />
        <div className="como-camera">
          <ol className="como-etapas">
            {DESENHOS.map(({ janela, traco, inteiro }, i) => (
              <li key={janela}>
                <span className="como-desenho" aria-hidden="true">
                  <Ilha>
                    {import.meta.env.SSR && (
                      <Figura etapa={i} janela={janela} idioma={textos.lang} />
                    )}
                  </Ilha>
                  <svg viewBox={janela}>
                    <path className="como-linha" d={rolando ? inteiro : traco} pathLength="1" />
                  </svg>
                </span>
                <h3>{etapas[i]?.nome}</h3>
                <p>{etapas[i]?.texto}</p>
              </li>
            ))}
          </ol>
          {rolando && <Bot cor="cobalto" />}
        </div>
        <p className="como-pronto">
          <b>{pronto.pergunta}</b> {pronto.resposta}
        </p>
        <BotaoConversa texto={textos.comecar} />
      </div>
    </Secao>
  );
}
