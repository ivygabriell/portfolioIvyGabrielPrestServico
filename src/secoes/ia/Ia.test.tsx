// @vitest-environment jsdom
// A seção com o React de verdade (R-20, R-21, R-14), com o relógio simulado. O jsdom não tem
// observador de tela, preferência de movimento nem medidas: tudo isso é trocado aqui. O navegador
// de verdade está em tests/tela/ia.spec.ts.
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { cabecaDe } from '../../../tests/textos/cabeca';
import { interagir } from '../../movimento/interagir';
import { en } from '../../textos/en';
import { pt } from '../../textos/pt';
import { Ia } from './Ia';
import { DURACAO } from './percurso';

it('R-20: em português, a seção mostra o título e o texto aprovados', () => {
  expect(cabecaDe(<Ia textos={pt} />)).toEqual([
    'Sua empresa pode usar IA. Eu te ajudo a descobrir como.',
    'Muitas empresas ainda não sabem como aproveitar a IA da melhor maneira. Analiso sua operação e mostro onde ela faz sentido.',
  ]);
});

it('R-20: em inglês, a seção mostra o título e o texto aprovados', () => {
  expect(cabecaDe(<Ia textos={en} />)).toEqual([
    "Your company can use AI. I'll help you find out how.",
    "Many companies still don't know how to make the most of AI. I look at your operation and show you where it makes sense.",
  ]);
});

it('R-14: a cena inteira fica fora do leitor de tela', () => {
  document.body.innerHTML = renderToStaticMarkup(<Ia textos={pt} />);
  document.querySelector('[aria-hidden="true"].ia-cena')?.remove();
  expect(document.body.textContent).toBe(
    [pt.ia.rotulo, pt.ia.titulo, pt.ia.texto, pt.comecar].join(''),
  );
});

let observadores: { alvo: Element; avisar: (visivel: boolean) => void }[];
let preferencia: EventTarget & { matches: boolean };
let raiz: Root;

