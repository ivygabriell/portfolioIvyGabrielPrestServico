import { useEffect, useRef, useState, type PointerEvent } from 'react';
import { Ilha } from '../../aparelhos/Ilha';
import { Bot } from '../../componentes/Bot';
import { BotaoConversa } from '../../componentes/BotaoConversa';
import { FotoDeFrente } from '../../fotos/fotos';
import { quandoChegar, refQueChega } from '../../movimento/depois';
import { blocosEmSequencia, tituloQueSobe } from '../../movimento/refs';
import type { Textos } from '../../textos/tipos';
import { Objeto } from './objetos';
import type { animarEtapas } from './passagem';
import './sobre-mim.css';

/** A cor, o objeto e o bot de cada etapa, na ordem dos textos. */
const ETAPAS = [
  { cor: 'cobalto', objeto: 'recado', bot: 'mostarda' },
  { cor: 'mostarda', objeto: 'esboco', bot: 'tinta' },
  { cor: 'laranja', objeto: 'codigo', bot: 'tinta' },
  { cor: 'verde', objeto: 'entrega', bot: 'mostarda' },
] as const;

const fotoQueSobe = refQueChega('fotoQueSobe');

/** O mouse que só atravessa uma etapa não a escolhe. */
const ESPERA_DO_MOUSE = 140;

/** A cor e o ícone de cada promessa, na ordem dos textos: a voz, o olho, o acordo e o sino. */
const PROMESSAS = [
  {
    cor: 'cobalto',
    icone:
      'M12 15a3.5 3.5 0 0 0 3.5-3.5v-5a3.5 3.5 0 0 0-7 0v5A3.5 3.5 0 0 0 12 15zM5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3',
  },
  {
    cor: 'mostarda',
    icone:
      'M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z',
  },
  { cor: 'laranja', icone: 'M6 3h8l5 5v13H6zM14 3v5h5M9 14.5l2.3 2.3 4-4.5' },
  { cor: 'verde', icone: 'M6 17v-6a6 6 0 0 1 12 0v6l2 1H4zM10 21h4' },
];

export function SobreMim({ textos }: { textos: Textos }) {
  const { rotulo, titulo, legenda, etapas, faixa, promessas, foto } = textos.quem;
  const [escolhida, setEscolhida] = useState(0);
  const quadro = useRef<HTMLDivElement>(null);
  const painel = useRef<HTMLDivElement>(null);
  const cena = useRef<ReturnType<typeof animarEtapas>>(undefined);
  /** A pessoa já escolheu: a passagem não começa, mesmo que o arquivo dela só chegue depois. */
  const escolheu = useRef(false);
  const espera = useRef<number>(undefined);
  const { cor: corDaEtapa, bot } = ETAPAS[escolhida] ?? ETAPAS[0];

  useEffect(() => {
    if (!quadro.current || !painel.current) return;
    const partes = { quadro: quadro.current, painel: painel.current };
    const desligar = quandoChegar(({ animarEtapas }) => {
      cena.current = animarEtapas({ ...partes, quantas: ETAPAS.length, mostrar: setEscolhida });
      if (escolheu.current) cena.current.pararPassagem();
      return cena.current.desligar;
    });
    return () => {
      clearTimeout(espera.current);
      desligar();
    };
  }, []);

  // Ao abrir a página ele não pula: o laço ainda não sabe se o painel está na tela.
  useEffect(() => cena.current?.pular(), [escolhida]);

  function pararPassagem() {
    escolheu.current = true;
    cena.current?.pararPassagem();
  }
  function escolher(etapa: number) {
    clearTimeout(espera.current);
    pararPassagem();
    setEscolhida(etapa);
  }
  function aoMover({ pointerType, movementX, movementY }: PointerEvent, etapa: number) {
    // A etapa escolhida desliza e a página rola: sem se mover, o mouse parado embaixo não escolhe.
    const levado = pointerType === 'mouse' && (movementX !== 0 || movementY !== 0);
    // Uma espera por visita: só sair da etapa deixa o mouse escolher de novo.
    if (levado) espera.current ??= window.setTimeout(() => escolher(etapa), ESPERA_DO_MOUSE);
  }
  function aoSair() {
    clearTimeout(espera.current);
    espera.current = undefined;
  }

  return (
    <section id="quem" className="sobre">
      <p className="sobre-rotulo">{rotulo}</p>
      <h2 ref={tituloQueSobe}>{titulo}</h2>
      <div className="sobre-quadro" ref={quadro}>
        <div className={`sobre-painel sobre-${corDaEtapa} sempre-claro`} ref={painel}>
          <div className="sobre-foto" ref={fotoQueSobe}>
            <FotoDeFrente alt={foto} />
          </div>
          {ETAPAS.map(({ objeto }, i) => (
            <div
              key={objeto}
              className={`sobre-objeto sobre-${objeto}${i === escolhida ? ' sobre-objeto-a-vista' : ''}`}
            >
              <Ilha>{import.meta.env.SSR && <Objeto nome={objeto} idioma={textos.lang} />}</Ilha>
            </div>
          ))}
          <Bot cor={bot} />
          <p className="sobre-legenda">{legenda}</p>
        </div>
        <ol className="sobre-etapas">
          {etapas.map(({ nome, texto }, i) => (
            <li
              key={nome}
              className={`sobre-${ETAPAS[i]?.cor}${i === escolhida ? ' sobre-escolhida' : ''}`}
            >
              <button
                type="button"
                aria-pressed={i === escolhida}
                data-som="etapa"
                onClick={() => escolher(i)}
                onPointerMove={(evento) => aoMover(evento, i)}
                onPointerLeave={aoSair}
                onFocus={({ currentTarget }) => {
                  // Quem chega pelo teclado lê com calma, sem a etapa trocar sozinha.
                  if (currentTarget.matches(':focus-visible')) pararPassagem();
                }}
              >
                {nome}
              </button>
              <p>{texto}</p>
            </li>
          ))}
        </ol>
        <BotaoConversa texto={textos.comecar} />
      </div>
      <h3>{faixa}</h3>
      <ul className="sobre-promessas" ref={blocosEmSequencia}>
        {PROMESSAS.map(({ cor, icone }, i) => (
          <li key={cor}>
            <svg className={`sobre-${cor}`} viewBox="0 0 24 24" aria-hidden="true">
              <path d={icone} />
            </svg>
            <span>{promessas[i]}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
