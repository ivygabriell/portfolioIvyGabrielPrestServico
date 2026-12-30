import { useEffect, useRef } from 'react';
import { Bot } from '../../componentes/Bot';
import { BotaoConversa } from '../../componentes/BotaoConversa';
import { quandoChegar } from '../../movimento/depois';
import { tituloQueSobe } from '../../movimento/refs';
import type { Textos } from '../../textos/tipos';
import './ia.css';

/** A cor e o desenho de cada bloco, na ordem dos nomes. O lugar vago fica no meio deles. */
const BLOCOS = [
  { cor: 'mostarda', desenho: 'M6 3h8l5 5v13H6zM14 3v5h5M9 13h7M9 17h5' },
  { cor: 'cobalto', desenho: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21c0-4.5 3.5-7 8-7s8 2.5 8 7' },
  { cor: 'areia', desenho: 'M4 6h16v15H4zM4 11h16M8 3v5M16 3v5M8 15h2M14 15h2' },
  { cor: 'verde', desenho: 'M12 3l8 4.5v9L12 21l-8-4.5v-9zM4 7.5l8 4.5 8-4.5M12 12v9' },
  { cor: 'ceu', desenho: 'M4 20h16M7 16v-5M12 16V6M17 16V9' },
  { cor: 'areia', desenho: 'M4 5h16v11H10l-5 4v-4H4zM8 9h8M8 12h5' },
  { cor: 'mostarda', desenho: 'M3 6h18v12H3zM3 10h18M7 15h4' },
  {
    cor: 'cobalto',
    desenho:
      'M3 16.5v-4l2.5-6h13l2.5 6v4zM3 12.5h18M6 16.5v2.5M18 16.5v2.5M7 14.5h1.5M15.5 14.5H17',
  },
];

export function Ia({ textos }: { textos: Textos }) {
  const { rotulo, titulo, blocos, texto } = textos.ia;
  const cena = useRef<HTMLDivElement>(null);
  const vago = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const { current } = cena;
    const lugar = vago.current;
    if (!current || !lugar) return;
    const [primeiro, segundo, terceiro] = current.querySelectorAll<HTMLElement>('.ia-bloco');
    if (primeiro && segundo && terceiro)
      return quandoChegar(({ ligarIa }) =>
        ligarIa(current, { blocos: [primeiro, segundo, terceiro], vago: lugar }),
      );
  }, []);
  return (
    <section id="ia" className="ia">
      <div>
        <p className="ia-rotulo">{rotulo}</p>
        <h2 ref={tituloQueSobe}>{titulo}</h2>
        <p className="ia-texto">{texto}</p>
        <BotaoConversa texto={textos.comecar} />
      </div>
      <div className="ia-cena" aria-hidden="true" ref={cena}>
        <div className="ia-blocos">
          {BLOCOS.map(({ cor, desenho }, i) => (
            <span key={desenho} className={`ia-bloco ia-${cor}`}>
              <svg viewBox="0 0 24 24">
                <path d={desenho} />
              </svg>
              {blocos[i]}
            </span>
          ))}
          <span className="ia-vago" ref={vago}>
            <i />
          </span>
        </div>
        <Bot cor="laranja" />
      </div>
    </section>
  );
}
