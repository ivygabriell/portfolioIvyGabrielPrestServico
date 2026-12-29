// As figuras das quatro etapas, do protótipo aprovado. As medidas são as da linha, em linha.ts. Elas
// só existem no HTML do build: ficam dentro de uma Ilha (src/aparelhos/LEIA.md).
// Cada figura tem o fundo (.como-figura) e as partes (.como-parte), que entram uma depois da outra.
import type { Idioma } from '../../textos/tipos';
import { TEXTOS } from './figuras.textos';

// Iguais nos dois temas, como em toda tela de exemplo.
const TINTA = '#1b1613';
const COBALTO = '#2d4fd1';
const MOSTARDA = '#f0b323';
const LARANJA = '#f24a1d';
const VERDE = '#1e7a57';
const AREIA = '#efe6da';
const APAGADO = '#a3968a';
const COBALTO_CLARO = '#dce3fa';
const MOSTARDA_CLARA = '#fbe3a6';

interface PropsDaFigura {
  idioma: Idioma;
}

interface PropsDoIcone {
  x: number;
  y: number;
  /** Quantas vezes o quadro de 24 × 24 cresce. */
  escala: number;
  cor: string;
  traco?: number;
  d: string;
}

function Icone({ x, y, escala, cor, traco = 2, d }: PropsDoIcone) {
  return (
    <path
      className="como-traco"
      transform={`translate(${x} ${y}) scale(${escala})`}
      stroke={cor}
      strokeWidth={traco}
      d={d}
    />
  );
}

function Conversa({ idioma }: PropsDaFigura) {
  const { nome, quando, recado } = TEXTOS[idioma];
  return (
    <>
      <path
        className="como-figura"
        fill={COBALTO}
        d="M300 600V480H240Q180 480 180 420V140Q180 80 240 80H760Q820 80 820 140V420Q820 480 760 480H400Z"
      />
      <g className="como-parte">
        <circle cx="282" cy="182" r="54" fill={MOSTARDA_CLARA} />
        <text x="282" y="201.4" fontSize="51.3" fontWeight="700" textAnchor="middle">
          {nome.charAt(0)}
        </text>
        <text x="360" y="176" fontSize="46" fontWeight="800" fill="#fff">
          {nome}
        </text>
        <text x="360" y="226" fontSize="34" fontWeight="500" fill={COBALTO_CLARO}>
          {quando}
        </text>
      </g>
      <g className="como-parte" fontSize="62" fontWeight="700" fill="#fff">
        <text x="232" y="322">
          {recado[0]}
        </text>
        <text x="232" y="392">
          {recado[1]}
        </text>
      </g>
      <g className="como-parte" fill={COBALTO}>
        <rect x="610" y="402" width="168" height="56" rx="28" fill="#fff" />
        <circle cx="655" cy="430" r="10" />
        <circle cx="694" cy="430" r="10" />
        <circle cx="733" cy="430" r="10" />
      </g>
    </>
  );
}

function Proposta({ idioma }: PropsDaFigura) {
  const { proposta, itens, aceitar } = TEXTOS[idioma];
  return (
    <>
      <path className="como-figura" fill={MOSTARDA} d="M1250 600V60H1640L1750 170V600Z" />
      <g className="como-parte">
        <path d="M1640 60V150Q1640 170 1660 170H1750Z" opacity=".22" />
        <text x="1296" y="150" fontSize="62" fontWeight="800">
          {proposta}
        </text>
      </g>
      {itens.map(({ item, estado }, i) => (
        <g key={item} transform={`translate(0 ${88 * i})`} fontSize="38">
          <g className="como-parte">
            <path className="como-traco" stroke="#c98f0f" strokeWidth="4" d="M1296 196H1704" />
            <circle cx="1322" cy="241" r="24" />
            <path
              className="como-traco"
              stroke="#fff"
              strokeWidth="5.8"
              d="M1311.9 242.2l7.2 7.7 13.2-16.3"
            />
            <text x="1364" y="254" fontWeight="600">
              {item}
            </text>
            <text x="1704" y="254" fontWeight="800" textAnchor="end">
              {estado}
            </text>
          </g>
        </g>
      ))}
      <g className="como-parte">
        <path
          className="como-traco"
          stroke={TINTA}
          strokeWidth="7"
          d="M1300 530c22-44 44-40 32-4s18 14 34-10 20-18 22 4 26 6 52-16"
        />
        <path className="como-traco" stroke={TINTA} strokeWidth="4" d="M1296 556H1480" />
        <rect x="1520" y="478" width="184" height="76" rx="38" />
        <text x="1612" y="529" fontSize="36" fontWeight="700" fill="#fff" textAnchor="middle">
          {aceitar}
        </text>
      </g>
    </>
  );
}

const MENU_DA_PREVIA = [
  'M4 11l8-7 8 7v9h-5v-6H9v6H4z',
  'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21c0-4.5 3.5-7 8-7s8 2.5 8 7',
  'M12 3l8 4.5v9L12 21l-8-4.5v-9zM4 7.5l8 4.5 8-4.5M12 12v9',
  'M4 20h16M7 16v-5M12 16V6M17 16V9',
];
const PEDIDOS_DA_PREVIA = [
  { foto: '#ffd9cc', nome: 130, estado: '#d3e9de' },
  { foto: COBALTO_CLARO, nome: 96, estado: MOSTARDA_CLARA },
];

