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
    <div class="topo-disco" style="border-radius: 50%"></div>`;
  const disco = document.querySelector('.topo-disco');
  vi.stubGlobal('scrollY', 0);
  vi.stubGlobal('scrollTo', ({ top }: ScrollToOptions) => vi.stubGlobal('scrollY', top));
  vi.stubGlobal('innerWidth', 1000);
  vi.stubGlobal('innerHeight', 800);
  if (disco) disco.getBoundingClientRect = () => new DOMRect(600, 200, 400, 400);
});
afterEach(() => {
  // Solta os ouvintes de uma abertura que o teste deixou no meio. A rolagem não serve: ao recarregar, ela
  // não encerra.
  dispatchEvent(new Event('keydown'));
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

/** Como a pessoa chegou a esta página: o navegador diz se foi por um link, recarregando ou pelo histórico. */
const chegar = (type: NavigationTimingType) =>
  vi.spyOn(performance, 'getEntriesByType').mockReturnValue([{ type } as never]);

describe('R-19: quem recarrega', () => {
  beforeEach(() => {
    chegar('reload');
    history.scrollRestoration = 'auto';
  });

  it('vê a abertura sem esperar a página acabar de carregar', async () => {
    vi.spyOn(document, 'readyState', 'get').mockReturnValue('interactive');
    await abrirPronta();
    expect(aberta()).toBe(true);
    expect(pedidas.length).toBeGreaterThan(0);
  });

  it('vê a abertura também depois de trocar de idioma', async () => {
    vi.spyOn(document, 'referrer', 'get').mockReturnValue(`${location.origin}/en/`);
    await abrirPronta();
    expect(aberta()).toBe(true);
  });

  it('com uma seção no endereço, vê a abertura, e a seção sai do endereço', async () => {
    history.replaceState(null, '', '/en/?a=1#duvidas');
    await abrirPronta();
    expect(aberta()).toBe(true);
    expect(location.pathname + location.search + location.hash).toBe('/en/?a=1');
    history.replaceState(null, '', '/');
  });

  it('recomeça do topo, e a abertura segue, se o navegador a devolve ao meio, como o Chromium', async () => {
    vi.spyOn(document, 'readyState', 'get').mockReturnValue('interactive');
    fonte.resolve([]);
    await abrir();
    vi.stubGlobal('scrollY', 1500);
    dispatchEvent(new Event('scroll'));
    expect(scrollY).toBe(0);
    await passar(20);
    expect(aberta()).toBe(true);
    expect(pedidas.length).toBeGreaterThan(0);
  });

  it('é medida no topo, mesmo antes do aviso da rolagem', async () => {
    fonte.resolve([]);
    await abrir();
    vi.stubGlobal('scrollY', 1500);
    await passar(20);
    expect(pedidas.length).toBeGreaterThan(0);
    expect(scrollY).toBe(0);
  });

  it('e rola depois de a página carregar encerra a abertura e fica onde rolou', async () => {
    await abrirPronta();
    dispatchEvent(new Event('load'));
    await passar(20);
    vi.stubGlobal('scrollY', 300);
    dispatchEvent(new Event('scroll'));
    expect(aberta()).toBe(false);
    expect(scrollY).toBe(300);
  });

  it('e encerra a abertura antes de a página carregar rola à vontade', async () => {
    await abrirPronta();
    dispatchEvent(new Event('wheel'));
    vi.stubGlobal('scrollY', 300);
    dispatchEvent(new Event('scroll'));
    expect(scrollY).toBe(300);
  });

  it('tem o lugar guardado de novo um quadro depois de a página carregar', async () => {
    await abrirPronta();
    expect(history.scrollRestoration).toBe('manual');
    dispatchEvent(new Event('load'));
    expect(history.scrollRestoration).toBe('manual');
    await passar(20);
    expect(history.scrollRestoration).toBe('auto');
  });

  it('e sai antes de a página carregar deixa o lugar guardado para quando voltar', async () => {
    await abrirPronta();
    expect(history.scrollRestoration).toBe('manual');
    dispatchEvent(new Event('pagehide'));
    expect(history.scrollRestoration).toBe('auto');
  });

  it('vê o nome na fonte de reserva se a Figtree passa de meio segundo', async () => {
    await abrir();
    await passar(PRAZO_DA_FONTE - 1);
    expect(pedidas).toEqual([]);
    await passar(20);
    expect(aberta()).toBe(true);
    expect(pedidas.length).toBeGreaterThan(0);
  });

  it('vê o nome na fonte de reserva se a Figtree falha', async () => {
    await abrir();
    await passar(20);
    fonte.reject(new Error('sem rede'));
    await passar(20);
    expect(aberta()).toBe(true);
    expect(pedidas.length).toBeGreaterThan(0);
  });

  it('vê o nome se o HTML passa de meio segundo, com o disco já na página', async () => {
    vi.spyOn(document, 'readyState', 'get').mockReturnValue('loading');
    fonte.resolve([]);
    await abrir();
    await passar(PRAZO_DA_FONTE + 20);
    expect(aberta()).toBe(true);
    expect(pedidas.length).toBeGreaterThan(0);
  });

  it('continua no topo se a abertura acaba antes de a página carregar', async () => {
    await abrirPronta();
    pedidas.forEach(({ acabar }) => acabar());
    await passar(0);
    expect(aberta()).toBe(false);
    vi.stubGlobal('scrollY', 1500);
    dispatchEvent(new Event('scroll'));
    expect(scrollY).toBe(0);
  });

  it('não fica presa no topo depois da abertura, se um arquivo trava e a página nunca carrega', async () => {
    await abrirPronta();
    pedidas.forEach(({ acabar }) => acabar());
    await passar(0);
    // A primeira rolagem é a do navegador. A barra e o VoiceOver rolam sem roda, toque nem tecla.
    vi.stubGlobal('scrollY', 1500);
    dispatchEvent(new Event('scroll'));
    vi.stubGlobal('scrollY', 300);
    dispatchEvent(new Event('scroll'));
    expect(scrollY).toBe(300);
  });

  it('rola à vontade depois da abertura, mesmo antes de a página carregar', async () => {
    await abrirPronta();
    pedidas.forEach(({ acabar }) => acabar());
    await passar(0);
    dispatchEvent(new Event('wheel'));
    vi.stubGlobal('scrollY', 300);
    dispatchEvent(new Event('scroll'));
    expect(scrollY).toBe(300);
  });

  it('com movimento reduzido, não vê a abertura e fica onde estava', async () => {
    reduzido = true;
    location.hash = '#duvidas';
    await abrirPronta();
    expect(aberta()).toBe(false);
    expect(location.hash).toBe('#duvidas');
    expect(history.scrollRestoration).toBe('auto');
  });
});

it('R-19: a abertura não aparece para quem volta ou avança no histórico', async () => {
  chegar('back_forward');
  await abrirPronta();
  expect(aberta()).toBe(false);
  expect(pedidas).toEqual([]);
});

it('R-19: quem recarregou e saiu antes de a página carregar fica no lugar ao voltar, como no WebKit', async () => {
  chegar('back_forward');
  history.scrollRestoration = 'manual';
  await abrirPronta();
  expect(history.scrollRestoration).toBe('auto');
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

/** O primeiro e o último recorte da cor, na abertura inteira. */
const recortes = () =>
  pedidas.flatMap(({ quadros }) => quadros).flatMap(({ clipPath }) => (clipPath ? [clipPath] : []));

it('R-19: no celular, onde o disco é um cartão, a cor fecha nele, com os mesmos cantos', async () => {
  const disco = document.querySelector<HTMLElement>('.topo-disco');
  const abertura = document.querySelector('.abertura');
  if (!disco || !abertura) throw new Error('falta o disco ou a abertura');
  abertura.getBoundingClientRect = () => new DOMRect(0, 0, 390, 780);
  disco.getBoundingClientRect = () => new DOMRect(20, 327, 350, 236);
  disco.style.borderRadius = '32px';
  await abrirPronta();
  expect(recortes()).toEqual(['inset(0px round 0px)', 'inset(327px 20px 217px 20px round 32px)']);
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
