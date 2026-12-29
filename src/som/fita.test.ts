// @vitest-environment node
// A partitura gravada na fita (R-22), com um gravador falso que anota o que foi pedido. Como ela soa
// de verdade, tests/tela/som.spec.ts mede.
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { gravarFita } from './fita';
import { TRECHOS, type Som } from './trechos';

/** Uma onda ou um sopro, no relógio da fita, em segundos. */
interface Fonte {
  tipo: 'onda' | 'sopro';
  inicio: number;
  fim: number;
  tons: number[];
}

let fontes: Fonte[];
let gravadores: GravadorFalso[];

const criarParametro = (tons: number[] = []) => ({
  value: 0,
  setValueAtTime: (valor: number) => tons.push(valor),
  linearRampToValueAtTime() {},
  exponentialRampToValueAtTime: (valor: number) => tons.push(valor),
});
const criarNo = () => ({ connect: <Destino>(destino: Destino) => destino });

function criarFonte(tipo: Fonte['tipo']) {
  const fonte: Fonte = { tipo, inicio: NaN, fim: NaN, tons: [] };
  fontes.push(fonte);
  return {
    ...criarNo(),
    frequency: criarParametro(fonte.tons),
    start: (quando: number) => (fonte.inicio = quando),
    stop: (quando: number) => (fonte.fim = quando),
  };
}

class GravadorFalso {
  destination = {};
  constructor(
    readonly canais: number,
    readonly amostras: number,
    readonly sampleRate: number,
  ) {
    gravadores.push(this);
  }
  createGain = () => ({ ...criarNo(), gain: criarParametro() });
  createConvolver = criarNo;
  createBiquadFilter = () => ({ ...criarNo(), frequency: criarParametro(), Q: criarParametro() });
  createBuffer = (_: number, tamanho: number) => ({
    getChannelData: () => new Float32Array(tamanho),
  });
  createOscillator = () => criarFonte('onda');
  createBufferSource = () => criarFonte('sopro');
  startRendering = () => Promise.resolve(this);
}

beforeEach(() => {
  fontes = [];
  gravadores = [];
  vi.stubGlobal('OfflineAudioContext', GravadorFalso);
});
afterEach(() => vi.unstubAllGlobals());

const gravar = (som: Som, nota = 0) => gravarFita([{ som, nota }]);
const segundos = () => gravadores.map(({ amostras, sampleRate }) => amostras / sampleRate);
/** O tom principal de cada nota é a primeira onda dela. */
async function tomDe(som: Som, nota: number) {
  fontes = [];
  await gravar(som, nota);
  return fontes[0]?.tons[0];
}

it('R-22: o clique que chega antes da fita grava só meio segundo, e não os 34 sons', async () => {
  await gravar('passo');
  await gravarFita(TRECHOS);
  const [curta = 0, inteira = 0] = segundos();
  expect(curta).toBeCloseTo(0.55, 3);
  expect(inteira).toBeCloseTo(18.7, 3);
});

it('R-22: todo som começa e acaba no lugar dele na fita, sem passar para o seguinte', async () => {
  const foraDoLugar: string[] = [];
  for (const { som, nota } of TRECHOS) {
    fontes = [];
    await gravar(som, nota);
    const dentro = fontes.every(({ inicio, fim }) => inicio >= 0 && fim > inicio && fim <= 0.55);
    if (fontes.length === 0 || !dentro) foraDoLugar.push(`${som} ${nota}`);
  }
  expect(foraDoLugar).toEqual([]);
});

it('R-22: na fita inteira, o segundo som começa depois do primeiro', async () => {
  await gravarFita([
    { som: 'bot', nota: 0 },
    { som: 'bot', nota: 0 },
  ]);
  expect(fontes.map(({ inicio }) => Number(inicio.toFixed(3)))).toEqual([0.002, 0.552]);
});

it('R-22: cada opção do topo tem a sua nota, da escala aprovada', async () => {
  const tons = [];
  for (const nota of [0, 1, 2, 3, 4]) tons.push(await tomDe('servico', nota));
  expect(tons).toEqual([261.63, 329.63, 392, 440, 523.25]);
});

it('R-22: cada etapa de Sobre mim tem a sua nota, da escala aprovada', async () => {
  const tons = [];
  for (const nota of [0, 1, 2, 3]) tons.push(await tomDe('etapa', nota));
  expect(tons).toEqual([261.63, 329.63, 392, 523.25]);
});

it.each(['escuro', 'claro'] as const)(
  'R-22: o som do tema %s é o clique de um interruptor: dois estalos curtos, sem nota',
  async (som) => {
    await gravar(som);
    const inicios = [...new Set(fontes.map(({ inicio }) => Number(inicio.toFixed(3))))];
    expect(inicios).toEqual([0.002, 0.044]);
    // Uma nota dura de 0,15 a 0,3 segundo.
    expect(Math.max(...fontes.map(({ inicio, fim }) => fim - inicio))).toBeLessThan(0.1);
  },
);
