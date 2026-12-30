// @vitest-environment jsdom
// A viagem da placa (R-13, R-21, R-14), com o relógio simulado. O jsdom não tem observador de tela
// nem preferência de movimento: os dois são trocados aqui. O navegador está em
// tests/tela/chamada-final.spec.ts.
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { pt } from '../../textos/pt';
import { ChamadaFinal } from './ChamadaFinal';
import { trazerPlaca } from './placa';

const ALTURA_DA_TELA = 768;
let observadores: { alvo: Element; avisar: (isIntersecting: boolean) => void }[];
let preferencia: EventTarget & { matches: boolean };
/** Onde a cena começa na tela. Ela tem 500 px de altura. */
let topo: number;
let desligar: () => void;

beforeEach(() => {
  vi.useFakeTimers();
  observadores = [];
  topo = 2000;
  vi.stubGlobal(
    'IntersectionObserver',
    class {
      aoMudar: (entradas: object[]) => void;
      meus: unknown[] = [];
      constructor(aoMudar: (entradas: object[]) => void) {
        this.aoMudar = aoMudar;
      }
      observe(alvo: Element) {
        const avisar = (isIntersecting: boolean) => {
          const caixa = new DOMRect(0, 0, 100, 100);
          const intersectionRect = isIntersecting ? caixa : new DOMRect();
          this.aoMudar([{ isIntersecting, intersectionRect, boundingClientRect: caixa }]);
        };
        this.meus.push(avisar);
        observadores.push({ alvo, avisar });
      }
      takeRecords() {
        return [];
      }
      disconnect() {
        observadores = observadores.filter(({ avisar }) => !this.meus.includes(avisar));
      }
    },
  );
  preferencia = Object.assign(new EventTarget(), { matches: false });
  vi.stubGlobal('matchMedia', () => preferencia);
  document.body.innerHTML = renderToStaticMarkup(createElement(ChamadaFinal, { textos: pt }));
  cena().getBoundingClientRect = () => new DOMRect(0, topo, 1000, 500);
  desligar = () => {};
});
afterEach(() => {
  desligar();
  vi.useRealTimers();
  vi.unstubAllGlobals();
  Reflect.deleteProperty(Range.prototype, 'getBoundingClientRect');
  Reflect.deleteProperty(Element.prototype, 'animate');
});

function achar(seletor: string) {
  const parte = document.querySelector<HTMLElement>(seletor);
  if (!parte) throw new Error(`não há ${seletor}`);
  return parte;
}
const cena = () => achar('.chamada-cena');
const botao = () => achar('.placa .botao');
const fase = () => cena().dataset.placa;
const medida = (nome: string) => parseFloat(cena().style.getPropertyValue(nome) || '0');
const alturaDoBot = () => parseFloat(achar('.bot').style.getPropertyValue('--altura') || '0');
const passar = (ms: number) => vi.advanceTimersByTime(ms);
const avisar = () =>
  observadores
    .filter(({ alvo }) => alvo === cena())
    .forEach((observador) => observador.avisar(topo < ALTURA_DA_TELA && topo > -500));

/** Põe a cena a tantos pixels do alto da tela, como uma rolagem lenta. */
function rolarAte(novo: number) {
  topo = novo;
  avisar();
  window.dispatchEvent(new Event('scroll'));
}
function ligar() {
  desligar = trazerPlaca(cena());
  avisar();
}
/** Liga com a cena fora da tela e rola até ela: a viagem começa. */
function partir() {
  ligar();
  passar(1000);
  rolarAte(100);
  passar(50);
  expect(fase()).toBe('vindo');
}
const focarPeloTeclado = () => {
  vi.spyOn(botao(), 'matches').mockImplementation((seletor) => seletor === ':focus-visible');
  botao().focus();
};

it('R-13: fora da tela, a placa espera; à vista, ela vem da esquerda e chega em até 3 s', () => {
  ligar();
  expect(fase()).toBe('fora');
  rolarAte(100);
  passar(50);
  expect(fase()).toBe('vindo');
  expect(medida('--vinda')).toBeLessThan(-500);
  passar(2900);
  expect(fase()).toBeUndefined();
  expect(medida('--vinda')).toBe(0);
});

it('R-13: a placa chega uma vez só', () => {
  partir();
  passar(3000);
  rolarAte(2000);
  rolarAte(100);
  passar(500);
  expect(fase()).toBeUndefined();
  expect(medida('--vinda')).toBe(0);
});

it('R-13: no caminho, os bots dão passinhos', () => {
  partir();
  const alturas = Array.from({ length: 20 }, () => {
    passar(32);
    return alturaDoBot();
  });
  expect(Math.max(...alturas)).toBeGreaterThan(2);
});

it('R-13: a cena já à vista quando o script chega fica como está', () => {
  topo = 100;
  ligar();
  expect(fase()).toBeUndefined();
  passar(3000);
  expect(fase()).toBeUndefined();
  expect(medida('--vinda')).toBe(0);
});

