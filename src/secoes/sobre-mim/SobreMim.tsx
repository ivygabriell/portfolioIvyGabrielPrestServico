import { BotaoConversa } from '../../componentes/BotaoConversa';
import { FotoDeFrente } from '../../fotos/fotos';
import { blocosEmSequencia } from '../../movimento/entrada';
import { tituloQueSobe } from '../../movimento/letras';
import type { Textos } from '../../textos/tipos';
import './sobre-mim.css';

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
  return (
    <section id="quem" className="sobre">
      <p className="sobre-rotulo">{rotulo}</p>
      <h2 ref={tituloQueSobe}>{titulo}</h2>
      <div className="sobre-quadro">
        <div className="sobre-painel sempre-claro">
          <div className="sobre-foto">
            <FotoDeFrente alt={foto} />
          </div>
          <p className="sobre-legenda">{legenda}</p>
        </div>
        <ol className="sobre-etapas">
          {etapas.map(({ nome, texto }) => (
            <li key={nome}>
              <button type="button">{nome}</button>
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
