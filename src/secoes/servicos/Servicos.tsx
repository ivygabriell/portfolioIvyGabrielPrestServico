import { useEffect, useRef, useState } from 'react';
import { Aparelho } from '../../aparelhos/Aparelho';
import type { NomeDaTela } from '../../aparelhos/telas';
import { Bot } from '../../componentes/Bot';
import { BotaoConversa } from '../../componentes/BotaoConversa';
import { blocosEmSequencia } from '../../movimento/entrada';
import type { Textos } from '../../textos/tipos';
import { Secao } from '../Secao';
import { useFluxos } from './fluxos';
import { ligarServicos, subirPartes } from './movimento';
import './servicos.css';

type Cor = 'laranja' | 'verde' | 'mostarda' | 'lilas' | 'cobalto';

/** A cor e a tela de cada serviço, na ordem dos textos. */
const ASPECTOS: { cor: Cor; tela: NomeDaTela }[] = [
  { cor: 'laranja', tela: 'auto' },
  { cor: 'verde', tela: 'atendimento' },
  { cor: 'mostarda', tela: 'sistema' },
  { cor: 'lilas', tela: 'painel' },
  { cor: 'cobalto', tela: 'integra' },
  { cor: 'laranja', tela: 'site' },
  { cor: 'cobalto', tela: 'cliente' },
  { cor: 'mostarda', tela: 'saas' },
  { cor: 'verde', tela: 'suporte' },
  { cor: 'lilas', tela: 'segue' },
  { cor: 'laranja', tela: 'melhora' },
];

const idDoPainel = (i: number) => `servico-${i + 1}`;

/** Leva o bot, a rolagem e o texto à frase que acabou de abrir. */
function useMovimento(aberta: number) {
  const lista = useRef<HTMLDivElement>(null);
  const movimento = useRef<ReturnType<typeof ligarServicos>>(undefined);
  const anterior = useRef(aberta);

  useEffect(() => {
    if (!lista.current) return;
    movimento.current = ligarServicos(lista.current);
    return movimento.current.desligar;
  }, []);

  useEffect(() => {
    if (anterior.current === aberta) return;
    anterior.current = aberta;
    movimento.current?.chegar();
    const painel = document.getElementById(idDoPainel(aberta));
    if (painel) return subirPartes(painel);
  }, [aberta]);

  return { lista, sair: () => movimento.current?.sair() };
}

function BotaoDePausa({ texto, pausado, aoTocar }: BotaoDePausaProps) {
  return (
    <button
      type="button"
      className="servicos-pausa"
      aria-pressed={pausado}
      aria-label={texto}
      onClick={aoTocar}
    >
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d={pausado ? 'M8 5.5v13l10.5-6.5z' : 'M9 6v12M15 6v12'} />
      </svg>
    </button>
  );
}
interface BotaoDePausaProps {
  texto: string;
  pausado: boolean;
  aoTocar: () => void;
}

/** As frases que se ouvem na empresa: a aberta mostra o serviço que resolve. */
export function Servicos({ textos }: { textos: Textos }) {
  const { apoio, itens, pausar, marca } = textos.servicos;
  const [escolhida, setEscolhida] = useState<number>();
  const aberta = escolhida ?? 0;
  const { lista, sair } = useMovimento(aberta);
  const fluxos = useFluxos(ASPECTOS[aberta]?.tela === 'auto');

  function abrir(i: number) {
    if (i === aberta) return;
    sair();
    setEscolhida(i);
  }

  return (
    <Secao id="servicos" titulo={textos.secoes.servicos} apoio={apoio}>
      <div
        ref={lista}
        className={`servicos-lista servicos-${ASPECTOS[aberta]?.cor}`}
        data-aberta={aberta + 1}
        data-em-uso={escolhida === undefined ? undefined : ''}
      >
        <ul ref={blocosEmSequencia}>
          {itens.map(({ frase, servico, resumo }, i) => {
            const { cor, tela } = ASPECTOS[i] ?? { cor: 'laranja' };
            const comFluxos = tela === 'auto';
            return (
              <li
                key={frase}
                className={`servicos-item servicos-${cor}${i === aberta ? ' servicos-aberto' : ''}`}
              >
                <h3>
                  <button
                    type="button"
                    aria-expanded={i === aberta}
                    // Uma fica sempre aberta: a aberta não fecha, mas continua recebendo o foco.
                    aria-disabled={i === aberta || undefined}
                    aria-controls={idDoPainel(i)}
                    data-som="frase"
                    onClick={() => abrir(i)}
                  >
                    {frase}
                  </button>
                </h3>
                <div className="servicos-painel" id={idDoPainel(i)}>
                  <div className="servicos-texto">
                    <p className="servicos-nome">{servico}</p>
                    <p className="servicos-resumo">{resumo}</p>
                    <div className="servicos-acoes">
                      <BotaoConversa texto={textos.comecar} />
                      {comFluxos && (
                        <BotaoDePausa
                          texto={pausar}
                          pausado={fluxos.pausado}
                          aoTocar={fluxos.alternar}
                        />
                      )}
                    </div>
                  </div>
                  <div
                    ref={comFluxos ? fluxos.cena : undefined}
                    className={`servicos-cena servicos-cena-${tela}${comFluxos ? fluxos.classe : ''}`}
                  >
                    {tela && (
                      <div>
                        <Aparelho tela={tela} idioma={textos.lang} />
                      </div>
                    )}
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
        <Bot cor="tinta" />
      </div>
      <p className="servicos-marca">{marca}</p>
    </Secao>
  );
}