it('R-13: a cena já à vista quando o script chega fica como está também depois de sair e voltar', () => {
  topo = 100;
  desligar = trazerPlaca(cena());
  // O último é o da placa, e um aviso dele ainda pode chegar depois do disconnect.
  const daPlaca = observadores.at(-1);
  avisar();
  rolarAte(2000);
  daPlaca?.avisar(false);
  expect(fase()).toBeUndefined();
  passar(1000);
  rolarAte(100);
  passar(3000);
  expect(fase()).toBeUndefined();
  expect(medida('--vinda')).toBe(0);
});

it('R-13: com 30% da cena à vista a placa ainda espera, e com 50% ela vem', () => {
  ligar();
  rolarAte(ALTURA_DA_TELA - 150);
  passar(500);
  expect(fase()).toBe('fora');
  rolarAte(ALTURA_DA_TELA - 250);
  passar(50);
  expect(fase()).toBe('vindo');
});

it('R-13: só uma beirada à vista e a rolagem parada, a placa também vem', () => {
  ligar();
  rolarAte(ALTURA_DA_TELA - 20);
  passar(800);
  expect(fase()).toBe('fora');
  passar(300);
  expect(fase()).toBe('vindo');
});

it('R-13: parada com a aba escondida, a placa espera a pessoa voltar', () => {
  ligar();
  rolarAte(ALTURA_DA_TELA - 12);
  const escondida = vi.spyOn(document, 'hidden', 'get').mockReturnValue(true);
  document.dispatchEvent(new Event('visibilitychange'));
  passar(5000);
  expect(fase()).toBe('fora');
  escondida.mockRestore();
  document.dispatchEvent(new Event('visibilitychange'));
  passar(1050);
  expect(fase()).toBe('vindo');
});

it('R-14: o foco do teclado mostra a placa na hora, na espera e no caminho', () => {
  ligar();
  expect(fase()).toBe('fora');
  focarPeloTeclado();
  expect(fase()).toBeUndefined();
  desligar();
  botao().blur();
  partir();
  botao().focus();
  expect(fase()).toBeUndefined();
  expect(medida('--vinda')).toBe(0);
});

it('R-14: enquanto a pessoa aperta, a placa para, e depois segue', () => {
  partir();
  passar(500);
  botao().dispatchEvent(new MouseEvent('pointerdown', { bubbles: true }));
  passar(32);
  const parada = medida('--vinda');
  passar(300);
  expect(medida('--vinda')).toBe(parada);
  window.dispatchEvent(new Event('pointerup'));
  passar(200);
  expect(medida('--vinda')).toBeGreaterThan(parada);
  passar(2700);
  expect(fase()).toBeUndefined();
});

it('R-14: o foco do clique não faz a placa saltar para o lugar', () => {
  partir();
  vi.spyOn(botao(), 'matches').mockReturnValue(false);
  botao().focus();
  expect(fase()).toBe('vindo');
  expect(medida('--vinda')).toBeLessThan(-500);
});

it('R-14: o botão direito não para a placa', () => {
  partir();
  passar(500);
  const antes = medida('--vinda');
  botao().dispatchEvent(new MouseEvent('pointerdown', { bubbles: true, button: 2 }));
  passar(100);
  expect(medida('--vinda')).toBeGreaterThan(antes);
});

it('R-14: sem o aviso de que a pessoa soltou, a placa segue sozinha', () => {
  partir();
  botao().dispatchEvent(new MouseEvent('pointerdown', { bubbles: true }));
  passar(4000);
  expect(fase()).toBeUndefined();
});

it('R-14: com movimento reduzido, a placa não espera nem viaja', () => {
  preferencia.matches = true;
  ligar();
  expect(fase()).toBeUndefined();
  rolarAte(100);
  passar(1000);
  expect(fase()).toBeUndefined();
});

it.each(['na espera', 'no caminho'])(
  'R-14: reduzir o movimento %s devolve a placa ao lugar',
  (quando) => {
    if (quando === 'na espera') ligar();
    else partir();
    expect(fase()).toBeDefined();
    preferencia.matches = true;
    preferencia.dispatchEvent(new Event('change'));
    expect(fase()).toBeUndefined();
    expect(medida('--vinda')).toBe(0);
  },
);

it.each(['na espera', 'no caminho'])('R-14: imprimir %s devolve a placa ao lugar', (quando) => {
  if (quando === 'na espera') ligar();
  else partir();
  expect(fase()).toBeDefined();
  window.dispatchEvent(new Event('beforeprint'));
  expect(fase()).toBeUndefined();
  expect(medida('--vinda')).toBe(0);
});

it('R-13: sair da tela no caminho deixa a placa no lugar', () => {
  partir();
  rolarAte(2000);
  expect(fase()).toBeUndefined();
  expect(medida('--vinda')).toBe(0);
});

it('R-13: esconder a aba no caminho deixa a placa no lugar', () => {
  partir();
  const escondida = vi.spyOn(document, 'hidden', 'get').mockReturnValue(true);
  document.dispatchEvent(new Event('visibilitychange'));
  escondida.mockRestore();
  expect(fase()).toBeUndefined();
  expect(medida('--vinda')).toBe(0);
});

