/** Um retângulo de cantos redondos, desenhado a partir do alto, no sentido do relógio. */
const retangulo = (x: number, y: number, largura: number, altura: number, canto: number) => {
  const dentro = { largura: largura - 2 * canto, altura: altura - 2 * canto };
  const curva = (dx: number, dy: number) => `a${canto} ${canto} 0 0 1 ${dx} ${dy}`;
  return [
    `M${x + canto} ${y}h${dentro.largura}${curva(canto, canto)}`,
    `v${dentro.altura}${curva(-canto, canto)}`,
    `h${-dentro.largura}${curva(-canto, -canto)}`,
    `v${-dentro.altura}${curva(canto, -canto)}Z`,
  ].join('');
};

/** As medidas que ficam em cima do notebook e do celular. */
const COTAS = ['M40 26H600M40 14V38M600 14V38', 'M640 26H843M640 14V38M843 14V38'];

/** O notebook e o celular em linhas. Cada grupo começa um pouco depois do anterior. */
const LINHAS = [
  [retangulo(40, 60, 560, 358, 16)],
  ['M0 418H640V424Q640 434 610 434H30Q0 434 0 424Z'],
  ['M46 116H594'],
  [
    retangulo(74, 150, 250, 26, 8),
    retangulo(74, 188, 210, 26, 8),
    retangulo(640, 54, 203, 421, 34),
  ],
  [retangulo(74, 234, 140, 38, 19), retangulo(400, 150, 130, 110, 20), 'M662 124H821'],
  [retangulo(66, 314, 163, 80, 14), retangulo(700, 146, 121, 30, 15)],
  [retangulo(239, 314, 163, 80, 14), retangulo(662, 190, 130, 30, 15)],
  [retangulo(412, 314, 163, 80, 14), retangulo(662, 250, 70, 30, 15)],
  [retangulo(751, 306, 70, 30, 15)],
];

/** A planta de que o serviço nasce. Pronta, só as medidas de cima continuam à vista. */
export function Planta() {
  return (
    <svg className="medida-planta" viewBox="0 0 846 484">
      <g className="medida-cotas">
        {COTAS.map((d) => (
          <path key={d} d={d} pathLength="1" />
        ))}
      </g>
      <g className="medida-linhas">
        {LINHAS.map((grupo) => (
          <g key={grupo[0]}>
            {grupo.map((d) => (
              <path key={d} d={d} pathLength="1" />
            ))}
          </g>
        ))}
      </g>
    </svg>
  );
}
