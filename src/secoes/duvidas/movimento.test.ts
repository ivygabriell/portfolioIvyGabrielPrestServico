// @vitest-environment jsdom
// O bot que vai para a pergunta aberta e a resposta que sobe (R-21), com o relógio simulado.
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { blocosEmSequencia } from '../../movimento/entrada';
import { ligarBot, noArco, subirPalavras } from './movimento';

let naTela: (visivel: boolean) => void;
/** Avisa que um bloco mudou de tamanho, se alguém ainda observa os blocos. */
let mudarTamanho: () => void;
let observados: Element[];
let preferencia: EventTarget & { matches: boolean };

beforeEach(() => {
  vi.useFakeTimers();
  preferencia = Object.assign(new EventTarget(), { matches: false });
  vi.stubGlobal('matchMedia', () => preferencia);
  vi.stubGlobal('innerWidth', 1280);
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
      <p class="duvida" data-aberta></p>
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
  segunda?.setAttribute('data-aberta', '');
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
  vi.stubGlobal('innerWidth', 360);
  ligar();
  expect(lugar()).toEqual(['462.0px', '190.0px']);
});

it('R-21: ao abrir outra, o bot sai do lugar e chega ao canto dela', () => {
  const bot = ligar();
  naTela(true);
  abrirSegunda();
  bot.irParaAberta();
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
  bot.irParaAberta();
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
  bot.irParaAberta();
  vi.advanceTimersByTime(280);
  const noMeio = lugar();
  mudarTamanho();
  expect(lugar()).toEqual(noMeio);
});

/** A segunda pergunta é tocada e, com a primeira fechando, sobe 150 px na página. */
function tocarNaQueSobe() {
  const rolar = vi.fn();
  vi.stubGlobal('scrollBy', rolar);
  const bot = ligar();
  const segunda = document.querySelectorAll<HTMLElement>('.duvida')[1] ?? document.body;
  bot.segurar(segunda);
  abrirSegunda();
  return {
    rolar,
    subir() {
      medir(segunda, { offsetTop: 150 });
      mudarTamanho();
    },
  };
}

it('R-12: no celular, a página acompanha a pergunta tocada, que não sai do lugar', () => {
  vi.stubGlobal('innerWidth', 360);
  const { rolar, subir } = tocarNaQueSobe();
  subir();
  expect(rolar.mock.calls).toEqual([[{ top: -150, behavior: 'instant' }]]);
});

it('R-12: se a pessoa rola durante a abertura, a página não a puxa de volta', () => {
  vi.stubGlobal('innerWidth', 360);
  const { rolar, subir } = tocarNaQueSobe();
  window.dispatchEvent(new Event('touchmove'));
  subir();
  expect(rolar).not.toHaveBeenCalled();
});

it('R-12: depois da abertura, um bloco que muda de tamanho não rola a página', () => {
  vi.stubGlobal('innerWidth', 360);
  const { rolar, subir } = tocarNaQueSobe();
  vi.advanceTimersByTime(1000);
  subir();
  expect(rolar).not.toHaveBeenCalled();
});

it('R-12: no computador, a página não rola', () => {
  const { rolar, subir } = tocarNaQueSobe();
  subir();
  expect(rolar).not.toHaveBeenCalled();
});

/** Uma fileira dentro do quadro, com a entrada de verdade e animações que acabam quando o teste manda. */
function porFileira() {
  const fileira = document.createElement('ul');
  fileira.innerHTML = '<li></li><li></li>';
  document.querySelector('div')?.append(fileira);
  const acabar: (() => void)[] = [];
  for (const bloco of fileira.children) {
    const animacoes: object[] = [];
    Object.assign(bloco, {
      getAnimations: () => animacoes,
      animate() {
        const { promise, resolve, reject } = Promise.withResolvers<void>();
        const animacao = { finished: promise, cancel: () => reject(new Error('cancelada')) };
        animacoes.push(animacao);
        acabar.push(resolve);
        return animacao;
      },
    });
  }
  const desligar = blocosEmSequencia(fileira);
  const chegar = naTela;
  return {
    async entrar() {
      chegar(false);
      chegar(true);
      await vi.advanceTimersByTimeAsync(0);
    },
    async acabar() {
      acabar.forEach((acaba) => acaba());
      await vi.advanceTimersByTimeAsync(0);
    },
    async interromper() {
      desligar();
      await vi.advanceTimersByTimeAsync(0);
    },
  };
}
const ancora = () =>
  document.querySelector<HTMLElement>('div')?.style.getPropertyValue('overflow-anchor');

it('R-14: o navegador só deixa de segurar a rolagem pelos blocos enquanto eles entram', async () => {
  ligar();
  const fileira = porFileira();
  expect(ancora()).toBe('');
  await fileira.entrar();
  expect(ancora()).toBe('none');
  await fileira.acabar();
  expect(ancora()).toBe('');
});

it('R-14: com duas fileiras entrando, a âncora só volta quando a última acaba', async () => {
  ligar();
  const [uma, outra] = [porFileira(), porFileira()];
  await uma.entrar();
  await outra.entrar();
  await uma.acabar();
  expect(ancora()).toBe('none');
  await outra.acabar();
  expect(ancora()).toBe('');
});

it('R-14: se a entrada é interrompida, a âncora volta', async () => {
  ligar();
  const fileira = porFileira();
  await fileira.entrar();
  expect(ancora()).toBe('none');
  await fileira.interromper();
  expect(ancora()).toBe('');
});

it('R-14: se a pessoa reduz o movimento no meio da entrada, a âncora volta', async () => {
  ligar();
  const fileira = porFileira();
  await fileira.entrar();
  expect(ancora()).toBe('none');
  preferencia.matches = true;
  preferencia.dispatchEvent(new Event('change'));
  await vi.advanceTimersByTimeAsync(0);
  expect(ancora()).toBe('');
});

it('R-14: desligado no meio da entrada, a âncora volta', async () => {
  const bot = ligar();
  const fileira = porFileira();
  await fileira.entrar();
  expect(ancora()).toBe('none');
  bot.desligar();
  expect(ancora()).toBe('');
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
