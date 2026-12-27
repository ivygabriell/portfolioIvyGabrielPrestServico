import { BotaoOrcamento } from '../../componentes/BotaoOrcamento';
import type { Textos } from '../../textos/tipos';
import { Secao } from '../Secao';
import { DESENHOS } from './linha';
import './como-funciona.css';

/** A figura de cada etapa: o balão, a folha, a tela e o visto. As medidas são as da linha. */
const FIGURAS = [
  <g key="conversa" className="como-conversa">
    <path
      className="como-figura"
      d="M300 600V480H240Q180 480 180 420V140Q180 80 240 80H760Q820 80 820 140V420Q820 480 760 480H400Z"
    />
    <circle cx="370" cy="280" r="36" />
    <circle cx="500" cy="280" r="36" />
    <circle cx="630" cy="280" r="36" />
  </g>,
  <g key="orcamento" className="como-orcamento">
    <path className="como-figura" d="M1250 600V60H1640L1750 170V600Z" />
    <circle cx="1335" cy="200" r="22" />
    <rect x="1385" y="189" width="250" height="22" rx="11" />
    <circle cx="1335" cy="285" r="22" />
    <rect x="1385" y="274" width="200" height="22" rx="11" />
    <circle cx="1335" cy="370" r="22" />
    <rect x="1385" y="359" width="270" height="22" rx="11" />
    <rect x="1313" y="470" width="374" height="70" rx="35" />
  </g>,
  <g key="construcao" className="como-construcao">
    <path className="como-figura" d="M2180 600V170Q2180 120 2230 120H2770Q2820 120 2820 170V600Z" />
    <rect x="2220" y="380" width="150" height="180" rx="22" />
    <rect x="2400" y="380" width="380" height="180" rx="22" />
    <rect x="2220" y="170" width="360" height="180" rx="22" />
    <rect x="2610" y="170" width="170" height="180" rx="22" />
  </g>,
  <g key="entrega" className="como-entrega">
    <circle className="como-figura" cx="3500" cy="340" r="260" />
    <path className="como-visto" d="M3385 350L3465 430L3620 265" />
  </g>,
];

interface Props {
  titulo: string;
  etapas: Textos['como'];
  pedir: string;
}

/** As quatro etapas prontas, cada uma com a sua figura e o seu pedaço da linha (R-09). */
export function ComoFunciona({ titulo, etapas, pedir }: Props) {
  return (
    <Secao id="como" titulo={titulo}>
      <ol className="como-etapas">
        {etapas.map(({ nome, texto }, i) => (
          <li key={nome}>
            <svg viewBox={DESENHOS[i]?.janela} aria-hidden="true">
              {FIGURAS[i]}
              <path className="como-linha" d={DESENHOS[i]?.traco} />
            </svg>
            <h3>{nome}</h3>
            <p>{texto}</p>
          </li>
        ))}
      </ol>
      <BotaoOrcamento texto={pedir} />
    </Secao>
  );
}
