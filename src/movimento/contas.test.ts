// As contas do bot (R-06), sem tela, relógio nem acaso de verdade.
import { expect, it } from 'vitest';
import {
  avancarPulo,
  balancar,
  bater,
  escala,
  mirar,
  olho,
  piscar,
  seguir,
  suaviza,
} from './contas';

const DE_FRENTE = { giro: 0, inclina: 0 };
const NO_CHAO = { altura: 0, subida: 0 };
const QUADRO = 1 / 60;

/** O estado depois de tantos quadros. */
function repetir<T>(vezes: number, inicio: T, passo: (antes: T) => T): T {
  return Array.from({ length: vezes }).reduce<T>(passo, inicio);
}

// Os dois desenhos saíram da função do protótipo aprovado.
it('R-06: o olho parado tem a forma do protótipo', () => {
  expect(olho(-1, DE_FRENTE)).toBe(
    'M81.7 100.0L81.6 83.1L80.5 80.8L78.8 78.9L76.6 77.8L74.2 77.4L71.8 77.8L69.5 78.9L67.6 80.8L66.4 83.1L65.9 85.7L66.4 116.9L67.6 119.2L69.5 121.1L71.8 122.2L74.2 122.6L76.6 122.2L78.8 121.1L80.5 119.2L81.6 116.9Z',
  );
});

it('R-06: o olho virado e quase fechado tem a forma do protótipo', () => {
  expect(olho(1, { giro: 0.4, inclina: -0.3 }, 0.08)).toBe(
    'M165.1 126.5L165.0 125.2L164.1 125.2L162.7 125.2L161.0 125.3L159.0 125.5L156.9 125.7L155.0 126.0L153.4 126.3L152.4 126.5L152.1 126.7L152.1 129.1L153.1 129.2L154.6 129.3L156.5 129.2L158.5 129.0L160.6 128.8L162.4 128.4L163.8 128.1L164.7 127.8Z',
  );
});

it('R-06: com o alvo no centro, ele olha para a frente', () => {
  expect(mirar(0, 0)).toEqual({ giro: 0, inclina: -0 });
});

it('R-06: com o alvo à direita e abaixo, ele vira para a direita e para baixo', () => {
  const { giro, inclina } = mirar(240, 240);
  expect(giro).toBeCloseTo((Math.PI / 4) * 0.52);
  expect(inclina).toBeCloseTo((-Math.PI / 4) * 0.5);
});

it('R-06: o olhar chega ao alvo aos poucos', () => {
  const alvo = mirar(240, -100);
  const primeiro = seguir(DE_FRENTE, alvo, QUADRO);
  expect(primeiro.giro).toBeGreaterThan(0);
  expect(primeiro.giro).toBeLessThan(alvo.giro / 2);
  const ultimo = repetir(60, DE_FRENTE, (antes) => seguir(antes, alvo, QUADRO));
  expect(ultimo.giro).toBeCloseTo(alvo.giro, 3);
  expect(ultimo.inclina).toBeCloseTo(alvo.inclina, 3);
});

it('R-06: antes da hora de piscar, o olho fica aberto', () => {
  expect(piscar(1, 0.4, () => 0)).toEqual({ espera: 0.6, abertura: 1 });
});

it('R-06: no meio da piscada, o olho quase fecha', () => {
  expect(piscar(0, 0.08, () => 0).abertura).toBe(0.08);
});

it.each([
  [0, 1.8],
  [0.5, 3.4],
])('R-06: depois de piscar, com o sorteio em %s, a próxima vem em %s s', (sorteio, espera) => {
  const depois = piscar(-0.15, 0.03, () => sorteio);
  expect(depois.espera).toBeCloseTo(espera);
  expect(depois.abertura).toBe(1);
});

it('R-06: o pulo sobe 54 px e volta ao chão em meio segundo', () => {
  const inicio = { ...NO_CHAO, subida: 430, batida: 0, maior: 0 };
  const passo = (antes: typeof inicio) => {
    const depois = avancarPulo(antes, 0.001);
    return { ...depois, maior: Math.max(antes.maior, depois.altura) };
  };
  expect(repetir(500, inicio, passo).altura).toBeGreaterThan(0);
  const fim = repetir(506, inicio, passo);
  expect(fim).toMatchObject(NO_CHAO);
  expect(fim.maior).toBeCloseTo(54.2, 0);
});

it('R-06: um quadro sem tempo não cancela o pulo', () => {
  expect(avancarPulo({ altura: 0, subida: 430 }, 0)).toEqual({ altura: 0, subida: 430, batida: 0 });
});

it('R-06: a queda diz a força da batida no chão', () => {
  expect(avancarPulo({ altura: 1, subida: -400 }, 0.01).batida).toBeCloseTo(417 / 80);
});

it('R-06: parado no chão, ele não bate', () => {
  expect(avancarPulo(NO_CHAO, QUADRO)).toEqual({ ...NO_CHAO, batida: 0 });
});

it('R-06: a batida achata o bot, que balança e volta à forma', () => {
  const batido = bater({ amasso: 0, forca: 0 }, 5);
  const achatado = escala(balancar(batido, QUADRO).amasso);
  expect(achatado.x).toBeGreaterThan(1);
  expect(achatado.y).toBeLessThan(1);
  const { amasso } = repetir(90, batido, (antes) => balancar(antes, QUADRO));
  expect(amasso).toBeCloseTo(0, 3);
});

it('R-06: batidas seguidas não passam da força máxima', () => {
  expect(bater(bater({ amasso: 0, forca: 0 }, 5), 5).forca).toBe(6);
});

it('R-06: ele nunca se deforma mais que 18%', () => {
  expect(escala(9)).toEqual({ x: 1 + 0.18 * 0.8, y: 1 - 0.18 });
  expect(escala(-9)).toEqual({ x: 1 - 0.18 * 0.8, y: 1.18 });
});

it.each([
  [0, 0],
  [0.25, 0.15625],
  [0.5, 0.5],
  [0.75, 0.84375],
  [1, 1],
])('R-06: a curva leva o avanço %s a %s, devagar nas pontas', (avanco, suave) => {
  expect(suaviza(avanco)).toBe(suave);
});

it.each([
  [-0.2, 0],
  [1.4, 1],
])('R-06: com o avanço fora dos limites, em %s, a curva fica em %s', (avanco, suave) => {
  expect(suaviza(avanco)).toBe(suave);
});
