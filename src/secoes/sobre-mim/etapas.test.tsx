// @vitest-environment jsdom
// As quatro etapas e a passagem automática (R-11), com o relógio simulado. O jsdom não mede nem tem
// observador de tela, animação ou preferência de movimento: são trocados aqui. O navegador de verdade
// está em tests/tela/sobre-mim.spec.ts.
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { interagir } from '../../movimento/interagir';
import { ouvirPagina } from '../../som/ouvinte';
import { pt } from '../../textos/pt';
import { SobreMim } from './SobreMim';

const ALTURA_DA_TELA = 800;
const ALTURA_DO_PAINEL = 600;

interface Observador {
  alvo?: Element;
  avisar: (parte: number) => void;
}
let observadores: Observador[];
let preferencia: EventTarget & { matches: boolean };
let raiz: Root;
interface Subida {
  foto: Element;
  de: unknown;
  estado: AnimationPlayState;
}
let subidas: Subida[];

const painel = () => document.querySelector('.sobre-painel') ?? document.body;

/** Põe no lugar do observador do navegador um que só avisa quando o teste manda. */
class ObservadorDeMentira {
  avisos: Observador;
  constructor(aoMudar: (entradas: object[]) => void, { threshold = 0 } = {}) {
    const limites = [threshold].flat();
    let antes = '';
    const avisar = (parte: number) => {
      // Como o navegador, só avisa quando o alvo entra, sai ou cruza um dos limites.
      const agora = [parte > 0, ...limites.map((limite) => parte >= limite)].join();
      const boundingClientRect = painel().getBoundingClientRect();
      if (agora !== antes)
        aoMudar([
          {
            isIntersecting: parte > 0,
            boundingClientRect,
            intersectionRect: { height: boundingClientRect.height * parte },
            rootBounds: { height: ALTURA_DA_TELA },
          },
        ]);
      antes = agora;
    };
    this.avisos = { avisar };
  }
  observe(alvo: Element) {
    observadores.push(Object.assign(this.avisos, { alvo }));
  }
  takeRecords() {
    return [];
  }
  disconnect() {
    observadores = observadores.filter((observador) => observador !== this.avisos);
  }
}

beforeEach(async () => {
  vi.useFakeTimers();
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  observadores = [];
  vi.stubGlobal('IntersectionObserver', ObservadorDeMentira);
  subidas = [];
  Element.prototype.animate = function animar(quadros) {
    const de = [quadros].flat()[0]?.transform;
    const subida: Subida = { foto: this, de, estado: 'running' };
    subidas.push(subida);
    return {
      finished: new Promise(() => {}),
      get playState() {
        return subida.estado;
      },
      cancel: () => (subida.estado = 'idle'),
      pause: () => (subida.estado = 'paused'),
      play: () => (subida.estado = 'running'),
    } as unknown as Animation;
  };
  vi.stubGlobal('innerHeight', ALTURA_DA_TELA);
  preferencia = Object.assign(new EventTarget(), { matches: false });
  vi.stubGlobal('matchMedia', () => preferencia);
  document.body.innerHTML = '<div></div>';
  raiz = createRoot(document.querySelector('div') ?? document.body);
  await act(async () => raiz.render(<SobreMim textos={pt} />));
  await act(interagir);
  // A página acalma: a rolagem que pediu o arquivo já passou.
  await act(async () => vi.advanceTimersByTime(200));
});

