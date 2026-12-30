import {
  Fragment,
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type FocusEvent,
} from 'react';
import { Aparelho } from '../../aparelhos/Aparelho';
import type { NomeDaTela } from '../../aparelhos/telas';
import { Bot } from '../../componentes/Bot';
import { BotaoConversa } from '../../componentes/BotaoConversa';
import { FotoDoTopo } from '../../fotos/fotos';
import { animarBots } from '../../movimento/bots';
import type { Textos } from '../../textos/tipos';
import { passarUmaVez } from './passagem';
import { trocarPalavra } from './trocar-palavra';
import './topo.css';

const SERVICOS = ['ia', 'automacao', 'sistema', 'atendimento', 'site'] as const;
type Servico = (typeof SERVICOS)[number];

const TELA: Record<Servico, NomeDaTela> = {
  ia: 'ia',
  automacao: 'auto',
  sistema: 'sistema',
  atendimento: 'atendimento',
  site: 'site',
};
/** A frase do começo tem a cor e a tela da IA. */
const doDesenho = (servico: Servico | undefined) => servico ?? 'ia';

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
  /** Sem serviço, é a frase do começo, com nenhum botão marcado. */
  servico?: Servico;
  /** O que estava à vista e a largura da pílula na hora da troca. Na abertura, não há. */
  anterior?: { servico: Servico | undefined; largura: number };
}

export function Topo({ textos }: { textos: Textos }) {
  const { topo, comecar, linhaDoTopo } = textos;
  const [{ servico, anterior }, setEstado] = useState<Estado>({});
  const secao = useRef<HTMLElement>(null);
  const pilula = useRef<HTMLSpanElement>(null);
  const palco = useRef<HTMLDivElement>(null);
  const disco = useRef<HTMLDivElement>(null);
  const bots = useRef<ReturnType<typeof animarBots>['bots']>([]);
  const pararPassagem = useRef(() => {});
  const [comeco, ...resto] = topo.frase;
  const palavraDe = (qual: Servico | undefined) => (qual ? topo.servicos[qual].palavra : comeco);

  useEffect(() => {
    const rosto = disco.current;
    if (!palco.current || !rosto) return;
    // Sem o ponteiro por perto, o bot olha para o rosto.
    const olha = () => {
      const { left, top, width } = rosto.getBoundingClientRect();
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

  const mostrar = useCallback((novo: Servico | undefined) => {
    const largura = pilula.current?.getBoundingClientRect().width ?? 0;
    setEstado((antes) =>
      antes.servico === novo
        ? antes
        : { servico: novo, anterior: { servico: antes.servico, largura } },
    );
  }, []);

  useEffect(() => {
    if (!secao.current) return;
    // A volta depois do último serviço não tem nenhum: é a frase do começo.
    const parar = passarUmaVez(secao.current, SERVICOS.length + 1, (volta) =>
      mostrar(SERVICOS[volta - 1]),
    );
    pararPassagem.current = parar;
    return parar;
  }, [mostrar]);

  function escolher(novo: Servico) {
    pararPassagem.current();
    mostrar(novo);
  }

  /** Quem chega pelo teclado precisa ler a frase sem ela mudar (WCAG 2.2.2). */
  function pararNoTeclado({ currentTarget }: FocusEvent<HTMLButtonElement>) {
    if (currentTarget.matches(':focus-visible')) pararPassagem.current();
  }

  const naTela = doDesenho(servico);
  const antesNaTela = anterior && doDesenho(anterior.servico);
  const trocouDeTela = anterior !== undefined && antesNaTela !== naTela;

  return (
    <section className="topo" data-servico={naTela} ref={secao}>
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
          {SERVICOS.map((qual) => (
            <div
              key={qual}
              className={`topo-tela topo-tela-${TELA[qual]}`}
              data-escolhida={qual === naTela}
              data-entra={(qual === naTela && trocouDeTela) || undefined}
              data-sai={(qual === antesNaTela && trocouDeTela) || undefined}
            >
              <Aparelho tela={TELA[qual]} idioma={textos.lang} />
            </div>
          ))}
        </div>
        {/* A cor dele é a do serviço, no topo.css. */}
        <Bot cor="cobalto" />
        <p className="topo-etiqueta">{topo.etiqueta}</p>
        {/* Só fala das telas, que o leitor de tela não lê. */}
        <p className="topo-marca" aria-hidden="true">
          {topo.marca}
        </p>
      </div>
      <div className="topo-escolha" role="group" aria-label={topo.escolha}>
        {SERVICOS.map((qual) => (
          <button
            key={qual}
            type="button"
            data-som="servico"
            aria-pressed={qual === servico}
            onClick={() => escolher(qual)}
            onFocus={pararNoTeclado}
          >
            {topo.servicos[qual].nome}
          </button>
        ))}
      </div>
    </section>
  );
}
