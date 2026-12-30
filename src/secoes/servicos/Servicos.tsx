import { useEffect, useRef, useState } from 'react';
import { Aparelho } from '../../aparelhos/Aparelho';
import type { NomeDaTela } from '../../aparelhos/telas';
import { Bot } from '../../componentes/Bot';
import { BotaoConversa } from '../../componentes/BotaoConversa';
import { quandoChegar } from '../../movimento/depois';
import { blocosEmSequencia } from '../../movimento/refs';
import type { Textos } from '../../textos/tipos';
import { Secao } from '../Secao';
import type { ligarServicos } from './movimento';
import { segurarFrase } from './segurar';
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

/** Leva a página, o bot e o texto à frase que acabou de abrir. */
function useMovimento(aberta: number) {
  const lista = useRef<HTMLDivElement>(null);
  const pagina = useRef<ReturnType<typeof segurarFrase>>(undefined);
  const movimento = useRef<ReturnType<typeof ligarServicos>>(undefined);
  const anterior = useRef(aberta);

  useEffect(() => {
    const { current } = lista;
    if (!current) return;
    pagina.current = segurarFrase(current);
    const desligar = quandoChegar(({ ligarServicos }) => {
      movimento.current = ligarServicos(current);
      return movimento.current.desligar;
    });
    return () => {
      desligar();
      pagina.current?.desligar();
    };
  }, []);

  useEffect(() => {
    if (anterior.current === aberta) return;
    anterior.current = aberta;
    pagina.current?.segurar();
    return movimento.current?.chegar();
  }, [aberta]);

  return { lista, sair: () => movimento.current?.sair() };
}

/** Os fluxos só andam depois de começarem, com a cena à vista e a frase deles aberta. */
function useFluxos(aberta: boolean) {
  const cena = useRef<HTMLDivElement>(null);
  const [chegou, setChegou] = useState(false);
  const [comecou, setComecou] = useState(false);
  const [aVista, setAVista] = useState(false);
  const [pausado, setPausado] = useState(false);

  useEffect(() => {
    const { current } = cena;
    if (!current) return;
    return quandoChegar(({ ligarFluxos }) => {
      setChegou(true);
      return ligarFluxos(current, { comecar: () => setComecou(true), mudarVista: setAVista });
    });
  }, []);

  function alternar() {
    // Numa tela baixa, a cena que volta a andar pode estar toda acima do botão. Com um pedaço dela à
    // vista, rolar poderia tirar da tela o botão, que está com o foco.
    const { top = 0, bottom = 0 } = cena.current?.getBoundingClientRect() ?? {};
    if (pausado && (bottom <= 0 || top >= innerHeight))
      cena.current?.scrollIntoView({ block: 'nearest' });
    setPausado(!pausado);
  }

  const andando = aberta && aVista && !pausado;
  const classe = comecou ? ` fluxos-andando${andando ? '' : ' fluxos-pausados'}` : '';
  return { cena, classe, chegou, pausado, alternar };
}

function BotaoDePausa({ texto, chegou, pausado, aoTocar }: BotaoDePausaProps) {
  return (
    <button
      type="button"
      className={`servicos-pausa${chegou ? '' : ' servicos-pausa-espera'}`}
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
  /** Antes de o movimento chegar, não há o que pausar: o botão só guarda o lugar. */
  chegou: boolean;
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
                          chegou={fluxos.chegou}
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
