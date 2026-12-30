import { useContext, useEffect, useRef, useState, type FocusEvent } from 'react';
import { Aparelho } from '../../aparelhos/Aparelho';
import type { NomeDaTela } from '../../aparelhos/telas';
import { Bot } from '../../componentes/Bot';
import { BotaoConversa } from '../../componentes/BotaoConversa';
import { quandoChegar } from '../../movimento/depois';
import { blocosEmSequencia } from '../../movimento/refs';
import { Previa } from '../../previa';
import type { Textos } from '../../textos/tipos';
import { Secao } from '../Secao';
import { useAviso } from './Aviso';
import { ListaDaPagina, type CategoriaDaPagina, type TrabalhoDaPagina } from './da-pagina';
import type { ligarBot } from './movimento';
import './trabalhos.css';

/** As telas de celular: o aparelho aparece de cima e continua para baixo do cartão. */
const DE_CELULAR = new Set<NomeDaTela>([
  'app',
  'atendimento',
  'cliente',
  'entrar',
  'pizza',
  'robo',
  'rotina',
]);

interface PropsDoCartao {
  trabalho: TrabalhoDaPagina;
  textos: Textos;
  avisar: (texto: string) => void;
}

function Cartao({ trabalho: { tela, endereco, nome, frase }, textos, avisar }: PropsDoCartao) {
  const { selo, aviso } = textos.trabalhos;
  return (
    <li className="trabalho sempre-claro" data-tela={tela}>
      <div className="trabalho-texto">
        <span className="trabalho-selo">{selo}</span>
        <h4>{nome}</h4>
        <p>{frase}</p>
        <svg className="trabalho-seta" viewBox="0 0 24 24" aria-hidden="true">
          <path d="M7 17L17 7M8.5 7H17v8.5" />
        </svg>
      </div>
      <div className="trabalho-tela">
        <div className={DE_CELULAR.has(tela) ? 'trabalho-celular' : 'trabalho-notebook'}>
          <Aparelho tela={tela} idioma={textos.lang} />
        </div>
      </div>
      {/* Cobre o cartão todo: o clique vale em qualquer parte, e o foco contorna o cartão. */}
      {endereco === '' ? (
        <button
          type="button"
          className="trabalho-acao"
          aria-label={nome}
          data-som="trabalho"
          onClick={() => avisar(aviso.replace('{nome}', nome))}
        />
      ) : (
        <a className="trabalho-acao" href={endereco} aria-label={nome} data-som="trabalho" />
      )}
    </li>
  );
}

/**
 * O navegador não rola até a aba que já aparece em parte. Só com o teclado: no toque e no mouse, a
 * aba andaria no meio do clique.
 */
function mostrarInteira({ currentTarget }: FocusEvent<HTMLButtonElement>) {
  if (currentTarget.matches(':focus-visible'))
    currentTarget.scrollIntoView({ block: 'nearest', inline: 'nearest' });
}

/** Leva o bot, o endereço e a fileira de abas à categoria que acabou de ser escolhida. */
function useMovimento(atual: number) {
  const cena = useRef<HTMLDivElement>(null);
  const bot = useRef<ReturnType<typeof ligarBot>>(undefined);
  const anterior = useRef(atual);

  useEffect(() => {
    const { current } = cena;
    if (!current) return;
    return quandoChegar(({ ligarTrabalhos }) => {
      bot.current = ligarTrabalhos(current);
      return bot.current.desligar;
    });
  }, []);

  useEffect(() => {
    if (anterior.current === atual) return;
    anterior.current = atual;
    bot.current?.irParaEscolhida();
  }, [atual]);

  return cena;
}

interface PropsDaJanela {
  categorias: CategoriaDaPagina[];
  textos: Textos;
  previa: boolean;
}

function Janela({ categorias, textos, previa }: PropsDaJanela) {
  const [{ atual, trocou }, mudar] = useState({ atual: 0, trocou: false });
  const { avisar, aviso } = useAviso();
  const cena = useMovimento(atual);
  const { categorias: nomes, contagem, grupo } = textos.trabalhos;

  return (
    <>
      <div
        ref={cena}
        className={`trabalhos trabalhos-${categorias[atual]?.cor}`}
        data-previa={previa || undefined}
      >
        <div ref={blocosEmSequencia}>
          <div className="trabalhos-janela">
            {/* No celular, a fileira rola, e o Firefox pararia nela antes da primeira aba. */}
            <div className="trabalhos-abas" role="group" aria-label={grupo} tabIndex={-1}>
              {categorias.map(({ id }, i) => (
                <button
                  key={id}
                  type="button"
                  aria-pressed={i === atual}
                  data-som="aba"
                  onFocus={mostrarInteira}
                  onClick={() => i !== atual && mudar({ atual: i, trocou: true })}
                >
                  {nomes[id]}
                </button>
              ))}
            </div>
            {categorias.map(({ id, cor, trabalhos }, i) => (
              <div
                key={id}
                className={`trabalhos-categoria trabalhos-${cor}`}
                data-id={id}
                data-cor={cor}
                data-escolhida={i === atual}
                data-entra={(trocou && i === atual) || undefined}
              >
                <div className="trabalhos-barra sempre-claro">
                  <span className="trabalhos-endereco" aria-hidden="true">
                    {`${textos.secoes.trabalhos} / `}
                    <span>{nomes[id]}</span>
                  </span>
                  <span className="trabalhos-contagem">
                    {trabalhos.length === 1
                      ? contagem.um
                      : contagem.varios.replace('{n}', `${trabalhos.length}`)}
                  </span>
                </div>
                <h3 className="so-leitor">{nomes[id]}</h3>
                {/* De quatro em diante, o arranjo é o mesmo. */}
                <ul data-quantos={Math.min(trabalhos.length, 4)}>
                  {trabalhos.map((trabalho) => (
                    <Cartao
                      key={trabalho.nome}
                      trabalho={trabalho}
                      textos={textos}
                      avisar={avisar}
                    />
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
        {/* A cor é a da categoria. */}
        <Bot cor="mostarda" />
      </div>
      {previa && aviso}
    </>
  );
}

export function Trabalhos({ textos }: { textos: Textos }) {
  const previa = useContext(Previa);
  const categorias = useContext(ListaDaPagina);
  const vazia = categorias.length === 0;
  return (
    <Secao
      id="trabalhos"
      titulo={textos.secoes.trabalhos}
      {...(!vazia && { apoio: textos.trabalhos.apoio })}
    >
      {!vazia && <Janela categorias={categorias} textos={textos} previa={previa} />}
      <BotaoConversa texto={textos.comecar} />
    </Secao>
  );
}
