// @vitest-environment jsdom
// Quando a abertura aparece, quando sai e onde a cor fecha (R-19), com o relógio simulado. O desenho e
// os três navegadores estão em tests/tela/abertura.spec.ts.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { PRAZO_DA_FONTE } from './prazo';

interface Pedida {
  alvo: Element;
  quadros: Keyframe[];
  opcoes: KeyframeAnimationOptions;
  acabar: () => void;
}
let pedidas: Pedida[];
let reduzido: boolean;
let fonte: PromiseWithResolvers<unknown>;

beforeEach(() => {
  vi.useFakeTimers();
  vi.resetModules();
  pedidas = [];
  reduzido = false;
  fonte = Promise.withResolvers();
  location.hash = '';
  delete document.documentElement.dataset.abertura;
  vi.stubGlobal('matchMedia', () => ({ matches: reduzido }));
  Object.assign(document, { fonts: { load: () => fonte.promise } });
  Object.assign(Element.prototype, {
    animate(this: Element, quadros: Keyframe[], opcoes: KeyframeAnimationOptions) {
      const { promise, resolve, reject } = Promise.withResolvers<void>();
      pedidas.push({ alvo: this, quadros, opcoes, acabar: resolve });
      return { finished: promise, cancel: () => reject(new Error('cancelada')) };
    },
  });
  document.body.innerHTML = `
    <div class="abertura" hidden><p><span><i>I</i><i>V</i></span><span><i>G</i></span></p></div>
    <div class="topo-disco"></div>`;
  const disco = document.querySelector('.topo-disco');
  vi.stubGlobal('innerWidth', 1000);
  vi.stubGlobal('innerHeight', 800);
  if (disco) disco.getBoundingClientRect = () => new DOMRect(600, 200, 400, 400);
});
afterEach(() => {
  // Solta os ouvintes de uma abertura que o teste deixou no meio.
  dispatchEvent(new Event('scroll'));
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

const abrir = () => import('./navegador');
const aberta = () => document.documentElement.dataset.abertura !== undefined;
const passar = (ms: number) => vi.advanceTimersByTimeAsync(ms);
/** Abre, com a fonte já no aparelho, até as animações começarem. */
async function abrirPronta() {
  fonte.resolve([]);
  await abrir();
  await passar(20);
}

it('R-19: a abertura cobre a página já ao rodar, antes do primeiro quadro', async () => {
  await abrir();
  expect(aberta()).toBe(true);
  expect(pedidas).toEqual([]);
});

it('R-19: quando a última animação acaba, a página fica livre, e quem espera é avisado', async () => {
  // Quem ouve o aviso olha para a página na hora: ela já precisa estar livre.
  const abertaNoAviso: boolean[] = [];
  addEventListener('fim-da-abertura', () => abertaNoAviso.push(aberta()), { once: true });
  await abrirPronta();
  expect(pedidas.length).toBeGreaterThan(0);
  // Passa do prazo da fonte, que só vale enquanto ela não chega.
  await passar(600);
  expect(aberta()).toBe(true);
  expect(abertaNoAviso).toEqual([]);
  pedidas.forEach(({ acabar }) => acabar());
  await passar(0);
  expect(aberta()).toBe(false);
  expect(abertaNoAviso).toEqual([false]);
});

it('R-19: a abertura não aparece no link direto para uma seção', async () => {
  location.hash = '#duvidas';
  await abrirPronta();
  expect(aberta()).toBe(false);
  expect(pedidas).toEqual([]);
});

it.each([
  { de: 'do próprio site', referrer: `${location.origin}/en/`, aparece: false },
  { de: 'de outro site', referrer: 'https://example.com/', aparece: true },
  // Só o começo do endereço é igual.
  { de: 'de um site parecido', referrer: `${location.origin}.example.com/`, aparece: true },
])('R-19: para quem vem $de, a abertura aparece: $aparece', async ({ referrer, aparece }) => {
  vi.spyOn(document, 'referrer', 'get').mockReturnValue(referrer);
  await abrirPronta();
  expect(aberta()).toBe(aparece);
});

it('R-19: a abertura não aparece com movimento reduzido', async () => {
  reduzido = true;
  await abrirPronta();
  expect(aberta()).toBe(false);
  expect(pedidas).toEqual([]);
});

it.each(['click', 'keydown', 'wheel', 'touchmove', 'scroll'])(
  'R-19: %s encerra a abertura na hora',
  async (nome) => {
    await abrirPronta();
    expect(aberta()).toBe(true);
    dispatchEvent(new Event(nome));
    expect(aberta()).toBe(false);
  },
);

describe.each(['reload', 'back_forward'])('R-19: em %s', (type) => {
  beforeEach(() => {
    vi.spyOn(performance, 'getEntriesByType').mockReturnValue([{ type } as never]);
    fonte.resolve([]);
  });
  const cor = () => document.documentElement.dataset.abertura;

  it('no começo da página, a cor aparece depois de ela carregar', async () => {
    const estado = vi.spyOn(document, 'readyState', 'get').mockReturnValue('interactive');
    await abrir();
    await passar(100);
    expect(cor()).toBe('espera');
    estado.mockReturnValue('complete');
    dispatchEvent(new Event('load'));
    await passar(40);
    expect(cor()).toBe('');
    expect(pedidas.length).toBeGreaterThan(0);
  });

  it('a cor não aparece se a página volta ao meio no quadro depois de carregar, como no WebKit', async () => {
    const estado = vi.spyOn(document, 'readyState', 'get').mockReturnValue('interactive');
    await abrir();
    await passar(100);
    estado.mockReturnValue('complete');
    dispatchEvent(new Event('load'));
    await passar(0);
    vi.stubGlobal('scrollY', 1500);
    await passar(100);
    expect(cor()).toBeUndefined();
    expect(pedidas).toEqual([]);
  });

  it('se a página nunca acaba de carregar, ela aparece sem a abertura em meio segundo', async () => {
    vi.spyOn(document, 'readyState', 'get').mockReturnValue('interactive');
    await abrir();
    await passar(400);
    expect(cor()).toBe('espera');
    await passar(200);
    expect(cor()).toBeUndefined();
    expect(pedidas).toEqual([]);
  });

  it('no meio da página, a cor não aparece, mesmo antes do aviso da rolagem', async () => {
    vi.stubGlobal('scrollY', 1500);
    await abrir();
    await passar(100);
    expect(cor()).toBeUndefined();
    expect(pedidas).toEqual([]);
  });
});

it('R-19: encerrada antes de a fonte chegar, a abertura não volta', async () => {
  await abrir();
  await passar(20);
  dispatchEvent(new Event('keydown'));
  fonte.resolve([]);
  await passar(20);
  expect(aberta()).toBe(false);
  expect(pedidas).toEqual([]);
});

it('R-19: se a fonte falha, a página aparece sem a abertura', async () => {
  await abrir();
  await passar(20);
  expect(aberta()).toBe(true);
  fonte.reject(new Error('sem rede'));
  await passar(20);
  expect(aberta()).toBe(false);
});

it('R-19: se a fonte passa de meio segundo, a página aparece sem a abertura', async () => {
  await abrir();
  await passar(400);
  expect(aberta()).toBe(true);
  await passar(200);
  expect(aberta()).toBe(false);
});

it('R-19: com a espera da fonte, tudo acaba em até 2,5 segundos', async () => {
  await abrirPronta();
  const fins = pedidas.map(({ opcoes }) => Number(opcoes.delay ?? 0) + Number(opcoes.duration));
  expect(Math.max(...fins) + PRAZO_DA_FONTE).toBeLessThanOrEqual(2500);
});

it('R-19: cada letra sobe na sua vez', async () => {
  await abrirPronta();
  const letras = pedidas.filter(({ alvo }) => alvo.matches('i'));
  expect(letras.map(({ alvo, opcoes }) => [alvo.textContent, opcoes.delay])).toEqual([
    ['I', 0],
    ['V', 32],
    ['G', 64],
  ]);
});

it('R-19: a cor cobre a tela inteira e fecha no disco do topo', async () => {
  await abrirPronta();
  const circulo = pedidas.find(({ quadros }) => quadros.some(({ clipPath }) => clipPath));
  // O disco vai de 600 a 1000 e de 200 a 600. O canto mais longe do centro é o de cima, à esquerda.
  expect(circulo?.quadros.map(({ clipPath }) => clipPath)).toEqual([
    `circle(${Math.hypot(800, 400)}px at 800px 400px)`,
    'circle(200px at 800px 400px)',
  ]);
});
