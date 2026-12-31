// @vitest-environment jsdom
// O lugar e o foco da pessoa quando o tablet gira com vários itens abertos (R-08, R-12, R-14). A medida no
// navegador está em tests/tela/girar.spec.ts.
import { act, useRef } from 'react';
import { createRoot, hydrateRoot, type Root } from 'react-dom/client';
import { renderToString } from 'react-dom/server';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { useAbertas } from './abertas';
import { useSegurar } from './segurar';

let tela: EventTarget & { matches: boolean };
let raiz: Root;
/** O que se anima na lista, pelo nome no estilo. */
let trocando: string | undefined;
let rolagens: number[];
/** O alto da seção e o de cada título, em relação ao da tela. */
let altoDaSecao: number;
let altoDoTitulo: number;

function Lista() {
  const { atual, umPorVez, estaAberta, tocar } = useAbertas();
  const lista = useRef<HTMLUListElement>(null);
  const pagina = useSegurar(lista, umPorVez);
  return (
    <section>
      <ul ref={lista}>
        {[0, 1, 2].map((i) => (
          <li key={i} data-atual={i === atual || undefined}>
            <h3>
              <button
                aria-expanded={estaAberta(i)}
                onClick={() => {
                  tocar(i);
                  pagina.current?.deixarParada();
                }}
              >
                Título {i}
              </button>
            </h3>
            <a href="#acao">Ação {i}</a>
          </li>
        ))}
      </ul>
    </section>
  );
}
const titulo = (i: number) => document.querySelectorAll('button')[i];
const acao = (i: number) => document.querySelectorAll('a')[i];
const rolar = () => dispatchEvent(new Event('scroll'));
const andar = (ms: number) => act(async () => vi.advanceTimersByTime(ms));
const girar = (emPe: boolean) =>
  act(async () => {
    tela.matches = emPe;
    tela.dispatchEvent(new Event('change'));
  });

beforeEach(async () => {
  vi.useFakeTimers();
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  tela = Object.assign(new EventTarget(), { matches: true });
  vi.stubGlobal('matchMedia', () => tela);
  rolagens = [];
  vi.stubGlobal('scrollBy', ({ top }: { top: number }) => rolagens.push(top));
  trocando = undefined;
  Element.prototype.getAnimations = () =>
    trocando ? [{ transitionProperty: trocando } as CSSTransition] : [];
  altoDaSecao = -500;
  altoDoTitulo = -300;
  vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function (this: Element) {
    return this.matches('section')
      ? new DOMRect(0, altoDaSecao, 100, 3000)
      : new DOMRect(0, altoDoTitulo, 100, 40);
  });
  document.body.innerHTML = '';
  raiz = createRoot(document.body.appendChild(document.createElement('div')));
  await act(async () => raiz.render(<Lista />));
  await act(async () => titulo(1)?.click());
});
afterEach(async () => {
  await act(async () => raiz.unmount());
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

it('R-08, R-12: quem estava na seção vai para o item que ficou aberto', async () => {
  await girar(false);
  expect(rolagens).toEqual([-370]);
});

it.each(['grid-template-rows', 'flex-grow', '--parte', 'padding-top'])(
  'R-08, R-12: enquanto o %s dos itens muda, a página acompanha o que ficou aberto, e só até aí',
  async (propriedade) => {
    trocando = propriedade;
    await girar(false);
    altoDoTitulo = 170;
    trocando = undefined;
    await andar(17);
    await andar(500);
    expect(rolagens).toEqual([-370, 100]);
  },
);

it('R-08, R-12: quem rola no meio da troca não é puxado de volta', async () => {
  trocando = 'flex-grow';
  await girar(false);
  dispatchEvent(new Event('wheel'));
  await andar(500);
  expect(rolagens).toEqual([-370]);
});

it('R-08, R-12: quem saiu da seção antes de girar fica onde está', async () => {
  altoDaSecao = 900;
  rolar();
  await girar(false);
  expect(rolagens).toEqual([]);
});

it('R-08, R-12: a rolagem que vem com a tela já deitada não apaga onde a pessoa estava', async () => {
  tela.matches = false;
  altoDaSecao = 900;
  rolar();
  await girar(false);
  expect(rolagens).toEqual([-370]);
});

it('R-08, R-12: na volta, quem continua na seção também vai para o item que ficou aberto', async () => {
  await girar(false);
  rolagens = [];
  await girar(true);
  expect(rolagens).toEqual([-370]);
});

it('R-08, R-12: a página que abre já rolada, no computador, fica onde está', async () => {
  await act(async () => raiz.unmount());
  tela.matches = false;
  const lugar = document.body.appendChild(document.createElement('div'));
  lugar.innerHTML = renderToString(<Lista />);
  await act(async () => (raiz = hydrateRoot(lugar, <Lista />)));
  expect(titulo(0)?.getAttribute('aria-expanded')).toBe('true');
  expect(rolagens).toEqual([]);
});

it('R-08, R-12: quem gira de novo, já fora da seção, fica onde está', async () => {
  await girar(false);
  altoDaSecao = 900;
  await girar(true);
  rolagens = [];
  await girar(false);
  expect(rolagens).toEqual([]);
});

it('R-08, R-12: na lista, o navegador não segura a página por conta própria enquanto o item abre', async () => {
  const { style } = document.documentElement;
  await andar(17);
  expect(style.getPropertyValue('overflow-anchor')).toBe('');
  trocando = 'grid-template-rows';
  await act(async () => titulo(2)?.click());
  await andar(500);
  expect(style.getPropertyValue('overflow-anchor')).toBe('none');
  trocando = undefined;
  await andar(17);
  expect(style.getPropertyValue('overflow-anchor')).toBe('');
});

it('R-14: o foco num item que fecha vai para o título dele', async () => {
  acao(0)?.focus();
  await girar(false);
  expect(document.activeElement).toBe(titulo(0));
});

it('R-14: o foco no item que fica aberto continua onde estava', async () => {
  acao(1)?.focus();
  await girar(false);
  expect(document.activeElement).toBe(acao(1));
});
