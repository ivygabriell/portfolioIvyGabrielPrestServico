import { useEffect, useRef } from 'react';
import { Bot } from '../../componentes/Bot';
import { BotaoConversa } from '../../componentes/BotaoConversa';
import { quandoChegar } from '../../movimento/depois';
import { blocosEmSequencia } from '../../movimento/refs';
import type { Textos } from '../../textos/tipos';
import { emLista, useAbertas } from '../abertas';
import { achavel } from '../busca';
import { Secao } from '../Secao';
import { useSegurar } from '../segurar';
import type { ligarBot, subirPalavras } from './movimento';
import './duvidas.css';

type Cor = 'cobalto' | 'verde' | 'mostarda' | 'laranja' | 'lilas' | 'tinta';

/** A cor e o desenho de cada pergunta, na ordem dos textos. */
const ASPECTOS: { cor: Cor; desenho: string }[] = [
  { cor: 'cobalto', desenho: 'M3.5 12.5V4h8.5l8.5 8.5-8.5 8.5zM8 8.5v.01' },
  { cor: 'verde', desenho: 'M3 6h18v12H3zM3 10h18M7 15h4' },
  { cor: 'mostarda', desenho: 'M4 6h16v15H4zM4 11h16M8 3v5M16 3v5M8 15h2M14 15h2' },
  { cor: 'laranja', desenho: 'M4 5c3-1 6-1 8 1 2-2 5-2 8-1v14c-3-1-6-1-8 1-2-2-5-2-8-1zM12 6v14' },
  { cor: 'lilas', desenho: 'M4 20l1-4.5L16.5 4 20 7.5 8.5 19zM14 6.5l3.5 3.5' },
  {
    cor: 'laranja',
    desenho: 'M12 3l8 3v6c0 5-3.5 7.5-8 9-4.5-1.5-8-4-8-9V6zM8.5 12l2.5 2.5 4.5-4.5',
  },
  { cor: 'tinta', desenho: 'M8 7l-5 5 5 5M16 7l5 5-5 5M13.5 5l-3 14' },
  { cor: 'mostarda', desenho: 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z' },
  { cor: 'cobalto', desenho: 'M6 5v14l10-7zM19 5v14' },
  {
    cor: 'laranja',
    desenho: 'M19 9A7.5 7.5 0 0 0 5.5 7.5M5 3.5v4h4M5 15a7.5 7.5 0 0 0 13.5 1.5M19 20.5v-4h-4',
  },
];

/** Onde cada fileira do computador começa e termina: quatro, três e três. */
const FILEIRAS = [
  [0, 4],
  [4, 7],
  [7, 10],
] as const;

const idDaResposta = (i: number) => `duvida-${i + 1}`;

/** Leva o bot à pergunta que a pessoa acabou de tocar e, se ela abriu, faz a resposta subir. */
function useMovimento(abertas: ReturnType<typeof useAbertas>) {
  const { escolha, atual, umPorVez, estaAberta, tocar } = abertas;
  const quadro = useRef<HTMLDivElement>(null);
  const pagina = useSegurar(quadro, umPorVez);
  /** Só existe depois que o arquivo do movimento chega. */
  const movimento = useRef<{
    bot: ReturnType<typeof ligarBot>;
    subirPalavras: typeof subirPalavras;
  }>(undefined);
  const anterior = useRef(escolha);
  const pelaBusca = useRef(false);
  const abriu = estaAberta(atual);

  useEffect(() => {
    const { current } = quadro;
    if (!current) return;
    return quandoChegar(({ ligarDuvidas, subirPalavras }) => {
      const bot = ligarDuvidas(current);
      movimento.current = { bot, subirPalavras };
      return bot.desligar;
    });
  }, []);

  useEffect(() => {
    if (anterior.current === escolha) return;
    anterior.current = escolha;
    if (emLista()) pagina.current?.deixarParada();
    movimento.current?.bot.irParaAtual();
    // Separada em palavras, a resposta perderia a marca do que a busca achou.
    const inteira = pelaBusca.current;
    pelaBusca.current = false;
    const resposta = document.getElementById(idDaResposta(atual));
    if (resposta && abriu && !inteira) return movimento.current?.subirPalavras(resposta);
  }, [escolha, atual, abriu, pagina]);

  function abrirPelaBusca(i: number) {
    pelaBusca.current = true;
    tocar(i);
  }

  return { quadro, abrirPelaBusca };
}

export function Duvidas({ textos }: { textos: Textos }) {
  const abertas = useAbertas();
  const { atual, jaTocou, umPorVez, estaAberta, tocar } = abertas;
  const { quadro, abrirPelaBusca } = useMovimento(abertas);
  const perguntas = textos.duvidas.itens.map((item, i) => ({ ...item, ...ASPECTOS[i], i }));

  return (
    <Secao id="duvidas" titulo={textos.secoes.duvidas} apoio={textos.duvidas.apoio}>
      <div className="duvidas-quadro" ref={quadro} data-em-uso={jaTocou ? '' : undefined}>
        {FILEIRAS.map(([comeco, fim]) => (
          <ul
            key={comeco}
            ref={blocosEmSequencia}
            data-aberta={(atual >= comeco && atual < fim) || undefined}
          >
            {perguntas.slice(comeco, fim).map(({ pergunta, resposta, cor, desenho, i }) => (
              <li
                key={i}
                className={`duvida duvida-${cor}`}
                data-aberta={estaAberta(i) || undefined}
                data-atual={i === atual || undefined}
              >
                <h3>
                  <button
                    type="button"
                    aria-expanded={estaAberta(i)}
                    // No computador, a aberta não fecha, mas continua recebendo o foco.
                    aria-disabled={(umPorVez && estaAberta(i)) || undefined}
                    aria-controls={idDaResposta(i)}
                    data-som="duvida"
                    onClick={() => tocar(i)}
                  >
                    <span>{pergunta}</span>
                  </button>
                </h3>
                <div className="duvida-resposta">
                  <div ref={achavel(estaAberta(i), () => abrirPelaBusca(i))}>
                    <p id={idDaResposta(i)}>{resposta}</p>
                  </div>
                </div>
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <path d={desenho} />
                </svg>
              </li>
            ))}
          </ul>
        ))}
        {/* Na cor da última pergunta tocada, invertida. */}
        <div className={`duvidas-bot duvida-${ASPECTOS[atual]?.cor}`}>
          <Bot cor="tinta" />
        </div>
      </div>
      <BotaoConversa texto={textos.comecar} />
    </Secao>
  );
}
