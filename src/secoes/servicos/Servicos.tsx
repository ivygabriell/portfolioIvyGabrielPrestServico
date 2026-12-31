import { useEffect, useLayoutEffect, useRef, useState, type Ref, type RefObject } from 'react';
import { Aparelho } from '../../aparelhos/Aparelho';
import type { NomeDaTela } from '../../aparelhos/telas';
import { Bot } from '../../componentes/Bot';
import { BotaoConversa } from '../../componentes/BotaoConversa';
import { quandoChegar } from '../../movimento/depois';
import { blocosEmSequencia } from '../../movimento/refs';
import type { Textos } from '../../textos/tipos';
import { emLista, useAbertas } from '../abertas';
import { achavel } from '../busca';
import { Secao } from '../Secao';
import { useSegurar } from '../segurar';
import type { ligarServicos } from './movimento';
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

const AUTOMACAO = ASPECTOS.findIndex(({ tela }) => tela === 'auto');

const idDoPainel = (i: number) => `servico-${i + 1}`;

/**
 * A soma das partes: escondido, o texto não diz a altura que teria, e na subida as partes estão fora do
 * lugar. Por isso, no estilo, o espaço entre elas é de dentro de uma delas.
 */
const alturaDoTexto = ({ children }: Element) =>
  [...children].reduce((soma, parte) => soma + parte.getBoundingClientRect().height, 0);

/**
 * Guarda a altura do maior texto. O que a busca do navegador acha fechado não conta na altura, e no
 * computador a seção mudaria de tamanho a cada troca. As larguras só dependem da janela. Na lista, cada
 * serviço tem a altura dele, e não há o que medir.
 */
function useAlturaDosTextos(lista: RefObject<HTMLElement | null>) {
  useLayoutEffect(() => {
    const { current } = lista;
    if (!current) return;
    const medir = () => {
      if (emLista()) return;
      const alturas = [...current.querySelectorAll('.servicos-texto')].map(alturaDoTexto);
      current.style.setProperty('--maior-texto', `${Math.max(...alturas)}px`);
    };
    medir();
    addEventListener('resize', medir);
    return () => removeEventListener('resize', medir);
  }, [lista]);
}

/** Leva o bot e o texto à frase que a pessoa acabou de tocar. No computador, a página também. */
function useMovimento({ escolha, umPorVez }: ReturnType<typeof useAbertas>) {
  const lista = useRef<HTMLDivElement>(null);
  const pagina = useSegurar(lista, umPorVez);
  useAlturaDosTextos(lista);
  const movimento = useRef<ReturnType<typeof ligarServicos>>(undefined);
  const anterior = useRef(escolha);

  useEffect(() => {
    const { current } = lista;
    if (!current) return;
    return quandoChegar(({ ligarServicos }) => {
      movimento.current = ligarServicos(current);
      return movimento.current.desligar;
    });
  }, []);

  useEffect(() => {
    if (anterior.current === escolha) return;
    anterior.current = escolha;
    if (emLista()) pagina.current?.deixarParada();
    else pagina.current?.segurar();
    return movimento.current?.chegar();
  }, [escolha, pagina]);

  return { lista, sair: () => movimento.current?.sair() };
}

/** Os fluxos só andam depois de começarem, com a cena à vista e a frase deles aberta. */
function useFluxos(aberta: boolean) {
  const cena = useRef<HTMLDivElement>(null);
  const botao = useRef<HTMLButtonElement>(null);
  const [comecou, setComecou] = useState(false);
  const [aVista, setAVista] = useState(false);
  const [pausado, setPausado] = useState(false);

  useEffect(() => {
    const { current } = cena;
    const pausa = botao.current;
    if (!current || !pausa) return;
    return quandoChegar(({ ligarFluxos }) =>
      ligarFluxos(current, pausa, { comecar: () => setComecou(true), mudarVista: setAVista }),
    );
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
  return { cena, botao, classe, pausado, alternar };
}

function BotaoDePausa({ ref, texto, pausado, aoTocar }: BotaoDePausaProps) {
  return (
    <button
      ref={ref}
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
  ref: Ref<HTMLButtonElement>;
  texto: string;
  pausado: boolean;
  aoTocar: () => void;
}

/** As frases que se ouvem na empresa: cada uma, aberta, mostra o serviço que resolve. */
export function Servicos({ textos }: { textos: Textos }) {
  const { apoio, itens, pausar } = textos.servicos;
  const abertas = useAbertas();
  const { atual, jaTocou, umPorVez, estaAberta, tocar } = abertas;
  const { lista, sair } = useMovimento(abertas);
  const fluxos = useFluxos(estaAberta(AUTOMACAO));

  return (
    <Secao id="servicos" titulo={textos.secoes.servicos} apoio={apoio}>
      <div
        ref={lista}
        className={`servicos-lista servicos-${ASPECTOS[atual]?.cor}`}
        data-atual={atual + 1}
        data-em-uso={jaTocou ? '' : undefined}
      >
        <ul ref={blocosEmSequencia}>
          {itens.map(({ frase, servico, resumo }, i) => {
            const { cor, tela } = ASPECTOS[i] ?? { cor: 'laranja' };
            const comFluxos = i === AUTOMACAO;
            const aberta = estaAberta(i);
            const abrirOuFechar = () => {
              sair();
              tocar(i);
            };
            return (
              <li
                key={frase}
                className={`servicos-item servicos-${cor}${aberta ? ' servicos-aberto' : ''}`}
                data-atual={i === atual || undefined}
              >
                <h3>
                  <button
                    type="button"
                    aria-expanded={aberta}
                    // No computador, a aberta não fecha, mas continua recebendo o foco.
                    aria-disabled={(umPorVez && aberta) || undefined}
                    aria-controls={idDoPainel(i)}
                    data-som="frase"
                    onClick={abrirOuFechar}
                  >
                    {frase}
                  </button>
                </h3>
                <div className="servicos-painel" id={idDoPainel(i)}>
                  <div className="servicos-texto" ref={achavel(aberta, abrirOuFechar)}>
                    <p className="servicos-nome">{servico}</p>
                    <p className="servicos-resumo">{resumo}</p>
                    <div className="servicos-acoes">
                      <BotaoConversa texto={textos.comecar} />
                      {comFluxos && (
                        <BotaoDePausa
                          texto={pausar}
                          ref={fluxos.botao}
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
    </Secao>
  );
}
