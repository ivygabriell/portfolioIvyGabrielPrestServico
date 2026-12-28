import { useEffect, useRef, useState } from 'react';
import { Bot, type CorDoBot } from '../../componentes/Bot';
import { BotaoOrcamento } from '../../componentes/BotaoOrcamento';
import type { Textos } from '../../textos/tipos';
import { ligarServicos } from './movimento';
import './servicos.css';

/** A cor de cada serviço, na ordem dos textos. */
const CORES = ['cobalto', 'mostarda', 'laranja', 'verde', 'tinta'] as const satisfies CorDoBot[];

interface Props {
  textos: Textos['servicos'];
  nomes: Textos['topo']['nomes'];
  pedir: string;
}

/** As frases que se ouvem na empresa: a aberta mostra o serviço que resolve. */
export function Servicos({ textos, nomes, pedir }: Props) {
  const [escolhida, setEscolhida] = useState<number>();
  const aberta = escolhida ?? 0;
  const lista = useRef<HTMLDivElement>(null);
  const movimento = useRef<ReturnType<typeof ligarServicos>>(null);

  useEffect(() => {
    if (!lista.current) return;
    movimento.current = ligarServicos(lista.current);
    return movimento.current.desligar;
  }, []);
  useEffect(() => movimento.current?.chegar(), [aberta]);

  function abrir(i: number) {
    if (i === aberta) return;
    movimento.current?.sair();
    setEscolhida(i);
  }

  return (
    <div
      className={`servicos-lista${escolhida === undefined ? '' : ' servicos-em-uso'}`}
      data-aberta={aberta + 1}
      ref={lista}
    >
      {textos.itens.map(({ frase, resumo, exemplos }, i) => (
        <div
          key={frase}
          className={`servicos-item servicos-${CORES[i]}${i === aberta ? ' servicos-aberto' : ''}`}
        >
          <h3>
            <button
              type="button"
              aria-expanded={i === aberta}
              aria-controls={`servicos-${i + 1}`}
              onClick={() => abrir(i)}
            >
              {frase}
            </button>
          </h3>
          <div className="servicos-painel" id={`servicos-${i + 1}`}>
            <div className="servicos-texto">
              <p className="servicos-nome">{nomes[i]}</p>
              <p className="servicos-resumo">{resumo}</p>
              <ul>
                {exemplos.map((exemplo) => (
                  <li key={exemplo}>{exemplo}</li>
                ))}
              </ul>
              <BotaoOrcamento texto={pedir} />
            </div>
            <div className="servicos-cena" aria-hidden="true" />
          </div>
        </div>
      ))}
      <Bot cor={CORES[aberta] ?? CORES[0]} />
    </div>
  );
}