afterEach(async () => {
  await act(async () => raiz.unmount());
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

const botoes = () => [...document.querySelectorAll<HTMLElement>('.sobre-etapas button')];
const passar = (ms: number) => act(async () => vi.advanceTimersByTime(ms));
/** Quanto do painel está na tela, de 0 a 1, vindo de baixo, e quanto do quadro, que tem as etapas. */
const porNaTela = (parte: number, doQuadro = parte) =>
  act(async () => {
    const topo = ALTURA_DA_TELA - ALTURA_DO_PAINEL * parte;
    painel().getBoundingClientRect = () => new DOMRect(0, topo, 600, ALTURA_DO_PAINEL);
    // O observador do quadro nasce primeiro, e o navegador avisa nessa ordem.
    observadores
      .filter(({ alvo }) => alvo?.matches('.sobre-quadro'))
      .forEach(({ avisar }) => avisar(doQuadro));
    observadores
      .filter(({ alvo }) => alvo?.closest('.sobre-painel'))
      .forEach(({ avisar }) => avisar(parte));
  });
const clicar = (i: number) => act(async () => botoes()[i]?.click());
const passarOPonteiro = (tipo: string, i: number, pointerType: string, movementX = 0) =>
  act(async () => {
    const evento = new MouseEvent(tipo, { bubbles: true, movementX });
    botoes()[i]?.dispatchEvent(Object.assign(evento, { pointerType }));
  });
const mover = (i: number, pointerType = 'mouse') =>
  passarOPonteiro('pointermove', i, pointerType, 3);

/** O que está à vista: a etapa, a frase, a cor do painel, o objeto e o bot. */
const aVista = () => ({
  etapa: botoes()
    .filter((botao) => botao.getAttribute('aria-pressed') === 'true')
    .map((botao) => botao.textContent),
  frase: document.querySelector('.sobre-escolhida p')?.textContent,
  cor: painel().classList[1],
  objeto: [...document.querySelectorAll('.sobre-objeto-a-vista')].map(
    (parte) => parte.classList[1],
  ),
  bot: document.querySelector('.bot')?.classList[1],
});
const etapa = () => aVista().etapa.join();

const [converso, desenho, construo, entrego] = pt.quem.etapas;
const PRIMEIRA = {
  etapa: [converso.nome],
  frase: converso.texto,
  cor: 'sobre-cobalto',
  objeto: ['sobre-recado'],
  bot: 'bot-mostarda',
};

it('R-11: começa na primeira etapa', () => {
  expect(aVista()).toEqual(PRIMEIRA);
});

it('R-11: Desenho troca a frase, a cor, o objeto e o bot', async () => {
  await clicar(1);
  expect(aVista()).toEqual({
    etapa: [desenho.nome],
    frase: desenho.texto,
    cor: 'sobre-mostarda',
    objeto: ['sobre-esboco'],
    bot: 'bot-tinta',
  });
});

it('R-11: Construo troca a frase, a cor, o objeto e o bot', async () => {
  await clicar(2);
  expect(aVista()).toEqual({
    etapa: [construo.nome],
    frase: construo.texto,
    cor: 'sobre-laranja',
    objeto: ['sobre-codigo'],
    bot: 'bot-tinta',
  });
});

it('R-11: Entrego troca a frase, a cor, o objeto e o bot', async () => {
  await clicar(3);
  expect(aVista()).toEqual({
    etapa: [entrego.nome],
    frase: entrego.texto,
    cor: 'sobre-verde',
    objeto: ['sobre-entrega'],
    bot: 'bot-mostarda',
  });
});

it('R-22: cada etapa toca a nota dela, e a que já está escolhida, o toque curto', async () => {
  const sons: string[] = [];
  const parar = ouvirPagina({
    acordar: () => {},
    conferirAba: () => {},
    tocar: (som, posicao) => sons.push(posicao === undefined ? som : `${som} ${posicao}`),
  });
  await clicar(0);
  await clicar(1);
  await clicar(2);
  await clicar(3);
  await clicar(0);
  parar();
  expect(sons).toEqual(['passo', 'etapa 1', 'etapa 2', 'etapa 3', 'etapa 0']);
});

it('R-11: com metade do painel na tela, passa uma vez pelas quatro e termina na primeira', async () => {
  const vistas = [];
  await porNaTela(0.5);
  for (let i = 0; i < 5; i += 1) {
    await passar(1000);
    vistas.push(etapa());
    await passar(900);
  }
  expect(vistas).toEqual(['Converso', 'Desenho', 'Construo', 'Entrego', 'Converso']);
  await passar(20_000);
  expect(aVista()).toEqual(PRIMEIRA);
});

it('R-11: a passagem não recomeça quando o painel volta à tela', async () => {
  await porNaTela(1);
  await passar(8000);
  await porNaTela(0);
  await porNaTela(1);
  await passar(2500);
  expect(etapa()).toBe('Converso');
});

it('R-11: com menos de metade do painel na tela, a passagem espera', async () => {
  await porNaTela(0.4);
  await passar(2500);
  expect(etapa()).toBe('Converso');
  await porNaTela(0.6);
  await passar(2500);
  expect(etapa()).toBe('Desenho');
});

it('R-21: quem passa direto pela seção não gasta a passagem', async () => {
  // Uma tela inteira em 20 ms.
  await passar(20);
  vi.stubGlobal('scrollY', 800);
  await act(async () => window.dispatchEvent(new Event('scroll')));
  await porNaTela(1);
  await porNaTela(0);
  await passar(5000);
  await porNaTela(1);
  await passar(2500);
  expect(etapa()).toBe('Desenho');
});

it('R-11: escolher uma etapa para a passagem', async () => {
  await porNaTela(1);
  await passar(2500);
  await clicar(3);
  await passar(20_000);
  expect(etapa()).toBe('Entrego');
});

it('R-11: tocar na etapa já escolhida também para a passagem', async () => {
  await porNaTela(1);
  await passar(2500);
  await clicar(1);
  await passar(20_000);
  expect(etapa()).toBe('Desenho');
});

it.each(['.sobre-painel', '.bot', '.sobre-escolhida p'])(
  'R-11, R-14: clicar ou tocar em %s para a passagem onde ela está',
  async (parte) => {
    await porNaTela(1);
    await passar(2500);
    const clique = new MouseEvent('click', { bubbles: true });
    await act(async () => document.querySelector(parte)?.dispatchEvent(clique));
    await passar(20_000);
    expect(etapa()).toBe('Desenho');
  },
);

it('R-11: quem escolheu antes de o painel aparecer não vê a passagem', async () => {
  await clicar(2);
  await porNaTela(1);
  await passar(20_000);
  expect(etapa()).toBe('Construo');
});

it('R-11: a escolha continua quando o painel sai da tela logo depois', async () => {
  await porNaTela(1);
  await passar(2500);
  await clicar(3);
  await porNaTela(0);
  expect(etapa()).toBe('Entrego');
});

it('R-06, R-11: fora da tela, a passagem acaba na primeira etapa', async () => {
  await porNaTela(1);
  await passar(2500);
  await porNaTela(0);
  expect(etapa()).toBe('Converso');
});

it('R-11: com o painel fora da tela e as etapas ainda à vista, a passagem continua', async () => {
  await porNaTela(1);
  await passar(2500);
  await porNaTela(0, 0.4);
  await passar(1900);
  expect(etapa()).toBe('Construo');
});

it('R-14: com movimento reduzido, nada passa sozinho, e a escolha responde', async () => {
  preferencia.matches = true;
  await porNaTela(1);
  await passar(20_000);
  expect(etapa()).toBe('Converso');
  await clicar(1);
  expect(etapa()).toBe('Desenho');
});

it('R-14: reduzir o movimento no meio da passagem volta à primeira etapa', async () => {
  await porNaTela(1);
  await passar(2500);
  preferencia.matches = true;
  await act(async () => preferencia.dispatchEvent(new Event('change')));
  await passar(20_000);
  expect(etapa()).toBe('Converso');
});

it('R-14: o foco do teclado numa etapa para a passagem', async () => {
  await porNaTela(1);
  await passar(2500);
  await act(async () => botoes()[0]?.focus());
  await passar(20_000);
  expect(etapa()).toBe('Desenho');
});

it('R-11: o mouse levado até uma etapa a escolhe em 140 ms', async () => {
  await mover(2);
  await passar(100);
  await mover(2);
  await passar(39);
  expect(etapa()).toBe('Converso');
  await passar(1);
  expect(etapa()).toBe('Construo');
});

it('R-11: escolher uma etapa com o mouse para a passagem', async () => {
  await porNaTela(1);
  await passar(2500);
  await mover(3);
  await passar(20_000);
  expect(etapa()).toBe('Entrego');
});

it('R-11: o mouse que só atravessa uma etapa não a escolhe', async () => {
  await mover(2);
  await passar(100);
  await passarOPonteiro('pointerout', 2, 'mouse');
  await passar(1000);
  expect(etapa()).toBe('Converso');
});

it('R-11: o mouse que volta a uma etapa a escolhe de novo', async () => {
  await mover(2);
  await passar(140);
  await passarOPonteiro('pointerout', 2, 'mouse');
  await clicar(0);
  await mover(2);
  await passar(140);
  expect(etapa()).toBe('Construo');
});

it('R-11: a etapa que desliza até o mouse parado não corta a passagem', async () => {
  await porNaTela(1);
  await passar(2000);
  await passarOPonteiro('pointerover', 1, 'mouse');
  await passarOPonteiro('pointermove', 1, 'mouse');
  await passar(1900);
  expect(etapa()).toBe('Construo');
});

it('R-11: a escolha do teclado vale mais que o mouse que acabou de chegar a outra etapa', async () => {
  await mover(2);
  await passar(100);
  await clicar(3);
  await passar(1000);
  await mover(2);
  await passar(1000);
  expect(etapa()).toBe('Entrego');
});

it('R-11: o dedo que passa por uma etapa não a escolhe', async () => {
  await mover(2, 'touch');
  await passar(1000);
  expect(etapa()).toBe('Converso');
});

const alturaDoBot = () =>
  Number(document.querySelector<HTMLElement>('.bot')?.style.getPropertyValue('--altura'));

it('R-06: ao trocar de etapa, o bot pula', async () => {
  await porNaTela(0.3);
  await passar(100);
  expect(alturaDoBot()).toBe(0);
  await clicar(1);
  await passar(200);
  expect(alturaDoBot()).toBeGreaterThan(40);
});

it('R-06: um toque no bot faz ele pular mais baixo que na troca de etapa', async () => {
  await porNaTela(0.3);
  await act(async () => document.querySelector<HTMLElement>('.bot')?.click());
  await passar(170);
  expect(alturaDoBot()).toBeGreaterThan(15);
  expect(alturaDoBot()).toBeLessThan(25);
});

it('R-06: com o ponteiro longe, o bot olha para a foto', async () => {
  const olhos = () => document.querySelector('.bot path')?.getAttribute('d');
  const deFrente = olhos();
  await porNaTela(0.3);
  await passar(1500);
  expect(olhos()).not.toBe(deFrente);
});

const daFoto = () => document.querySelector('img') ?? new Image();
const carregada = (sim: boolean) =>
  Object.defineProperty(daFoto(), 'complete', { value: sim, configurable: true });

it('R-21: a foto espera escondida e sobe uma vez, quando 30% do painel aparece', async () => {
  carregada(true);
  await porNaTela(0);
  await porNaTela(0.2);
  expect(daFoto().dataset.espera).toBe('');
  expect(subidas).toEqual([]);
  await porNaTela(0.3);
  expect(daFoto().dataset.espera).toBeUndefined();
  await porNaTela(0);
  await porNaTela(1);
  expect(subidas).toEqual([{ foto: daFoto(), de: 'translateY(60%)', estado: 'running' }]);
});

it('R-21: a foto que ainda não chegou só sobe quando chega', async () => {
  carregada(false);
  await porNaTela(0);
  await porNaTela(1);
  expect(subidas.map(({ estado }) => estado)).toEqual(['paused']);
  daFoto().dispatchEvent(new Event('load'));
  expect(subidas.map(({ estado }) => estado)).toEqual(['running']);
});

it('R-14, R-21: a foto que chega depois de a pessoa reduzir o movimento não sobe', async () => {
  carregada(false);
  await porNaTela(0);
  await porNaTela(1);
  preferencia.dispatchEvent(new Event('change'));
  daFoto().dispatchEvent(new Event('load'));
  expect(subidas.map(({ estado }) => estado)).toEqual(['idle']);
});

it('R-21: a foto que falha não fica fora do lugar', async () => {
  carregada(false);
  await porNaTela(0);
  await porNaTela(1);
  daFoto().dispatchEvent(new Event('error'));
  expect(subidas.map(({ estado }) => estado)).toEqual(['running']);
});

it('R-21: a foto que já está à vista quando a página liga não se move', async () => {
  await porNaTela(1);
  expect(document.querySelector('img')?.dataset.espera).toBeUndefined();
  expect(subidas).toEqual([]);
});

it('R-06, R-11: ao sair da página, nada fica observando, esperando nem pedindo quadros', async () => {
  await porNaTela(1);
  await passar(2500);
  await mover(2);
  await act(async () => raiz.render(null));
  expect(observadores).toEqual([]);
  expect(vi.getTimerCount()).toBe(0);
});
