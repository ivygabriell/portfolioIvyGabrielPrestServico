// @vitest-environment jsdom
// O laço e a interação dos bots (R-06, R-14), com o relógio simulado. O jsdom não tem observador
// de tela nem preferência de movimento: os dois são trocados aqui. O navegador de verdade está em
// tests/tela/bot.spec.ts.
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { Bot } from '../componentes/Bot';
import { animarBots, type Movimento } from './bots';
import { mirar, olho } from './contas';

const ABERTO = olho(-1, mirar(0, 0));
let observadores: ((visivel: boolean) => void)[];
/** O que o navegador já mediu e ainda não entregou ao observador do laço. */
let naFila: { isIntersecting: boolean }[];
let preferencia: EventTarget & { matches: boolean };
let pedidos: () => number;

beforeEach(() => {
  vi.useFakeTimers();
  const pedir = vi.spyOn(window, 'requestAnimationFrame');
  pedidos = () => pedir.mock.calls.length;
  observadores = [];
  naFila = [];
  vi.stubGlobal(
    'IntersectionObserver',
    class {
      avisar: (visivel: boolean) => void;
      constructor(aoMudar: (entradas: { isIntersecting: boolean }[]) => void) {
        this.avisar = (visivel) => aoMudar([{ isIntersecting: visivel }]);
      }
      observe() {
        observadores.push(this.avisar);
      }
      takeRecords() {
        return naFila.splice(0);
      }
      disconnect() {
        observadores = observadores.filter((avisar) => avisar !== this.avisar);
      }
    },
  );
  preferencia = Object.assign(new EventTarget(), { matches: false });
  vi.stubGlobal('matchMedia', () => preferencia);
  document.body.innerHTML = renderToStaticMarkup(
    <div>
      <Bot cor="tinta" />
      <Bot cor="verde" />
    </div>,
  );
});

