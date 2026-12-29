// O objeto de cada etapa: o recado, o esboço da tela, o código e a entrega. São desenhos prontos no
// HTML, dentro de uma Ilha, e as cores não mudam com o tema.
import type { Idioma } from '../../textos/tipos';
import { TEXTOS } from './objetos.textos';

type Textos = (typeof TEXTOS)[Idioma];

function Recado({ textos }: { textos: Textos }) {
  const [comeco, fim] = textos.recado;
  return (
    <svg viewBox="0 0 150 100">
      <g fill="#1b1613" fontSize="19" fontWeight="700">
        <text x="14" y="34">
          {comeco}
        </text>
        <text x="14" y="57">
          {fim}
        </text>
      </g>
      <text x="14" y="83" fill="#655a51" fontSize="12.5" fontWeight="500">
        {textos.agora}
      </text>
      <path d="M112 79l5 5 10-11M122 83l1 1 10-11" stroke="#2d4fd1" strokeWidth="2.4" />
    </svg>
  );
}

function Esboco({ textos }: { textos: Textos }) {
  return (
    <svg viewBox="0 0 200 200">
      <rect width="200" height="200" rx="24" fill="#fff" />
      {/* A régua. */}
      <path
        d="M20 0v7M40 0v12M60 0v7M80 0v12M100 0v7M120 0v12M140 0v7M160 0v12M180 0v7"
        stroke="#655a51"
        strokeWidth="2"
      />
      <path d="M104 66l76 66M180 66l-76 66" stroke="#cdbfae" strokeWidth="2" />
      <rect x="20" y="66" width="74" height="66" rx="8" fill="#fbe3a6" />
      <g fill="none" stroke="#1b1613" strokeWidth="3">
        <rect x="20" y="66" width="74" height="66" rx="8" />
        <g strokeDasharray="7 6">
          <rect x="20" y="30" width="160" height="26" rx="8" />
          <rect x="104" y="66" width="76" height="66" rx="8" />
          <rect x="20" y="142" width="110" height="38" rx="8" />
        </g>
      </g>
      <path
        d="M4 20h16M7 16v-5M12 16V6M17 16V9"
        transform="translate(38 80) scale(1.583)"
        stroke="#1b1613"
        strokeWidth="2"
      />
      <g fill="#1b1613" fontSize="15" fontWeight="700">
        <text x="30" y="49">
          {textos.lista}
        </text>
        <text x="75" y="166" textAnchor="middle">
          {textos.acao}
        </text>
      </g>
      {/* O lápis. */}
      <path
        d="M4 20l1-4.5L16.5 4 20 7.5 8.5 19zM14 6.5l3.5 3.5"
        transform="translate(134 128) scale(2.333)"
        stroke="#f24a1d"
        strokeWidth="2.4"
      />
    </svg>
  );
}

/** As cinco linhas de código. Cada trecho é o começo, a largura e a cor. */
const LINHAS = [
  [
    [32, 44, '#f24a1d'],
    [84, 60, '#fff'],
  ],
  [
    [44, 30, '#f0b323'],
    [82, 76, '#8fa5ee'],
  ],
  [
    [44, 58, '#fff'],
    [110, 34, '#4cc38a'],
  ],
  [
    [56, 70, '#8fa5ee'],
    [134, 26, '#f0b323'],
  ],
  [[44, 40, '#4cc38a']],
] as const;

function Codigo({ textos }: { textos: Textos }) {
  return (
    <svg viewBox="0 0 200 200">
      <rect width="200" height="200" rx="24" fill="#1b1613" />
      <circle cx="22" cy="22" r="5" fill="#f24a1d" />
      <circle cx="38" cy="22" r="5" fill="#f0b323" />
      <circle cx="54" cy="22" r="5" fill="#4cc38a" />
      <text x="182" y="27" fill="#cdbfae" fontSize="13" fontWeight="600" textAnchor="end">
        {textos.arquivo}
      </text>
      <path d="M0 42H200" stroke="#3a312b" strokeWidth="2" />
      {LINHAS.map((trechos, i) => (
        <g key={trechos[0].join()} transform={`translate(0 ${60 + i * 20})`}>
          <text x="14" y="8" fill="#7d7168" fontSize="11" fontWeight="500">
            {i + 1}
          </text>
          {trechos.map(([x, largura, cor]) => (
            <rect key={x} x={x} width={largura} height="9" rx="4.5" fill={cor} />
          ))}
        </g>
      ))}
      {/* O cursor. */}
      <rect x="86" y="140" width="2.5" height="14" rx="1" fill="#fff" />
      <rect x="14" y="164" width="172" height="24" rx="8" fill="#2e2621" />
      <Feito x={28} y={176} />
      <text x="42" y="181" fill="#fff" fontSize="13" fontWeight="600">
        {textos.testes}
      </text>
    </svg>
  );
}

function Entrega({ textos }: { textos: Textos }) {
  return (
    <svg viewBox="0 0 200 200">
      <rect width="200" height="200" rx="24" fill="#fff" />
      <Feito x={100} y={52} raio={32} traco={2.84} />
      <g fill="#1b1613" fontSize="14.5" fontWeight="600">
        <text x="100" y="112" fontSize="22" fontWeight="800" textAnchor="middle">
          {textos.entregue}
        </text>
        {textos.pronto.map((item, i) => (
          <g key={item} transform={`translate(0 ${136 + i * 24})`}>
            <Feito x={38} y={0} />
            <text x="54" y="5">
              {item}
            </text>
          </g>
        ))}
      </g>
    </svg>
  );
}

interface MarcaDeFeito {
  x: number;
  y: number;
  raio?: number;
  /** A grossura da marca num círculo de raio 7. */
  traco?: number;
}

/** O círculo verde com a marca de feito. */
function Feito({ x, y, raio = 7, traco = 1.68 }: MarcaDeFeito) {
  return (
    <g transform={`translate(${x} ${y}) scale(${raio / 7})`}>
      <circle r="7" fill="#1e7a57" />
      <path d="M-2.9.3l2.1 2.2L3.1-2.3" stroke="#fff" strokeWidth={traco} />
    </g>
  );
}

const DESENHOS = { recado: Recado, esboco: Esboco, codigo: Codigo, entrega: Entrega };

export type NomeDoObjeto = keyof typeof DESENHOS;

export function Objeto({ nome, idioma }: { nome: NomeDoObjeto; idioma: Idioma }) {
  const Desenho = DESENHOS[nome];
  return <Desenho textos={TEXTOS[idioma]} />;
}
