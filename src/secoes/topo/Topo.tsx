import { Fragment, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Bot } from '../../componentes/Bot';
import { BotaoConversa } from '../../componentes/BotaoConversa';
import { FotoDoTopo } from '../../fotos/fotos';
import { animarBots } from '../../movimento/bots';
import type { Textos } from '../../textos/tipos';
import { trocarPalavra } from './trocar-palavra';
import './topo.css';

const SERVICOS = ['ia', 'automacao', 'sistema', 'atendimento', 'site'] as const;
type Servico = (typeof SERVICOS)[number];

/** No celular, o bot tem menos espaço em cima, e pula menos. */
const salto = () => (innerWidth < 900 ? 200 : 400);

/** Em letras soltas, para cada uma entrar e sair na sua vez. A linha só quebra entre palavras. */
const emLetras = (palavra: string) =>
  palavra.split(' ').map((parte, i) => (
    <Fragment key={i}>
      {i > 0 && ' '}
      <span className="topo-grupo">
        {[...parte].map((letra, k) => (
          <i key={k}>{letra}</i>
        ))}
      </span>
    </Fragment>
  ));

interface Estado {
  /** Sem serviço, é a frase do começo, com a cor da IA e nenhum botão marcado. */
  servico?: Servico;
  /** O que estava à vista e a largura da pílula na hora da troca. Na abertura, não há. */
  anterior?: { servico: Servico | undefined; largura: number };
}

export function Topo({ textos }: { textos: Textos }) {
  const { topo, comecar, linhaDoTopo } = textos;
  const [{ servico, anterior }, setEstado] = useState<Estado>({});
  const pilula = useRef<HTMLSpanElement>(null);
  const palco = useRef<HTMLDivElement>(null);
  const disco = useRef<HTMLDivElement>(null);
  const bots = useRef<ReturnType<typeof animarBots>['bots']>([]);
  const [comeco, ...resto] = topo.frase;
  const palavraDe = (qual: Servico | undefined) => (qual ? topo.servicos[qual].palavra : comeco);

  useEffect(() => {
    if (!palco.current) return;
    // Sem o ponteiro por perto, o bot olha para o rosto.
    const olha = () => {
      const { left = 0, top = 0, width = 0 } = disco.current?.getBoundingClientRect() ?? {};
      return { x: left + width * 0.6, y: top + width * 0.4 };
    };
    const animados = animarBots(palco.current, { olha, salto });
    bots.current = animados.bots;
    return animados.desligar;
  }, []);

  // Antes de o navegador pintar: a palavra nova não pode aparecer parada e só depois entrar.
  useLayoutEffect(() => {
    if (!anterior || !pilula.current) return;
    bots.current.forEach((bot) => bot.pular(salto()));
    return trocarPalavra(pilula.current, anterior.largura);
  }, [anterior]);

  function mostrar(novo: Servico | undefined) {
    const largura = pilula.current?.getBoundingClientRect().width ?? 0;
    setEstado((antes) =>
      antes.servico === novo
        ? antes
        : { servico: novo, anterior: { servico: antes.servico, largura } },
    );
  }

  return (
    <section className="topo" data-servico={servico ?? 'ia'}>
      <h1>
        <span className="so-leitor">{topo.frase.join(' ')}</span>{' '}
        <span aria-hidden="true">
          <span className="topo-palavra" ref={pilula}>
            <span className="topo-entra">
              {anterior ? emLetras(palavraDe(servico)) : palavraDe(servico)}
            </span>
            {anterior && <span className="topo-sai">{emLetras(palavraDe(anterior.servico))}</span>}
          </span>
          {resto.map((linha) => (
            <Fragment key={linha}>
              {' '}
              <span className="topo-linha">{linha}</span>
            </Fragment>
          ))}
        </span>
      </h1>
      <p className="topo-apoio">{topo.apoio}</p>
      <div className="topo-acao">
        <BotaoConversa texto={comecar} />
        <p className="botao-linha">{linhaDoTopo}</p>
      </div>
      {/* Antes dos botões, como se vê no celular. */}
      <div className="topo-palco" ref={palco}>
        <div className="topo-disco" ref={disco}>
          <div className="topo-foto">
            <FotoDoTopo alt={topo.foto} />
          </div>
        </div>
        {/* A cor dele é a do serviço, no topo.css. */}
        <Bot cor="cobalto" />
        <p className="topo-etiqueta">{topo.etiqueta}</p>
      </div>
      <div className="topo-escolha" role="group" aria-label={topo.escolha}>
        {SERVICOS.map((qual) => (
          <button
            key={qual}
            type="button"
            data-som="servico"
            aria-pressed={qual === servico}
            onClick={() => mostrar(qual)}
          >
            {topo.servicos[qual].nome}
          </button>
        ))}
      </div>
    </section>
  );
}
