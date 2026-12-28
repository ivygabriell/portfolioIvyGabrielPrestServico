import { useEffect, useRef, useState, type PointerEvent } from 'react';
import { Bot } from '../../componentes/Bot';
import { BotaoOrcamento } from '../../componentes/BotaoOrcamento';
import type { Textos } from '../../textos/tipos';
import { Secao } from '../Secao';
import { animarPainel } from './movimento';
import './quem-faz.css';

interface Props {
  titulo: string;
  textos: Textos['quem'];
  pedir: string;
}

/** A cor, o objeto e o bot de cada verbo, na ordem dos textos. */
const VERBOS = [
  {
    cor: 'cobalto',
    bot: 'mostarda',
    objeto: 'balao',
    desenho: (
      <>
        <i />
        <i />
        <i />
      </>
    ),
  },
  {
    cor: 'mostarda',
    bot: 'tinta',
    objeto: 'esboco',
    desenho: (
      <>
        <i />
        <i />
        <i />
        <i />
      </>
    ),
  },
  {
    cor: 'laranja',
    bot: 'tinta',
    objeto: 'blocos',
    desenho: (
      <>
        <i />
        <i />
        <i />
      </>
    ),
  },
  {
    cor: 'verde',
    bot: 'mostarda',
    objeto: 'feito',
    desenho: (
      <svg viewBox="0 0 100 100">
        <path d="M26 53L43 70L76 34" />
      </svg>
    ),
  },
] as const;

/** O mouse que só atravessa um verbo não o escolhe. */
const ESPERA_DO_MOUSE = 140;

export function QuemFaz({ titulo, textos, pedir }: Props) {
  const [ativo, setAtivo] = useState(0);
  const painel = useRef<HTMLDivElement>(null);
  const cena = useRef<ReturnType<typeof animarPainel>>(undefined);
  const espera = useRef<number>(undefined);
  const { cor, bot } = VERBOS[ativo] ?? VERBOS[0];

  useEffect(() => {
    if (!painel.current) return;
    cena.current = animarPainel(painel.current, setAtivo);
    const { desligar } = cena.current;
    return () => {
      clearTimeout(espera.current);
      desligar();
    };
  }, []);

  // Ao abrir a página ele não pula: o laço ainda não sabe se o painel está na tela.
  useEffect(() => cena.current?.pular(), [ativo]);

  function escolher(verbo: number) {
    clearTimeout(espera.current);
    cena.current?.pararPassagem();
    setAtivo(verbo);
  }
  function aoMover({ pointerType, movementX, movementY }: PointerEvent, verbo: number) {
    // O verbo ativo desliza e a página rola: sem se mover, o mouse parado embaixo não escolhe.
    const levado = pointerType === 'mouse' && (movementX !== 0 || movementY !== 0);
    // Uma espera por visita: só sair do verbo deixa o mouse escolher de novo.
    if (levado) espera.current ??= window.setTimeout(() => escolher(verbo), ESPERA_DO_MOUSE);
  }
  function aoSair() {
    clearTimeout(espera.current);
    espera.current = undefined;
  }

  return (
    <Secao id="quem" titulo={titulo} apoio={textos.apoio}>
      <div className={`quem-painel quem-${cor}`} ref={painel}>
        <div className="quem-imagem">
          <img
            src="/silhueta.svg"
            alt={textos.foto}
            width={756}
            height={652}
            loading="lazy"
            decoding="async"
            draggable={false}
          />
        </div>
        <div aria-hidden="true">
          {VERBOS.map(({ objeto, desenho }, i) => (
            <div
              key={objeto}
              className={`quem-objeto quem-${objeto}${i === ativo ? ' quem-objeto-ativo' : ''}`}
            >
              {desenho}
            </div>
          ))}
        </div>
        <Bot cor={bot} />
        <p className="quem-nome">Ivy Gabriel</p>
      </div>
      <ol className="quem-verbos">
        {textos.passos.map(({ nome, texto }, i) => (
          <li key={nome} className={`quem-${VERBOS[i]?.cor}${i === ativo ? ' quem-ativo' : ''}`}>
            <button
              type="button"
              aria-pressed={i === ativo}
              onClick={() => escolher(i)}
              onPointerMove={(evento) => aoMover(evento, i)}
              onPointerLeave={aoSair}
              onFocus={({ currentTarget }) => {
                // Quem chega pelo teclado lê com calma, sem o verbo trocar sozinho.
                if (currentTarget.matches(':focus-visible')) cena.current?.pararPassagem();
              }}
            >
              {nome}
            </button>
            <p>{texto}</p>
          </li>
        ))}
      </ol>
      <BotaoOrcamento texto={pedir} />
    </Secao>
  );
}