beforeEach(async () => {
  vi.useFakeTimers();
  observadores = [];
  preferencia = Object.assign(new EventTarget(), { matches: false });
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  vi.stubGlobal('matchMedia', () => preferencia);
  vi.stubGlobal(
    'IntersectionObserver',
    class {
      aoMudar: (entradas: object[]) => void;
      constructor(aoMudar: (entradas: object[]) => void) {
        this.aoMudar = aoMudar;
      }
      observe(alvo: Element) {
        const avisar = (isIntersecting: boolean) =>
          this.aoMudar([
            { isIntersecting, intersectionRect: new DOMRect(), boundingClientRect: new DOMRect() },
          ]);
        observadores.push({ alvo, avisar });
        this.disconnect = () => {
          observadores = observadores.filter((outro) => outro.avisar !== avisar);
        };
      }
      disconnect() {}
      takeRecords() {
        return [];
      }
    },
  );
  document.body.innerHTML = '<div></div>';
  raiz = createRoot(document.querySelector('div') ?? document.body);
  await act(async () => raiz.render(<Ia textos={pt} />));
  await act(interagir);
  // A página acalma: a rolagem que pediu o arquivo já passou.
  vi.advanceTimersByTime(200);
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

const cena = () => document.querySelector<HTMLElement>('.ia-cena') ?? document.body;
const estado = () => cena().dataset.cena;
/** O navegador avisa todos os que observam a cena ou uma parte dela. */
const porNaTela = (visivel: boolean) =>
  observadores.filter(({ alvo }) => cena().contains(alvo)).forEach(({ avisar }) => avisar(visivel));
/** A cena inteira chega à tela, com a rolagem calma. */
function chegar() {
  cena().getBoundingClientRect = () => new DOMRect(0, 0, 400, 400);
  porNaTela(true);
}

it('R-20: fora da tela, o lugar fica vago até a cena chegar', () => {
  expect(estado()).toBeUndefined();
  porNaTela(false);
  expect(estado()).toBe('espera');
});

it('R-20: a cena que já estava à vista fica pronta e não recomeça', () => {
  porNaTela(true);
  vi.advanceTimersByTime(DURACAO);
  expect(estado()).toBeUndefined();
});

it('R-20: ao chegar à tela, o bot procura e termina no encaixe', () => {
  porNaTela(false);
  chegar();
  expect(estado()).toBe('procura');
  vi.advanceTimersByTime(DURACAO - 100);
  expect(estado()).toBe('procura');
  vi.advanceTimersByTime(200);
  expect(estado()).toBe('encaixou');
});

it('R-20: o bot já começa no alto, sem passar um quadro no lugar vago', () => {
  porNaTela(false);
  chegar();
  expect(estado()).toBe('procura');
  // Nenhum quadro correu ainda. O jsdom não tem medidas: sobra a altura da queda.
  const bot = cena().querySelector<HTMLElement>('.bot');
  expect(bot?.style.getPropertyValue('--ia-y')).toBe(`${(-0.3 * innerHeight).toFixed(1)}px`);
});

it('R-21: com menos de 45% à vista, ela espera a rolagem parar por 1 s', () => {
  porNaTela(false);
  cena().getBoundingClientRect = () => new DOMRect(0, -240, 400, 400);
  porNaTela(true);
  vi.advanceTimersByTime(900);
  window.dispatchEvent(new Event('scroll'));
  vi.advanceTimersByTime(900);
  expect(estado()).toBe('espera');
  vi.advanceTimersByTime(100);
  expect(estado()).toBe('procura');
});

it('R-21: com só os blocos de cima à vista, sem o lugar vago, ela continua à espera', () => {
  porNaTela(false);
  cena().getBoundingClientRect = () => new DOMRect(0, innerHeight - 100, 400, 400);
  observadores.filter(({ alvo }) => alvo === cena()).forEach(({ avisar }) => avisar(true));
  vi.advanceTimersByTime(1100);
  expect(estado()).toBe('espera');
});

it('R-21: depois do encaixe, parar a rolagem de novo não repete a cena', () => {
  porNaTela(false);
  chegar();
  vi.advanceTimersByTime(DURACAO + 100);
  expect(estado()).toBe('encaixou');
  // Conta as mudanças: a cena que recomeça pode voltar ao mesmo estado num quadro só.
  const mudancas = new MutationObserver(() => {});
  mudancas.observe(cena(), { attributeFilter: ['data-cena'] });
  window.dispatchEvent(new Event('scroll'));
  vi.advanceTimersByTime(1100);
  expect(mudancas.takeRecords()).toHaveLength(0);
});

it('R-21: com 45% à vista, ela não espera a rolagem parar', () => {
  porNaTela(false);
  cena().getBoundingClientRect = () => new DOMRect(0, -220, 400, 400);
  porNaTela(true);
  expect(estado()).toBe('procura');
});

it('R-21: com a aba escondida, a contagem não corre', () => {
  porNaTela(false);
  porNaTela(true);
  const escondida = vi.spyOn(document, 'hidden', 'get').mockReturnValue(true);
  document.dispatchEvent(new Event('visibilitychange'));
  vi.advanceTimersByTime(5000);
  expect(estado()).toBe('espera');
  escondida.mockRestore();
  document.dispatchEvent(new Event('visibilitychange'));
  vi.advanceTimersByTime(1000);
  expect(estado()).toBe('procura');
});

it('R-20: a cena que sai da tela no meio fica pronta', () => {
  porNaTela(false);
  chegar();
  vi.advanceTimersByTime(1000);
  porNaTela(false);
  expect(estado()).toBeUndefined();
});

it('R-14: quem reduz o movimento no meio vê a cena pronta', () => {
  porNaTela(false);
  chegar();
  vi.advanceTimersByTime(1000);
  preferencia.matches = true;
  preferencia.dispatchEvent(new Event('change'));
  expect(estado()).toBeUndefined();
});

it('R-21: desmontar solta tudo e deixa a cena pronta', async () => {
  porNaTela(false);
  const antes = cena();
  await act(async () => raiz.unmount());
  expect(observadores).toEqual([]);
  expect(antes.dataset.cena).toBeUndefined();
});