afterEach(() => {
  esconderAba(false);
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

const passar = (ms: number) => vi.advanceTimersByTime(ms);
const bot = () => document.querySelector<HTMLElement>('.bot') ?? document.body;
const olhoEsquerdo = () => bot().querySelector('path')?.getAttribute('d');
const medida = (nome: string) => Number(bot().style.getPropertyValue(nome));
const altura = () => medida('--altura');
const porNaTela = (visivel: boolean) => observadores.forEach((avisar) => avisar(visivel));
const mexer = (evento = 'keydown') => window.dispatchEvent(new Event(evento));
const apontar = (clientX: number, clientY: number) =>
  window.dispatchEvent(new MouseEvent('pointermove', { clientX, clientY }));

function esconderAba(escondida: boolean) {
  Object.defineProperty(document, 'hidden', { value: escondida, configurable: true });
  document.dispatchEvent(new Event('visibilitychange'));
}
function preferirReduzido(matches: boolean) {
  preferencia.matches = matches;
  preferencia.dispatchEvent(new Event('change'));
}
/** Quantos quadros são pedidos em um segundo. Parado é nenhum. */
function quadrosEmUmSegundo() {
  const antes = pedidos();
  passar(1000);
  return pedidos() - antes;
}
/** Liga os bots, já na tela. Com o acaso em 0, a primeira piscada vem em 1 s. */
function ligar(opcoes: Parameters<typeof animarBots>[1] = {}) {
  const ligados = animarBots(document.querySelector('div') ?? document.body, {
    acaso: () => 0,
    ...opcoes,
  });
  porNaTela(true);
  return ligados;
}

it('R-06: na tela, o bot pisca', () => {
  ligar();
  passar(900);
  expect(olhoEsquerdo()).toBe(ABERTO);
  passar(180);
  expect(olhoEsquerdo()).not.toBe(ABERTO);
});

it('R-06: vários bots na mesma cena usam um laço só', () => {
  ligar();
  // O relógio simulado dá um quadro a cada 16 ms.
  expect(quadrosEmUmSegundo()).toBeLessThanOrEqual(63);
});

it('R-06: fora da tela, nenhum quadro é pedido, nem quando a pessoa mexe', () => {
  ligar();
  passar(100);
  porNaTela(false);
  mexer();
  expect(quadrosEmUmSegundo()).toBe(0);
  porNaTela(true);
  expect(quadrosEmUmSegundo()).toBeGreaterThan(50);
});

it('R-06: com a aba escondida, nenhum quadro é pedido, nem quando a pessoa mexe', () => {
  ligar();
  passar(100);
  esconderAba(true);
  mexer();
  expect(quadrosEmUmSegundo()).toBe(0);
  esconderAba(false);
  expect(quadrosEmUmSegundo()).toBeGreaterThan(50);
});

it('R-06: sem interação, o laço para em 5 s, de olhos abertos, mesmo no meio de uma piscada', () => {
  // Com este sorteio, a segunda piscada vai de 4,92 a 5,08 s.
  ligar({ acaso: () => 0.377 });
  passar(4980);
  expect(olhoEsquerdo()).not.toBe(ABERTO);
  expect(quadrosEmUmSegundo()).toBeLessThanOrEqual(3);
  expect(olhoEsquerdo()).toBe(ABERTO);
  expect(quadrosEmUmSegundo()).toBe(0);
});

it.each(['pointermove', 'pointerdown', 'scroll', 'keydown'])(
  'R-06: parado, ele volta com %s, por mais 5 s',
  (evento) => {
    ligar();
    passar(6000);
    mexer(evento);
    passar(3900);
    expect(quadrosEmUmSegundo()).toBeGreaterThan(50);
    passar(200);
    expect(quadrosEmUmSegundo()).toBe(0);
  },
);

it('R-06: um toque faz o bot pular e voltar ao chão, e só ele', () => {
  ligar();
  passar(100);
  bot().click();
  passar(250);
  expect(altura()).toBeGreaterThan(45);
  expect(
    document.querySelector<HTMLElement>('.bot-verde')?.style.getPropertyValue('--altura'),
  ).toBe('0.0');
  passar(400);
  expect(altura()).toBe(0);
});

it('R-06: o toque usa a força que a seção escolhe', () => {
  ligar({ salto: () => 230 });
  bot().click();
  passar(140);
  expect(altura()).toBeGreaterThan(12);
  expect(altura()).toBeLessThan(18);
});

it('R-06: ele estica ao subir e achata ao cair', () => {
  ligar();
  bot().click();
  passar(64);
  expect(medida('--alto')).toBeGreaterThan(1.05);
  expect(medida('--largo')).toBeLessThan(0.97);
  passar(464);
  expect(medida('--alto')).toBeLessThan(0.9);
  expect(medida('--largo')).toBeGreaterThan(1.05);
});

it('R-06: um quadro que atrasa 1 s no meio do pulo não derruba o bot', () => {
  let quadro: FrameRequestCallback = () => {};
  vi.mocked(requestAnimationFrame).mockImplementation((pedido) => {
    quadro = pedido;
    return 1;
  });
  ligar();
  bot().click();
  const inicio = performance.now();
  quadro(inicio + 16);
  quadro(inicio + 1016);
  expect(altura()).toBeGreaterThan(10);
});

it('R-06: outro toque no ar não muda o pulo', () => {
  ligar();
  bot().click();
  passar(250);
  bot().click();
  passar(350);
  expect(altura()).toBe(0);
});

it('R-06: a seção pode fazer o bot parado pular, na altura dela; ele cai e para, sem piscar', () => {
  const { bots } = ligar();
  passar(6000);
  bots[0]?.pular(230);
  passar(140);
  expect(altura()).toBeGreaterThan(12);
  expect(altura()).toBeLessThan(18);
  passar(1500);
  expect(altura()).toBe(0);
  expect(olhoEsquerdo()).toBe(ABERTO);
  expect(quadrosEmUmSegundo()).toBe(0);
});

it('R-06: passados os 5 s, ele termina o pulo mais alto antes de parar', () => {
  const { bots } = ligar();
  passar(6000);
  bots[0]?.pular(560);
  passar(630);
  expect(altura()).toBeGreaterThan(5);
  passar(1000);
  expect(altura()).toBe(0);
  expect(quadrosEmUmSegundo()).toBe(0);
});

it('R-06: passados os 5 s, ele não pisca nem se ainda estiver no ar', () => {
  // A segunda piscada seria de 4,92 a 5,08 s, e o pulo vai até 5,4 s.
  const { bots } = ligar({ acaso: () => 0.377 });
  passar(4900);
  bots[0]?.pular();
  passar(140);
  expect(altura()).toBeGreaterThan(0);
  expect(olhoEsquerdo()).toBe(ABERTO);
});

it('R-06: se a cena sai da tela no meio da piscada, os olhos ficam abertos', () => {
  ligar();
  passar(1080);
  expect(olhoEsquerdo()).not.toBe(ABERTO);
  porNaTela(false);
  expect(olhoEsquerdo()).toBe(ABERTO);
});

it('R-06: se a cena sai da tela no meio do pulo, o bot fica no chão', () => {
  ligar();
  bot().click();
  passar(200);
  expect(altura()).toBeGreaterThan(0);
  porNaTela(false);
  expect(altura()).toBe(0);
});

it('R-06: os olhos seguem o ponteiro e depois voltam ao alvo da seção', () => {
  ligar({ olha: () => ({ x: -240, y: 0 }), acaso: () => 1 });
  apontar(240, 100);
  passar(1500);
  expect(olhoEsquerdo()).toBe(olho(-1, mirar(240, 100)));
  passar(2900);
  expect(olhoEsquerdo()).toBe(olho(-1, mirar(-240, 0)));
});

it.each([
  ['sair da tela', () => porNaTela(false)],
  ['esconder a aba', () => esconderAba(true)],
  ['reduzir o movimento', () => preferirReduzido(true)],
])('R-06, R-14: ao %s, o bot volta a olhar para a frente', (_, parar) => {
  ligar();
  apontar(240, 100);
  passar(500);
  expect(olhoEsquerdo()).not.toBe(ABERTO);
  parar();
  expect(olhoEsquerdo()).toBe(ABERTO);
});

it('R-06: na parada de 5 s, à vista, o olhar fica onde estava, sem tranco', () => {
  ligar({ olha: () => ({ x: -240, y: 0 }) });
  passar(6000);
  expect(quadrosEmUmSegundo()).toBe(0);
  expect(olhoEsquerdo()).toBe(olho(-1, mirar(-240, 0)));
});

it('R-14: com movimento reduzido, nenhum quadro é pedido e o toque não faz pular', () => {
  preferencia.matches = true;
  ligar();
  bot().click();
  mexer();
  expect(quadrosEmUmSegundo()).toBe(0);
  expect(altura()).toBe(0);
  expect(olhoEsquerdo()).toBe(ABERTO);
});

it('R-14: a preferência que muda com a página aberta para o bot no chão, e a volta o religa', () => {
  ligar();
  bot().click();
  passar(200);
  preferirReduzido(true);
  expect(altura()).toBe(0);
  mexer();
  expect(quadrosEmUmSegundo()).toBe(0);
  preferirReduzido(false);
  expect(quadrosEmUmSegundo()).toBeGreaterThan(50);
});

it('R-06: ao desmontar, não sobra ouvinte, observador nem quadro', () => {
  // No jsdom, o addEventListener solto é o da janela, e não passa pelo protótipo.
  const ouvir = [window, EventTarget.prototype].map((onde) => vi.spyOn(onde, 'addEventListener'));
  const { desligar } = ligar();
  passar(100);
  const ligados = ouvir.flatMap(({ mock }) => mock.calls);
  desligar();
  const vivos = ligados.filter(([, , opcoes]) => {
    const sinal = typeof opcoes === 'object' ? opcoes?.signal : undefined;
    return !sinal?.aborted;
  });
  expect(ligados.map(([nome]) => nome)).toContain('pointermove');
  expect(vivos).toEqual([]);
  expect(observadores).toEqual([]);
  bot().click();
  mexer();
  expect(quadrosEmUmSegundo()).toBe(0);
});

it('R-06: depois de desligar, pular não religa o laço', () => {
  const { bots, desligar } = ligar();
  passar(100);
  desligar();
  bots[0]?.pular();
  expect(quadrosEmUmSegundo()).toBe(0);
  expect(altura()).toBe(0);
});

it('R-06: desligar no meio de um quadro não pede outro', () => {
  const ligados = ligar({
    olha: () => {
      ligados.desligar();
      return { x: 240, y: 0 };
    },
  });
  expect(quadrosEmUmSegundo()).toBe(0);
  expect(olhoEsquerdo()).toBe(ABERTO);
});

it('R-06: ligar de novo depois de desligar volta ao normal, com um laço só', () => {
  ligar().desligar();
  ligar();
  bot().click();
  passar(250);
  expect(altura()).toBeGreaterThan(45);
  const quadros = quadrosEmUmSegundo();
  expect(quadros).toBeGreaterThan(50);
  expect(quadros).toBeLessThanOrEqual(63);
});

/** O movimento de uma seção que leva o bot de 0 a 100 px num tempo, como fazem Serviços e Dúvidas. */
function caminhar(ms: number, aoChegar = () => {}) {
  let inicio: number | undefined;
  const por = (x: number) => bot().style.setProperty('--x', `${x}px`);
  const movimento: Movimento = {
    avancar(_dt, agora) {
      if (inicio === undefined) return false;
      const parte = Math.min(1, (agora - inicio) / ms);
      por(parte * 100);
      if (parte < 1) return true;
      inicio = undefined;
      aoChegar();
      return false;
    },
    terminar() {
      inicio = undefined;
      por(100);
    },
  };
  const partir = () => {
    inicio = performance.now();
  };
  return { movimento, partir };
}
const lugar = () => parseFloat(bot().style.getPropertyValue('--x'));

it('R-06: o bot amassa sem sair do chão e volta à forma', () => {
  const { bots } = ligar();
  passar(6000);
  bots[0]?.amassar(5);
  passar(64);
  expect(medida('--alto')).toBeLessThan(0.95);
  expect(altura()).toBe(0);
  passar(1500);
  expect(medida('--alto')).toBe(1);
  expect(quadrosEmUmSegundo()).toBe(0);
});

it('R-06: com força negativa, o bot estica', () => {
  const { bots } = ligar();
  bots[0]?.amassar(-3);
  passar(64);
  expect(medida('--alto')).toBeGreaterThan(1.05);
  expect(altura()).toBe(0);
});

it('R-14: com movimento reduzido, amassar não muda o bot', () => {
  preferencia.matches = true;
  const { bots } = ligar();
  bots[0]?.amassar(5);
  // A volta da preferência mostraria a força que tivesse ficado guardada.
  preferirReduzido(false);
  passar(64);
  expect(medida('--alto')).toBe(1);
});

it('R-06: o movimento da seção é chamado uma vez por quadro, com o tempo passado e o relógio', () => {
  const chamadas: [number, number][] = [];
  ligar({
    movimento: {
      avancar: (dt, agora) => {
        chamadas.push([dt, agora]);
        return false;
      },
      terminar: () => {},
    },
  });
  const inicio = performance.now();
  passar(48);
  expect(chamadas.map(([, agora]) => agora - inicio)).toEqual([16, 32, 48]);
  expect(chamadas.map(([dt]) => dt)).toEqual([0.016, 0.016, 0.016]);
});

it('R-06: parado, o laço acorda sem interação, leva o movimento até o fim e para', () => {
  const { movimento, partir } = caminhar(2000);
  const { acordar } = ligar({ movimento });
  passar(6000);
  partir();
  acordar();
  passar(1000);
  expect(lugar()).toBeGreaterThan(45);
  expect(lugar()).toBeLessThan(55);
  passar(1100);
  expect(lugar()).toBe(100);
  expect(quadrosEmUmSegundo()).toBe(0);
});

it('R-06: acordar não conta como interação: o bot não volta a piscar', () => {
  const { movimento, partir } = caminhar(3000);
  const { acordar } = ligar({ movimento });
  passar(6000);
  partir();
  acordar();
  const desenhos = Array.from({ length: 30 }, () => {
    passar(100);
    return olhoEsquerdo();
  });
  expect(new Set(desenhos)).toEqual(new Set([ABERTO]));
});

it('R-06: o amassado pedido no último quadro do movimento ainda acontece', () => {
  const { movimento, partir } = caminhar(200, () => bots[0]?.amassar(5));
  const { bots, acordar } = ligar({ movimento });
  passar(6000);
  partir();
  acordar();
  passar(260);
  expect(lugar()).toBe(100);
  expect(medida('--alto')).toBeLessThan(0.95);
});

it.each([
  ['sair da tela', () => porNaTela(false)],
  ['esconder a aba', () => esconderAba(true)],
  ['reduzir o movimento', () => preferirReduzido(true)],
])('R-06, R-14: ao %s no meio do caminho, o movimento vai direto ao fim', (_, parar) => {
  const { movimento, partir } = caminhar(2000);
  const { acordar } = ligar({ movimento });
  partir();
  acordar();
  passar(500);
  expect(lugar()).toBeLessThan(50);
  parar();
  expect(lugar()).toBe(100);
  expect(quadrosEmUmSegundo()).toBe(0);
});

it.each([
  ['fora da tela', () => porNaTela(false)],
  ['com a aba escondida', () => esconderAba(true)],
  ['com movimento reduzido', () => preferirReduzido(true)],
])('R-06, R-14: %s, acordar leva o movimento direto ao fim, sem quadro', (_, parar) => {
  const { movimento, partir } = caminhar(2000);
  const { acordar } = ligar({ movimento });
  parar();
  partir();
  acordar();
  expect(lugar()).toBe(100);
  expect(quadrosEmUmSegundo()).toBe(0);
});

it('R-06: a cena que ainda não apareceu não termina o movimento que não começou', () => {
  const { movimento } = caminhar(2000);
  ligar({ movimento });
  porNaTela(false);
  expect(lugar()).toBeNaN();
});

it('R-06: o movimento que já acabou não termina de novo quando a cena sai da tela', () => {
  const { movimento, partir } = caminhar(200);
  const { acordar } = ligar({ movimento });
  partir();
  acordar();
  passar(300);
  bot().style.setProperty('--x', '7px');
  porNaTela(false);
  expect(lugar()).toBe(7);
});

it('R-06: o movimento interrompido termina uma vez só, mesmo com outra parada depois', () => {
  const { movimento, partir } = caminhar(2000);
  const { acordar } = ligar({ movimento });
  partir();
  acordar();
  passar(500);
  porNaTela(false);
  bot().style.setProperty('--x', '7px');
  esconderAba(true);
  expect(lugar()).toBe(7);
});

it('R-06: acordado antes de saber se a cena está na tela, o movimento espera e acontece', () => {
  const { movimento, partir } = caminhar(1000);
  const { acordar } = animarBots(document.body, { movimento });
  partir();
  acordar();
  expect(lugar()).toBeNaN();
  porNaTela(true);
  passar(500);
  expect(lugar()).toBeGreaterThan(40);
  expect(lugar()).toBeLessThan(60);
});

it('R-06: acordado pelo observador da seção, antes do aviso ao laço, o movimento acontece', () => {
  const { movimento, partir } = caminhar(1000);
  const { acordar } = ligar({ movimento });
  porNaTela(false);
  naFila = [{ isIntersecting: true }];
  partir();
  acordar();
  expect(lugar()).toBeNaN();
  passar(500);
  expect(lugar()).toBeGreaterThan(40);
  expect(lugar()).toBeLessThan(60);
});

it('R-06: acordado quando a cena acaba de sair, antes do aviso ao laço, vai direto ao fim', () => {
  const { movimento, partir } = caminhar(1000);
  const { acordar } = ligar({ movimento });
  naFila = [{ isIntersecting: false }];
  partir();
  acordar();
  expect(lugar()).toBe(100);
  expect(quadrosEmUmSegundo()).toBe(0);
});

it('R-06: o bot pula enquanto a seção o move', () => {
  const { movimento, partir } = caminhar(2000);
  const { bots, acordar } = ligar({ movimento });
  partir();
  acordar();
  bots[0]?.pular();
  passar(250);
  expect(lugar()).toBeLessThan(50);
  expect(altura()).toBeGreaterThan(45);
});

it('R-06: acordado antes da primeira resposta, que é fora da tela, o movimento vai direto ao fim', () => {
  const { movimento, partir } = caminhar(1000);
  const { acordar } = animarBots(document.body, { movimento });
  partir();
  acordar();
  porNaTela(false);
  expect(lugar()).toBe(100);
});

it('R-06: desligado antes da primeira resposta do observador, o movimento vai direto ao fim', () => {
  const { movimento, partir } = caminhar(1000);
  const { acordar, desligar } = animarBots(document.body, { movimento });
  partir();
  acordar();
  desligar();
  expect(lugar()).toBe(100);
});

it('R-06: o movimento que começou sem acordar, com o laço rodando, também vai direto ao fim', () => {
  const { movimento, partir } = caminhar(2000);
  ligar({ movimento });
  passar(100);
  partir();
  passar(500);
  expect(lugar()).toBeLessThan(50);
  porNaTela(false);
  expect(lugar()).toBe(100);
});

it.each([
  ['com acordar', true],
  ['sem acordar', false],
])(
  'R-06: começado %s e desligado no próprio passo, o movimento termina uma vez só',
  (_, acorda) => {
    let terminos = 0;
    const ligados = ligar({
      movimento: {
        avancar() {
          ligados.desligar();
          return true;
        },
        terminar() {
          terminos += 1;
        },
      },
    });
    if (acorda) ligados.acordar();
    passar(100);
    expect(terminos).toBe(1);
  },
);

it('R-06: desligar no meio do caminho leva o movimento ao fim, e acordar não faz mais nada', () => {
  const { movimento, partir } = caminhar(2000);
  const { acordar, desligar } = ligar({ movimento });
  partir();
  acordar();
  passar(500);
  desligar();
  expect(lugar()).toBe(100);
  bot().style.setProperty('--x', '7px');
  acordar();
  expect(lugar()).toBe(7);
  expect(quadrosEmUmSegundo()).toBe(0);
});