it('R-21: a placa vem reta até as letras do título serem medidas, e só depois balança', () => {
  partir();
  const titulo = achar('.placa h2');
  titulo.dataset.espera = '';
  const inclinar = () => {
    passar(32);
    return Math.abs(medida('--balanco'));
  };
  expect(Math.max(...Array.from({ length: 10 }, inclinar))).toBe(0);
  delete titulo.dataset.espera;
  expect(Math.max(...Array.from({ length: 10 }, inclinar))).toBeGreaterThan(0.1);
});

it('R-14: a placa que chega com o título fora da tela já o traz à vista', () => {
  partir();
  const titulo = achar('.placa h2');
  // A rolagem já passou do título: ele fica acima da tela a viagem inteira.
  observadores.filter(({ alvo }) => alvo === titulo).forEach((dele) => dele.avisar(false));
  expect(titulo.dataset.espera).toBe('');
  passar(3000);
  expect(fase()).toBeUndefined();
  expect(titulo.dataset.espera).toBeUndefined();
});

it('R-21: a placa que chega com o título ainda abaixo da tela o deixa à espera, para ele subir', () => {
  partir();
  const titulo = achar('.placa h2');
  // Só a beirada da cena está à vista.
  titulo.getBoundingClientRect = () => new DOMRect(0, ALTURA_DA_TELA + 50, 300, 100);
  observadores.filter(({ alvo }) => alvo === titulo).forEach((dele) => dele.avisar(false));
  passar(3000);
  expect(fase()).toBeUndefined();
  expect(titulo.dataset.espera).toBe('');
});

it('R-14: a placa que chega antes do primeiro aviso do título não o deixa sumir depois', () => {
  partir();
  const titulo = achar('.placa h2');
  const doTitulo = observadores.filter(({ alvo }) => alvo === titulo);
  passar(3000);
  expect(fase()).toBeUndefined();
  doTitulo.forEach((atrasado) => atrasado.avisar(false));
  expect(titulo.dataset.espera).toBeUndefined();
});

it('R-21: a placa que chega não corta as letras do título que já sobem', () => {
  Range.prototype.getBoundingClientRect = () => new DOMRect(0, 0, 10, 20);
  const cancel = vi.fn();
  Element.prototype.animate = () =>
    ({ cancel, finished: new Promise(() => {}) }) as unknown as Animation;
  partir();
  const titulo = achar('.placa h2');
  const doTitulo = observadores.filter(({ alvo }) => alvo === titulo);
  doTitulo.forEach((dele) => dele.avisar(false));
  doTitulo.forEach((dele) => dele.avisar(true));
  expect(titulo.querySelectorAll('.letras')).toHaveLength(1);
  passar(3000);
  expect(fase()).toBeUndefined();
  expect(titulo.querySelectorAll('.letras')).toHaveLength(1);
  expect(cancel).not.toHaveBeenCalled();
});

it('R-13: desmontar na espera devolve a placa ao lugar e solta os observadores', () => {
  ligar();
  expect(fase()).toBe('fora');
  desligar();
  expect(fase()).toBeUndefined();
  expect(observadores).toEqual([]);
});

// O Firefox e o WebKit entregam depois do disconnect o aviso que já estava a caminho.
it.each([
  ['desmontar', () => desligar()],
  ['imprimir', () => window.dispatchEvent(new Event('beforeprint'))],
])('R-13: um aviso que chega depois de %s não esconde a placa de novo', (_, devolver) => {
  desligar = trazerPlaca(cena());
  const daCena = observadores.filter(({ alvo }) => alvo === cena());
  devolver();
  daCena.forEach((atrasado) => atrasado.avisar(false));
  expect(fase()).toBeUndefined();
});

it('R-13: um aviso atrasado no caminho não manda a placa de volta', () => {
  desligar = trazerPlaca(cena());
  // O último é o da placa. O laço dos bots tem o dele, e com a cena fora da tela a põe no lugar.
  const daPlaca = observadores.at(-1);
  avisar();
  passar(1000);
  rolarAte(100);
  passar(50);
  expect(fase()).toBe('vindo');
  daPlaca?.avisar(false);
  expect(fase()).toBe('vindo');
});

it('R-13: desmontar no caminho devolve a placa ao lugar e solta tudo', () => {
  partir();
  desligar();
  expect(fase()).toBeUndefined();
  expect(medida('--vinda')).toBe(0);
  passar(1000);
  expect(medida('--vinda')).toBe(0);
});

it('R-13: passar pelo botão depois da chegada dá um impulso na placa e nos bots', () => {
  partir();
  passar(4000);
  botao().dispatchEvent(new MouseEvent('pointerenter'));
  passar(64);
  expect(medida('--impulso')).toBeLessThan(-1);
  expect(alturaDoBot()).toBeGreaterThan(1);
  passar(1000);
  expect(medida('--impulso')).toBe(0);
});
