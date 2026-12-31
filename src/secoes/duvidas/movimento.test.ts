// @vitest-environment jsdom
// O bot que vai para a pergunta aberta e a resposta que sobe (R-21), com o relógio simulado.
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { ligarBot, noArco, subirPalavras } from './movimento';

let naTela: (visivel: boolean) => void;
/** Avisa que um bloco mudou de tamanho, se alguém ainda observa os blocos. */
let mudarTamanho: () => void;
let observados: Element[];
let preferencia: EventTarget & { matches: boolean };
let naLista: boolean;

beforeEach(() => {
  vi.useFakeTimers();
  preferencia = Object.assign(new EventTarget(), { matches: false });
  vi.stubGlobal('matchMedia', (pergunta: string) =>
    pergunta.includes('width') ? { matches: naLista } : preferencia,
  );
  naLista = false;
  vi.stubGlobal(
    'IntersectionObserver',
    class {
      constructor(aoMudar: (entradas: object[]) => void) {
        const caixa = { height: 1 };
        naTela = (isIntersecting) =>
          aoMudar([{ isIntersecting, intersectionRect: caixa, boundingClientRect: caixa }]);
      }
      observe() {}
      disconnect() {}
      takeRecords() {
        return [];
      }
    },
  );
  observados = [];
  vi.stubGlobal(
    'ResizeObserver',
    class {
      constructor(aoMudar: () => void) {
        mudarTamanho = () => {
          if (observados.length > 0) aoMudar();
        };
      }
      observe(elemento: Element) {
        observados.push(elemento);
      }
      disconnect() {
        observados = [];
      }
    },
  );
  document.body.innerHTML = `
    <div>
      <p class="duvida" data-aberta data-atual></p>
      <p class="duvida"></p>
      <span class="bot"><svg><path /><path /></svg></span>
    </div>`;
  const [primeira, segunda] = document.querySelectorAll('.duvida');
  medir(primeira, { offsetLeft: 0, offsetTop: 0, offsetWidth: 500, offsetHeight: 200 });
  medir(segunda, { offsetLeft: 600, offsetTop: 300, offsetWidth: 400, offsetHeight: 200 });
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

/** O jsdom não desenha: cada caixa recebe a medida que teria. */
function medir(elemento: Element | undefined, medidas: Record<string, number>) {
  for (const [nome, value] of Object.entries(medidas))
    Object.defineProperty(elemento, nome, { value, configurable: true });
}
const ligar = () => ligarBot(document.querySelector('div') ?? document.body);
function abrirSegunda() {
  const [primeira, segunda] = document.querySelectorAll('.duvida');
  primeira?.removeAttribute('data-aberta');
  primeira?.removeAttribute('data-atual');
  segunda?.setAttribute('data-aberta', '');
  segunda?.setAttribute('data-atual', '');
}
function lugar() {
  const estilo = document.querySelector<HTMLElement>('.bot')?.style;
  return [estilo?.getPropertyValue('--x'), estilo?.getPropertyValue('--y')];
}

it('R-06: o bot começa no canto da pergunta aberta', () => {
  ligar();
  expect(lugar()).toEqual(['452.0px', '184.0px']);
});

it('R-06: no celular, o bot fica mais perto do canto', () => {
  naLista = true;
  ligar();
  expect(lugar()).toEqual(['462.0px', '190.0px']);
});

it('R-06: na pergunta que fechou, o bot fica no meio da altura, no lugar do desenho', () => {
  naLista = true;
  document.querySelector('.duvida')?.removeAttribute('data-aberta');
  ligar();
  // Os pés, meio bot abaixo do meio do bloco de 200 px.
  expect(lugar()).toEqual(['467.0px', '123.0px']);
});

it('R-21: ao abrir outra, o bot sai do lugar e chega ao canto dela', () => {
  const bot = ligar();
  naTela(true);
  abrirSegunda();
  bot.irParaAtual();
  vi.advanceTimersByTime(280);
  expect(lugar()).not.toEqual(['452.0px', '184.0px']);
  expect(lugar()).not.toEqual(['952.0px', '484.0px']);
  vi.advanceTimersByTime(320);
  expect(lugar()).toEqual(['952.0px', '484.0px']);
});

it('R-14: com movimento reduzido, o bot já aparece na outra', () => {
  preferencia.matches = true;
  const bot = ligar();
  naTela(true);
  abrirSegunda();
  bot.irParaAtual();
  expect(lugar()).toEqual(['952.0px', '484.0px']);
});

it('R-15: quando um bloco muda de tamanho, o bot acompanha o canto, também sem movimento', () => {
  preferencia.matches = true;
  ligar();
  expect(observados).toEqual([...document.querySelectorAll('.duvida')]);
  medir(document.querySelector('.duvida') ?? undefined, { offsetWidth: 300 });
  mudarTamanho();
  expect(lugar()).toEqual(['252.0px', '184.0px']);
});

it('R-21: os blocos que mudam de tamanho no meio do pulo não o interrompem', () => {
  const bot = ligar();
  naTela(true);
  abrirSegunda();
  bot.irParaAtual();
  vi.advanceTimersByTime(280);
  const noMeio = lugar();
  mudarTamanho();
  expect(lugar()).toEqual(noMeio);
});

it('desligado, o bot não acompanha mais nada', () => {
  ligar().desligar();
  medir(document.querySelector('.duvida') ?? undefined, { offsetWidth: 300 });
  mudarTamanho();
  expect(lugar()).toEqual(['452.0px', '184.0px']);
});

it('R-21: no meio do caminho, o bot está no alto do pulo', () => {
  expect(noArco({ x: 0, y: 100 }, { x: 200, y: 100 }, 0.5)).toEqual({ x: 100, y: 54 });
});

/** Uma resposta na página, e as animações que o script pediu. */
function porResposta(texto: string) {
  const resposta = document.createElement('p');
  resposta.textContent = texto;
  document.body.append(resposta);
  const pedidas: { palavra: string | null; delay: unknown }[] = [];
  Object.assign(HTMLElement.prototype, {
    animate(this: HTMLElement, _: unknown, { delay }: KeyframeAnimationOptions) {
      pedidas.push({ palavra: this.textContent, delay });
      return { finished: new Promise(() => {}), cancel() {} };
    },
  });
  return { resposta, pedidas };
}

it('R-21: a resposta sobe palavra por palavra, sem mudar o texto', () => {
  const { resposta, pedidas } = porResposta('Seu, após o pagamento.');
  subirPalavras(resposta);
  expect(pedidas).toEqual([
    { palavra: 'Seu,', delay: 230 },
    { palavra: 'após', delay: 246 },
    { palavra: 'o', delay: 262 },
    { palavra: 'pagamento.', delay: 278 },
  ]);
  expect(resposta.textContent).toBe('Seu, após o pagamento.');
});

it('R-21: depois do movimento, a resposta volta a ser um texto só', () => {
  const { resposta } = porResposta('Seu, após o pagamento.');
  subirPalavras(resposta)();
  expect(resposta.innerHTML).toBe('Seu, após o pagamento.');
});

it('R-14: com movimento reduzido, a resposta não se move', () => {
  preferencia.matches = true;
  const { resposta, pedidas } = porResposta('Sim.');
  subirPalavras(resposta);
  expect(pedidas).toEqual([]);
});
