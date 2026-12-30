// @vitest-environment jsdom
// O pulo do bot e a digitação do endereço, quadro a quadro, com o relógio na mão do teste.
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { digitado, ligarBot, noArco } from './movimento';

const DE = { x: 100, y: 46 };
const ATE = { x: 300, y: 46 };

it('R-21: o pulo começa numa aba e termina na outra', () => {
  expect(noArco(DE, ATE, 0)).toEqual(DE);
  expect(noArco(DE, ATE, 1).x).toBe(300);
  expect(noArco(DE, ATE, 1).y).toBeCloseTo(46);
});

it('R-21: no meio do pulo, o bot está entre as duas abas, 50 px acima', () => {
  expect(noArco(DE, ATE, 0.5)).toEqual({ x: 200, y: -4 });
});

it('R-21: o endereço ganha uma letra a cada 32 ms', () => {
  expect([-5, 0, 31, 32, 100].map((ms) => digitado('Sites', ms))).toEqual(['', '', '', 'S', 'Sit']);
});

it('R-21: digitado inteiro, o endereço não passa do nome', () => {
  expect(digitado('Sites', 5000)).toBe('Sites');
});

let agora = 0;
let quadros: FrameRequestCallback[] = [];
let porNaTela: (aVista: boolean) => void = () => {};

function achar(seletor: string) {
  const parte = document.querySelector<HTMLElement>(seletor);
  if (!parte) throw new Error(`falta ${seletor}`);
  return parte;
}
/** O jsdom não desenha: as medidas são as que o teste dá. */
const medir = (seletor: string, medidas: Record<string, number>) => {
  for (const [nome, value] of Object.entries(medidas))
    Object.defineProperty(achar(seletor), nome, { value });
};

beforeEach(() => {
  agora = 1000;
  quadros = [];
  vi.stubGlobal('performance', { now: () => agora });
  vi.stubGlobal('requestAnimationFrame', (quadro: FrameRequestCallback) => quadros.push(quadro));
  vi.stubGlobal('cancelAnimationFrame', () => {
    quadros = [];
  });
  vi.stubGlobal('matchMedia', () => Object.assign(new EventTarget(), { matches: false }));
  vi.stubGlobal(
    'ResizeObserver',
    class {
      observe() {}
      disconnect() {}
    },
  );
  vi.stubGlobal(
    'IntersectionObserver',
    class {
      constructor(avisar: (entradas: { isIntersecting: boolean }[]) => void) {
        porNaTela = (isIntersecting) => avisar([{ isIntersecting }]);
      }
      observe() {}
      disconnect() {}
      takeRecords() {
        return [];
      }
    },
  );
  Element.prototype.scrollTo = () => {};
  document.body.innerHTML = `
    <div id="cena">
      <div class="trabalhos-janela">
        <div class="trabalhos-abas">
          <button id="aba-sistemas" aria-pressed="true"></button>
          <button id="aba-sites" aria-pressed="false"></button>
        </div>
        <div data-escolhida="true"><p class="trabalhos-endereco">/ <span id="sistemas">Sistemas</span></p></div>
        <div data-escolhida="false"><p class="trabalhos-endereco">/ <span id="sites">Sites</span></p></div>
      </div>
      <span class="bot"><svg><path /><path /></svg></span>
    </div>`;
  medir('.trabalhos-janela', { offsetWidth: 1000, offsetLeft: 0, offsetTop: 40 });
  medir('#aba-sistemas', { offsetLeft: 100, offsetWidth: 100 });
  medir('#aba-sites', { offsetLeft: 500, offsetWidth: 100 });
});
afterEach(() => vi.unstubAllGlobals());

function ligar() {
  const bot = ligarBot(achar('#cena'));
  porNaTela(true);
  return bot;
}
/** O que o React muda no clique, antes de chamar o irParaEscolhida. */
function escolher(nome: 'sistemas' | 'sites') {
  for (const aba of document.querySelectorAll('button'))
    aba.setAttribute('aria-pressed', `${aba.id === `aba-${nome}`}`);
  for (const categoria of document.querySelectorAll<HTMLElement>('[data-escolhida]'))
    categoria.dataset.escolhida = `${categoria.querySelector(`#${nome}`) !== null}`;
}
function andar(ms: number) {
  for (const fim = agora + ms; agora < fim;) {
    agora += 16;
    for (const quadro of quadros.splice(0)) quadro(agora);
  }
}
const lugar = () => {
  const { style } = achar('.bot');
  return [style.getPropertyValue('--x'), style.getPropertyValue('--y')];
};
const escrito = (nome: 'sistemas' | 'sites') => achar(`#${nome}`).textContent;

it('R-21: ao trocar, o endereço é digitado aos poucos, e o bot passa por cima', () => {
  const bot = ligar();
  expect(lugar()).toEqual(['150.0px', '42.0px']);
  escolher('sites');
  bot.irParaEscolhida();
  andar(96);
  expect(escrito('sites')).toBe('Sit');
  andar(160);
  expect(parseFloat(lugar()[1] ?? '')).toBeLessThan(0);
  bot.desligar();
});

it('R-21: o pulo leva 520 ms e termina na aba, com o nome inteiro', () => {
  const bot = ligar();
  escolher('sites');
  bot.irParaEscolhida();
  andar(512);
  expect(lugar()).not.toEqual(['550.0px', '42.0px']);
  andar(16);
  expect(lugar()).toEqual(['550.0px', '42.0px']);
  expect(escrito('sites')).toBe('Sites');
  bot.desligar();
});

it('R-21: depois do pulo, e sem ninguém mexer, nada mais roda', () => {
  const bot = ligar();
  escolher('sites');
  bot.irParaEscolhida();
  andar(12_000);
  expect(quadros).toHaveLength(0);
  bot.desligar();
});

it('R-21: trocar várias vezes depressa não deixa nenhum nome cortado', () => {
  const bot = ligar();
  escolher('sites');
  bot.irParaEscolhida();
  andar(48);
  escolher('sistemas');
  bot.irParaEscolhida();
  andar(48);
  expect(escrito('sites')).toBe('Sites');
  escolher('sites');
  bot.irParaEscolhida();
  andar(1000);
  expect([escrito('sistemas'), escrito('sites')]).toEqual(['Sistemas', 'Sites']);
  expect(lugar()).toEqual(['550.0px', '42.0px']);
  bot.desligar();
});

it('R-21: se a janela sai da tela no meio, o nome e o lugar vão direto ao fim', () => {
  const bot = ligar();
  escolher('sites');
  bot.irParaEscolhida();
  andar(48);
  porNaTela(false);
  expect(escrito('sites')).toBe('Sites');
  expect(lugar()).toEqual(['550.0px', '42.0px']);
  bot.desligar();
});
