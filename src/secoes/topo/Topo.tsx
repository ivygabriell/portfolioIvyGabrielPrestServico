import { Fragment, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Bot, type CorDoBot } from '../../componentes/Bot';
import { BotaoOrcamento } from '../../componentes/BotaoOrcamento';
import { animarBots } from '../../movimento/bots';
import type { Textos } from '../../textos/tipos';
import { trocarPalavra } from './trocar-palavra';
import './topo.css';

type Servico = keyof Textos['topo']['servicos'];

const COR: Record<Servico, CorDoBot> = {
  aplicativo: 'cobalto',
  sistema: 'mostarda',
  site: 'laranja',
  automacao: 'verde',
  ia: 'tinta',
};
const SERVICOS = Object.keys(COR) as Servico[];

/** No celular, o bot tem menos espaço em cima, e pula menos. */
const salto = () => (innerWidth < 900 ? 230 : 430);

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

interface Props {
  textos: Textos['topo'];
  /** A frase com os cinco serviços, que o leitor de tela lê no lugar da que troca. */
  completa: string;
  /** O nome do grupo de botões, para o leitor de tela. */
  escolha: string;
  pedir: string;
}

interface Escolha {
  atual: Servico;
  /** A palavra que sai e a largura da pílula na hora da troca. Na abertura, não há. */
  anterior?: { palavra: string; largura: number };
}

export function Topo({ textos, completa, escolha, pedir }: Props) {
  const [{ atual, anterior }, setEscolha] = useState<Escolha>({ atual: 'aplicativo' });
  const pilula = useRef<HTMLSpanElement>(null);
  const palco = useRef<HTMLDivElement>(null);
  const disco = useRef<HTMLDivElement>(null);
  const bots = useRef<ReturnType<typeof animarBots>['bots']>([]);
  const [comeco, , fim] = textos.frase;
  const { palavra, uso } = textos.servicos[atual];

  useEffect(() => {
    if (!palco.current) return;
    // Sem o ponteiro por perto, o bot olha para dentro do disco.
    const olha = () => {
      const { left = 0, width = 0, bottom = 0 } = disco.current?.getBoundingClientRect() ?? {};
      return { x: left + width * 0.3, y: bottom };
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

  function escolher(servico: Servico) {
    if (servico === atual) return;
    const largura = pilula.current?.getBoundingClientRect().width ?? 0;
    setEscolha({ atual: servico, anterior: { palavra, largura } });
  }

  return (
    <section className={`topo topo-${COR[atual]}`}>
      <h1>
        <span className="so-leitor">{completa}</span>{' '}
        <span aria-hidden="true">
          <span className="topo-linha">{comeco}</span>{' '}
          <span className="topo-palavra" ref={pilula}>
            <span className="topo-entra">{anterior ? emLetras(palavra) : palavra}</span>
            {anterior && <span className="topo-sai">{emLetras(anterior.palavra)}</span>}
          </span>{' '}
          <span className="topo-linha">{fim}</span>
        </span>
      </h1>
      <p className="topo-uso">{uso}</p>
      <BotaoOrcamento texto={pedir} />
      <div className="topo-escolha" role="group" aria-label={escolha}>
        {SERVICOS.map((servico) => (
          <button
            key={servico}
            type="button"
            aria-pressed={servico === atual}
            onClick={() => escolher(servico)}
          >
            {textos.servicos[servico].nome}
          </button>
        ))}
      </div>
      <div className="topo-palco" aria-hidden="true" ref={palco}>
        <div className="topo-disco" ref={disco} />
        <Bot cor={COR[atual]} />
      </div>
    </section>
  );
}
