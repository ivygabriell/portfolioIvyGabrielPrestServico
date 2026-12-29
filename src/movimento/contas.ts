// As contas do movimento, sem tela: as do bot e as da cena calma. O relógio e o acaso entram por
// parâmetro. Os números são os do protótipo aprovado. No bot, tempo em segundos, altura em pixels e
// ângulo em radianos.

const limitar = (valor: number, limite: number) => Math.min(limite, Math.max(-limite, valor));

/** Suaviza um avanço de 0 a 1, devagar nas pontas, sem passar dos limites. */
export function suaviza(avanco: number): number {
  const t = Math.min(1, Math.max(0, avanco));
  return t * t * (3 - 2 * t);
}

/** Para onde o bot olha. Com os dois em 0, para a frente. */
export interface Olhar {
  giro: number;
  inclina: number;
}

/**
 * O desenho de um olho, para o viewBox de 200: uma cápsula sobre a esfera, vista de frente.
 * O lado é -1 no esquerdo e 1 no direito; a abertura vai de quase 0 a 1.
 */
export function olho(lado: -1 | 1, { giro, inclina }: Olhar, abertura = 1): string {
  const pontos = Array.from({ length: 20 }, (_, i) => {
    const volta = (i / 20) * Math.PI * 2;
    const u = lado * 0.28 + Math.cos(volta) * 0.088;
    const v = (Math.sin(volta) * 0.088 + Math.sign(Math.sin(volta)) * 0.15) * abertura;
    // O ponto na esfera, inclinado e depois girado.
    const x = Math.cos(v) * Math.sin(u);
    const z = Math.cos(v) * Math.cos(u);
    const y = Math.sin(v) * Math.cos(inclina) + z * Math.sin(inclina);
    const fundo = z * Math.cos(inclina) - Math.sin(v) * Math.sin(inclina);
    const naTela = x * Math.cos(giro) + fundo * Math.sin(giro);
    return `${(100 + 96 * naTela).toFixed(1)} ${(100 - 96 * y).toFixed(1)}`;
  });
  return `M${pontos.join('L')}Z`;
}

/** O olhar para um alvo a tantos pixels do centro do bot. */
export function mirar(dx: number, dy: number): Olhar {
  return { giro: Math.atan2(dx, 240) * 0.52, inclina: -Math.atan2(dy, 240) * 0.5 };
}

/** O olhar um instante depois, a caminho do alvo. */
export function seguir(olhar: Olhar, alvo: Olhar, dt: number): Olhar {
  const parte = 1 - Math.exp(-dt * 9);
  return {
    giro: olhar.giro + (alvo.giro - olhar.giro) * parte,
    inclina: olhar.inclina + (alvo.inclina - olhar.inclina) * parte,
  };
}

/** Quanto falta para piscar e a abertura agora. A piscada dura 0,16 s, com a espera negativa. */
export function piscar(espera: number, dt: number, acaso: () => number) {
  const falta = espera - dt;
  if (falta < -0.16) return { espera: 1.8 + acaso() * 3.2, abertura: 1 };
  const abertura = falta < 0 ? Math.max(0.08, Math.abs(falta + 0.08) / 0.08) : 1;
  return { espera: falta, abertura };
}

export interface Pulo {
  altura: number;
  /** Negativa na queda. */
  subida: number;
}

/** O pulo um instante depois e, se ele acabou de cair, a força da batida. */
export function avancarPulo({ altura, subida }: Pulo, dt: number): Pulo & { batida: number } {
  const nova = subida - 1700 * dt;
  const chegou = altura + nova * dt;
  if (chegou > 0 || nova > 0) return { altura: chegou, subida: nova, batida: 0 };
  // No chão, só o peso de um quadro não conta como queda.
  return { altura: 0, subida: 0, batida: nova < -60 ? -nova / 80 : 0 };
}

/** A mola que achata e estica o bot. */
export interface Mola {
  amasso: number;
  forca: number;
}

export function bater({ amasso, forca }: Mola, batida: number): Mola {
  return { amasso, forca: limitar(forca + batida, 6) };
}

export function balancar({ amasso, forca }: Mola, dt: number): Mola {
  const nova = forca + (-amasso * 420 - forca * 15) * dt;
  return { amasso: amasso + nova * dt, forca: nova };
}

/** Achatado, ele fica mais largo; esticado, mais fino. */
export function escala(amasso: number) {
  const parte = limitar(amasso, 0.18);
  return { x: 1 + parte * 0.8, y: 1 - parte };
}

/** Se a página rolou depressa demais para alguém ver: mais de 1,6 tela por segundo. */
export function rolouRapido(distancia: number, ms: number, alturaDaTela: number) {
  // Depois de uma pausa, a distância é de agora, e não de todo o tempo parado.
  return (Math.abs(distancia) / Math.min(ms, 200)) * 1000 > alturaDaTela * 1.6;
}

/** Quanto da cena está à vista, de 0 a 1. A mais alta que a tela está inteira quando a ocupa toda. */
export function parteAVista({ top, bottom, height }: DOMRectReadOnly, alturaDaTela: number) {
  const maximo = Math.min(height, alturaDaTela);
  return maximo > 0 ? (Math.min(bottom, alturaDaTela) - Math.max(top, 0)) / maximo : 0;
}
