import { useEffect, useRef } from 'react';
import { Aparelho } from '../../aparelhos/Aparelho';
import { Ilha } from '../../aparelhos/Ilha';
import type { NomeDaTela } from '../../aparelhos/telas';
import { Bot } from '../../componentes/Bot';
import { BotaoConversa } from '../../componentes/BotaoConversa';
import { quandoChegar } from '../../movimento/depois';
import type { Idioma, Textos } from '../../textos/tipos';
import { Secao } from '../Secao';
import { Planta } from './Planta';
import './sob-medida.css';

/** O desenho de cada motivo, na ordem dos textos: os ajustes, o certo e a fala. */
const DESENHOS = [
  'M4 7h9M17 7h3M4 17h3M11 17h9M15 4.5v5M9 14.5v5',
  'M5 12.5l4.5 4.5L19 7',
  'M4 5h16v11H10l-5 4v-4H4zM8 9h8M8 12h5',
];
const REPETIR = 'M19 9A7.5 7.5 0 0 0 5.5 7.5M5 3.5v4h4M5 15a7.5 7.5 0 0 0 13.5 1.5M19 20.5v-4h-4';

interface Aparelhos {
  notebook: NomeDaTela;
  celular: NomeDaTela;
  idioma: Idioma;
}

/** O notebook e o celular lado a lado, no mesmo quadro da planta. */
function Dupla({ notebook, celular, idioma }: Aparelhos) {
  return (
    <>
      <div className="medida-notebook">
        <Aparelho tela={notebook} idioma={idioma} />
      </div>
      <div className="medida-celular">
        <Aparelho tela={celular} idioma={idioma} />
      </div>
    </>
  );
}

export function SobMedida({ textos }: { textos: Textos }) {
  const { apoio, pronto, sobMedida, motivos, repetir, marca } = textos.medida;
  const cena = useRef<HTMLDivElement>(null);
  const cartao = useRef<HTMLDivElement>(null);
  const desenho = useRef<HTMLDivElement>(null);
  const botao = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const { current } = cena;
    if (!current || !cartao.current || !desenho.current || !botao.current) return;
    const partes = {
      cartao: cartao.current,
      desenho: desenho.current,
      repetir: botao.current,
    };
    return quandoChegar(({ ligarMedida }) => ligarMedida(current, partes));
  }, []);
  return (
    <Secao id="medida" titulo={textos.secoes.medida} apoio={apoio}>
      <div className="medida" ref={cena}>
        <div className="medida-cartoes">
          <div className="medida-cartao medida-pronto">
            <h3>{pronto.nome}</h3>
            <p>{pronto.texto}</p>
            <div className="medida-desenho">
              <Dupla notebook="pronto" celular="robo" idioma={textos.lang} />
            </div>
          </div>
          <div className="medida-cartao medida-construido" ref={cartao}>
            <Bot cor="mostarda" />
            <h3>{sobMedida.nome}</h3>
            <p>{sobMedida.texto}</p>
            <div className="medida-desenho" ref={desenho}>
              <Ilha>{import.meta.env.SSR && <Planta />}</Ilha>
              <Dupla notebook="cafe" celular="atendimento" idioma={textos.lang} />
            </div>
          </div>
        </div>
        <ul className="medida-motivos">
          {motivos.map(({ nome, texto }, i) => (
            <li key={nome}>
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d={DESENHOS[i]} />
              </svg>
              <h3>{nome}</h3>
              <p>{texto}</p>
            </li>
          ))}
        </ul>
        <div className="medida-base">
          <BotaoConversa texto={textos.comecar} />
          <button type="button" className="medida-repetir" ref={botao}>
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d={REPETIR} />
            </svg>
            {repetir}
          </button>
          <p className="medida-marca">{marca}</p>
        </div>
      </div>
    </Secao>
  );
}