function Construcao({ idioma }: PropsDaFigura) {
  const { previa, pedidos, novo, montando } = TEXTOS[idioma];
  return (
    <>
      <path
        className="como-figura"
        fill={LARANJA}
        d="M2180 600V170Q2180 120 2230 120H2770Q2820 120 2820 170V600Z"
      />
      <g className="como-parte">
        <circle cx="2226" cy="158" r="12" />
        <circle cx="2262" cy="158" r="12" />
        <circle cx="2298" cy="158" r="12" />
        <text x="2340" y="171" fontSize="38" fontWeight="800">
          {previa}
        </text>
      </g>
      <g className="como-parte">
        <rect x="2208" y="196" width="584" height="376" rx="24" fill="#fff" />
        <rect x="2226" y="214" width="112" height="340" rx="18" />
        {MENU_DA_PREVIA.map((d, i) => (
          <Icone
            key={d}
            x={2258}
            y={238 + 72 * i}
            escala={2}
            cor={i === 0 ? '#fff' : APAGADO}
            d={d}
          />
        ))}
      </g>
      <g className="como-parte">
        <text x="2364" y="262" fontSize="42" fontWeight="800">
          {pedidos}
        </text>
        <rect x="2636" y="224" width="136" height="52" rx="26" fill={LARANJA} />
        <text x="2704" y="261" fontSize="32" fontWeight="700" textAnchor="middle">
          {novo}
        </text>
        {PEDIDOS_DA_PREVIA.map(({ foto, nome, estado }, i) => (
          <g key={foto} transform={`translate(0 ${56 * i})`}>
            <rect x="2364" y="294" width="408" height="46" rx="12" fill={AREIA} />
            <circle cx="2392" cy="317" r="13" fill={foto} />
            <rect x="2418" y="309" width={nome} height="15" rx="7" />
            <rect x="2684" y="303" width="72" height="28" rx="14" fill={estado} />
          </g>
        ))}
      </g>
      <g className="como-parte">
        <rect
          x="2364"
          y="414"
          width="408"
          height="140"
          rx="16"
          fill="none"
          stroke={APAGADO}
          strokeWidth="5"
          strokeDasharray="16 14"
        />
        <Icone
          x={2392}
          y={438}
          escala={2.417}
          cor={TINTA}
          d="M4 20l1-4.5L16.5 4 20 7.5 8.5 19zM14 6.5l3.5 3.5"
        />
        <text x="2470" y="480" fontSize="34" fontWeight="700">
          {montando}
        </text>
        <rect x="2394" y="518" width="348" height="16" rx="8" fill={AREIA} />
        <rect x="2394" y="518" width="224" height="16" rx="8" fill={VERDE} />
      </g>
    </>
  );
}

/** A largura de cada etiqueta da Entrega: o texto muda de tamanho com a língua. */
const ETIQUETAS: Record<Idioma, [number, number, number]> = {
  'pt-BR': [190, 344, 352],
  en: [168, 308, 342],
};
const ICONES_DA_ENTREGA = [
  'M12 21c5-5.5 7-8.5 7-11.5a7 7 0 0 0-14 0C5 12.5 7 15.5 12 21zM12 12a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z',
  'M4 5c3-1 6-1 8 1 2-2 5-2 8-1v14c-3-1-6-1-8 1-2-2-5-2-8-1zM12 6v14',
  'M8 7l-5 5 5 5M16 7l5 5-5 5M13.5 5l-3 14',
];

function Entrega({ idioma }: PropsDaFigura) {
  const { noAr, equipe, codigo } = TEXTOS[idioma];
  return (
    <>
      <circle className="como-figura" cx="3500" cy="340" r="260" fill={VERDE} />
      <path className="como-visto" d="M3418 186L3478 246L3592 130" />
      <circle
        className="como-parte"
        cx="3500"
        cy="340"
        r="236"
        fill="none"
        stroke="#fff"
        strokeOpacity=".4"
        strokeWidth="5"
        strokeDasharray="4 20"
        strokeLinecap="round"
      />
      {[noAr, equipe, codigo].map((texto, i) => {
        const largura = ETIQUETAS[idioma][i] ?? 0;
        const x = 3500 - largura / 2;
        return (
          <g key={texto} transform={`translate(0 ${72 * i})`}>
            <g className="como-parte">
              <rect x={x} y="304" width={largura} height="58" rx="29" fill="#fff" />
              <Icone
                x={x + 20}
                y={315}
                escala={1.5}
                cor={VERDE}
                traco={2.4}
                d={ICONES_DA_ENTREGA[i] ?? ''}
              />
              <text x={x + 70} y="345" fontSize="34" fontWeight="700">
                {texto}
              </text>
            </g>
          </g>
        );
      })}
    </>
  );
}

const FIGURAS = [Conversa, Proposta, Construcao, Entrega];

/** A figura de uma etapa, de 0 a 3, na mesma janela do pedaço da linha dela. */
export function Figura({
  etapa,
  janela,
  idioma,
}: PropsDaFigura & { etapa: number; janela: string }) {
  const Desenho = FIGURAS[etapa];
  return (
    <svg viewBox={janela} fill={TINTA}>
      {Desenho && <Desenho idioma={idioma} />}
    </svg>
  );
}
