import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Ilha } from '../../aparelhos/Ilha';
import { Bot } from '../../componentes/Bot';
import { BotaoConversa } from '../../componentes/BotaoConversa';
import type { Textos } from '../../textos/tipos';
import { Secao } from '../Secao';
import { Figura } from './figuras';
import { DESENHOS } from './linha';
import { anotarRolagemAoSair, rolagemAnotada } from './pagina';
import { acompanharPermissao, prenderNaRolagem } from './rolar';
import './como-funciona.css';

/**
 * As quatro etapas, cada uma com a sua figura e o seu pedaço da linha (R-09). Do build saem prontas;
 * onde o movimento é permitido, a rolagem as desenha, com o bot na ponta da linha.
 */
export function ComoFunciona({ textos }: { textos: Textos }) {
  const { etapas, pronto } = textos.como;
  const palco = useRef<HTMLDivElement>(null);
  const [rolando, setRolando] = useState(false);

  const janela = useRef<HTMLSpanElement>(null);
  // Só a primeira vez que a seção cresce vem da página que acabou de abrir.
  const anotada = useRef<number>(undefined);

  useEffect(() => {
    const secao = palco.current?.closest('section');
    if (!janela.current || !secao) return;
    const fim = new AbortController();
    anotada.current = rolagemAnotada();
    anotarRolagemAoSair(secao, fim.signal);
    const mudar = (pode: boolean) => {
      // Quem abriu a página com a seção parada já está no lugar certo.
      if (!pode) anotada.current = undefined;
      setRolando(pode);
    };
    acompanharPermissao(janela.current, mudar, fim.signal);
    return () => fim.abort();
  }, []);
  // Antes de a página ser pintada: a troca não pisca.
  useLayoutEffect(() => {
    const secao = palco.current?.closest('section');
    if (!rolando || !secao) return;
    const ficarParada = () => setRolando(false);
    const soltar = prenderNaRolagem(secao, ficarParada, anotada.current);
    anotada.current = undefined;
    if (!soltar) ficarParada();
    return soltar;
  }, [rolando]);

  return (
    <Secao id="como" titulo={textos.secoes.como}>
      <div className="como-palco" ref={palco}>
        <span className="como-janela" ref={janela} aria-hidden="true" />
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
