// @vitest-environment jsdom
// O botão do tema (R-18). O jsdom não tem startViewTransition, como os navegadores antigos: os testes
// da cor que se espalha põem um no lugar. Na tela, tests/tela/tema.spec.ts.
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { BotaoDeTema } from './BotaoDeTema';

/** O tema do aparelho, que pode mudar com a página aberta. */
class Aparelho extends EventTarget {
  matches = false;
  mudarPara(escuro: boolean) {
    this.matches = escuro;
    this.dispatchEvent(new Event('change'));
  }
}

let aparelho: Aparelho;
let raiz: Root;
beforeEach(async () => {
  aparelho = new Aparelho();
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  vi.stubGlobal('matchMedia', () => aparelho);
  delete document.documentElement.dataset.tema;
  document.body.innerHTML = '<div></div>';
  raiz = createRoot(document.querySelector('div') ?? document.body);
  // Dois, como no cabeçalho: o do celular e o do computador.
  await act(async () =>
    raiz.render(
      <>
        <BotaoDeTema nome="Tema escuro" />
        <BotaoDeTema nome="Tema escuro" />
      </>,
    ),
  );
});
afterEach(() => act(async () => raiz.unmount()));

const tocar = () => act(async () => document.querySelector('button')?.click());
const estados = () =>
  [...document.querySelectorAll('button')].map((botao) => botao.getAttribute('aria-pressed'));

it('R-18: sem escolha, o estado anunciado é o do claro, também com o aparelho no escuro', async () => {
  expect(estados()).toEqual(['false', 'false']);
  await act(async () => aparelho.mudarPara(true));
  expect(estados()).toEqual(['false', 'false']);
});

it('R-18: o toque troca o tema e o estado dos dois botões', async () => {
  await tocar();
  expect(document.documentElement.dataset.tema).toBe('escuro');
  expect(estados()).toEqual(['true', 'true']);
});

it('R-18: outro toque volta ao claro', async () => {
  await tocar();
  await tocar();
  expect(document.documentElement.dataset.tema).toBe('claro');
  expect(estados()).toEqual(['false', 'false']);
});

it('R-18: num aparelho no escuro, o primeiro toque também leva ao escuro', async () => {
  await act(async () => aparelho.mudarPara(true));
  await tocar();
  expect(document.documentElement.dataset.tema).toBe('escuro');
});

it('R-18: depois da escolha, o aparelho não muda mais o tema', async () => {
  await tocar();
  await act(async () => aparelho.mudarPara(true));
  await act(async () => aparelho.mudarPara(false));
  expect(estados()).toEqual(['true', 'true']);
});

it('R-18: a barra do navegador passa a ter a cor do tema escolhido', async () => {
  document.head.innerHTML = '<meta name="theme-color" content="white">';
  document.documentElement.style.setProperty('--papel', 'black');
  await tocar();
  expect(document.querySelector('meta')?.content).toBe('black');
  document.documentElement.removeAttribute('style');
  document.head.innerHTML = '';
});

describe('num navegador que sabe espalhar a cor', () => {
  interface Pedida {
    quadros: unknown;
    opcoes: KeyframeAnimationOptions;
  }
  let pedidas: Pedida[];

  /** Troca na hora, como o navegador, e diz se o movimento pôde começar. */
  function porTransicao(ready: () => Promise<void>) {
    Object.assign(document, {
      startViewTransition: (trocar: () => void) => {
        trocar();
        return { ready: ready() };
      },
    });
  }

  beforeEach(() => {
    pedidas = [];
    vi.stubGlobal('innerWidth', 400);
    vi.stubGlobal('innerHeight', 800);
    Object.assign(document.documentElement, {
      animate: (quadros: unknown, opcoes: KeyframeAnimationOptions) =>
        pedidas.push({ quadros, opcoes }),
    });
    // O meio do botão fica em (100, 400): o canto mais longe está a 300 px para o lado e 400 para baixo.
    vi.spyOn(HTMLButtonElement.prototype, 'getBoundingClientRect').mockReturnValue(
      new DOMRect(80, 380, 40, 40),
    );
  });
  afterEach(() => {
    Reflect.deleteProperty(document, 'startViewTransition');
    Reflect.deleteProperty(document.documentElement, 'animate');
    vi.restoreAllMocks();
  });

  it('R-21: a cor nova cresce do meio do botão até o canto mais longe', async () => {
    porTransicao(() => Promise.resolve());
    await tocar();
    expect(document.documentElement.dataset.tema).toBe('escuro');
    expect(pedidas).toEqual([
      {
        quadros: { clipPath: ['circle(0 at 100px 400px)', 'circle(500px at 100px 400px)'] },
        // O tempo e a curva do protótipo.
        opcoes: {
          duration: 560,
          easing: 'cubic-bezier(0.6, 0, 0.15, 1)',
          pseudoElement: '::view-transition-new(root)',
        },
      },
    ]);
  });

  it('R-18: se o movimento não puder começar, o tema troca do mesmo jeito', async () => {
    porTransicao(() => Promise.reject(new DOMException('aba escondida', 'InvalidStateError')));
    await tocar();
    expect(estados()).toEqual(['true', 'true']);
    expect(pedidas).toEqual([]);
  });

  it('R-14: com movimento reduzido, o tema troca sem espalhar a cor', async () => {
    porTransicao(() => Promise.resolve());
    // O aparelho falso responde sim a qualquer pergunta: aqui, a do movimento reduzido.
    aparelho.matches = true;
    await tocar();
    expect(document.documentElement.dataset.tema).toBe('escuro');
    expect(pedidas).toEqual([]);
  });
});
