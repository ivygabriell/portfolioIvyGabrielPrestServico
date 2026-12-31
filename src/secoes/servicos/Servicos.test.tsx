// @vitest-environment jsdom
// As onze frases e os fluxos (R-08), com o arquivo do movimento já na página. Sem ele, em
// sem-movimento.test.tsx. O desenho, a rolagem e o movimento de verdade: tests/tela/servicos.spec.ts.
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, beforeAll, beforeEach, expect, it, vi } from 'vitest';
import { cabecaDe } from '../../../tests/textos/cabeca';
import { pedirMovimento } from '../../movimento/depois';
import { interagir } from '../../movimento/interagir';
import { ouvirPagina } from '../../som/ouvinte';
import { en } from '../../textos/en';
import { pt } from '../../textos/pt';
import { ligarFluxos } from './fluxos';
import { Servicos } from './Servicos';

/** O jsdom não tem o observador: aqui, quem diz o que está na tela é o teste. */
class Observador {
  static todos = new Set<Observador>();
  alvos: Element[] = [];
  constructor(private avisar: (avisos: { isIntersecting: boolean; target: Element }[]) => void) {
    Observador.todos.add(this);
  }
  observe(alvo: Element) {
    this.alvos.push(alvo);
  }
  disconnect() {
    Observador.todos.delete(this);
  }
  takeRecords() {
    return [];
  }
  static mostrar(isIntersecting: boolean) {
    for (const observador of [...this.todos])
      for (const target of observador.alvos) observador.avisar([{ isIntersecting, target }]);
  }
}

// O arquivo chega uma vez só, e a cena espera a página acalmar depois disso.
beforeAll(async () => {
  void pedirMovimento();
  await interagir();
  await new Promise((pronto) => setTimeout(pronto, 200));
});

let raiz: Root;
let reduzido: boolean;
let naLista: boolean;
/** A lista no meio da troca. */
const TROCA = { transitionProperty: 'grid-template-rows' } as CSSTransition;
let rolagens: number[];
beforeEach(async () => {
  reduzido = true;
  naLista = false;
  rolagens = [];
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  vi.stubGlobal('matchMedia', (pergunta: string) =>
    Object.defineProperty(new EventTarget(), 'matches', {
      get: () => (pergunta.includes('width') ? naLista : reduzido),
    }),
  );
  vi.stubGlobal('IntersectionObserver', Observador);
  vi.stubGlobal('scrollBy', ({ top }: { top: number }) => rolagens.push(top));
  // Nem animações: aqui, cada uma já acabou.
  Element.prototype.animate = () =>
    ({ finished: Promise.resolve(), cancel() {} }) as unknown as Animation;
  Element.prototype.getAnimations = () => [];
  Element.prototype.scrollIntoView = () => {};
  document.body.innerHTML = '<div></div>';
  raiz = createRoot(document.querySelector('div') ?? document.body);
  await act(async () => raiz.render(<Servicos textos={pt} />));
});
afterEach(async () => {
  await act(async () => raiz.unmount());
  expect(Observador.todos.size).toBe(0);
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

/** A mesma seção no celular ou no tablet. */
async function irParaALista() {
  await act(async () => raiz.render(null));
  naLista = true;
  await act(async () => raiz.render(<Servicos textos={pt} />));
}
const frases = () => [...document.querySelectorAll<HTMLButtonElement>('h3 button')];
const abertas = () =>
  frases()
    .filter((botao) => botao.getAttribute('aria-expanded') === 'true')
    .map((botao) => botao.textContent);
const abrir = (i: number) => act(async () => frases()[i]?.click());
const andar = (ms: number) => act(async () => vi.advanceTimersByTime(ms));
const pausa = () => document.querySelector<HTMLButtonElement>('[aria-label="Pausar os fluxos"]');
const fluxos = () =>
  [...(document.querySelector('.servicos-cena')?.classList ?? [])].filter((classe) =>
    classe.startsWith('fluxos-'),
  );
/**
 * Põe a cena à vista, com o movimento permitido, e os fluxos começam. Ela fica a 100 px do alto: um
 * quadro que corra no meio do teste não rola a página.
 */
const mostrarFluxos = () => {
  reduzido = false;
  vi.spyOn(Element.prototype, 'getBoundingClientRect').mockReturnValue(
    new DOMRect(0, 100, 100, 100),
  );
  return act(async () => Observador.mostrar(true));
};

it('R-03: em português, a seção mostra o título e o apoio aprovados', () => {
  expect(cabecaDe(<Servicos textos={pt} />)).toEqual([
    'Serviços',
    'Qual destas frases se ouve na sua empresa?',
  ]);
});

it('R-03: em inglês, a seção mostra o título e o apoio aprovados', () => {
  expect(cabecaDe(<Servicos textos={en} />)).toEqual([
    'Services',
    'Which of these do you hear at your company?',
  ]);
});

/** Os textos que a busca do navegador acha fechados, e que ela mesma abre. */
const achaveis = () => [...document.querySelectorAll('.servicos-texto[hidden="until-found"]')];
/** O aviso que o navegador dá antes de mostrar o que a busca achou. */
const achar = (resumo: string) =>
  act(async () =>
    [...document.querySelectorAll('.servicos-resumo')]
      .find((texto) => texto.textContent === resumo)
      ?.dispatchEvent(new Event('beforematch', { bubbles: true })),
  );

it('R-08: a busca do navegador alcança os serviços fechados, e só eles', async () => {
  await abrir(4);
  expect(achaveis().map((texto) => texto.querySelector('.servicos-resumo')?.textContent)).toEqual(
    pt.servicos.itens.map(({ resumo }) => resumo).filter((_, i) => i !== 4),
  );
});

it('R-08: no computador, a busca abre o serviço achado e fecha o anterior', async () => {
  await achar(pt.servicos.itens[2].resumo);
  expect(abertas()).toEqual([pt.servicos.itens[2].frase]);
});

it('R-08: na lista, a busca abre o serviço achado sem fechar os outros', async () => {
  await irParaALista();
  await achar(pt.servicos.itens[2].resumo);
  expect(abertas()).toEqual([pt.servicos.itens[0].frase, pt.servicos.itens[2].frase]);
});

it('R-08: no navegador sem a busca em texto fechado, nada muda', async () => {
  vi.stubGlobal('CSS', { supports: () => false });
  await irParaALista();
  expect(achaveis()).toEqual([]);
});

it('R-08: são onze frases, e começa com a primeira aberta', () => {
  expect(frases()).toHaveLength(11);
  expect(abertas()).toEqual(['“Todo dia o mesmo copia e cola.”']);
});

it('R-08: cada frase aponta para o serviço, a explicação e a ação dela', () => {
  const pares = frases().map((botao) => {
    const painel = document.getElementById(botao.getAttribute('aria-controls') ?? '');
    return [
      botao.textContent,
      ...[...(painel?.querySelectorAll('.servicos-texto p') ?? [])].map(
        (parte) => parte.textContent,
      ),
      painel?.querySelector('.botao')?.textContent,
    ];
  });
  expect(pares).toEqual(
    pt.servicos.itens.map(({ frase, servico, resumo }) => [
      frase,
      servico,
      resumo,
      'Vamos começar',
    ]),
  );
});

it('R-08: cada frase mostra a tela do serviço dela', () => {
  vi.stubEnv('SSR', true);
  const pagina = document.createElement('div');
  pagina.innerHTML = renderToStaticMarkup(<Servicos textos={pt} />);
  const telas = [...pagina.querySelectorAll('.servicos-item')].map((item) => [
    item.querySelector('.servicos-nome')?.textContent,
    item.querySelector('.servicos-cena')?.textContent,
  ]);
  expect(telas).toEqual([
    ['Automação de processos', expect.stringContaining('Novo fluxo')],
    ['Atendimento automático no WhatsApp', expect.stringContaining('Horário marcado')],
    ['Sistema web sob medida', expect.stringContaining('Novo pedido')],
    ['Painel de indicadores', expect.stringContaining('Vendas da semana')],
    ['Integração entre sistemas', expect.stringContaining('Lançado agora')],
    [
      'Landing page ou site institucional',
      expect.stringContaining('Móveis feitos para a sua casa.'),
    ],
    ['App mobile', expect.stringContaining('Olá, Marina')],
    ['Primeira versão do seu produto (SaaS)', expect.stringMatching(/A sua ideia.*Bem-vindo/s)],
    ['Manutenção e suporte mensal', expect.stringContaining('Agenda de cuidados')],
    ['Continuação de projeto', expect.stringContaining('finaliza.ts')],
    ['Melhoria do sistema atual', expect.stringMatching(/Pad\. Sol.*Novo pedido/s)],
  ]);
});

it('R-08: no computador, abrir uma frase fecha a anterior', async () => {
  await abrir(6);
  expect(abertas()).toEqual(['“Meu cliente vive no celular.”']);
});

it('R-08: no computador, tocar na frase aberta a deixa aberta, e só ela avisa que não fecha', async () => {
  await abrir(6);
  await abrir(6);
  expect(abertas()).toEqual(['“Meu cliente vive no celular.”']);
  const avisam = frases().filter((botao) => botao.getAttribute('aria-disabled') === 'true');
  expect(avisam.map((botao) => [botao.textContent, botao.disabled])).toEqual([
    ['“Meu cliente vive no celular.”', false],
  ]);
});

it('R-08: na lista, abrir uma frase não fecha a anterior', async () => {
  await irParaALista();
  await abrir(6);
  expect(abertas()).toEqual(['“Todo dia o mesmo copia e cola.”', '“Meu cliente vive no celular.”']);
});

it('R-08, R-14: na lista, tocar na frase aberta a fecha, e nenhuma avisa que não fecha', async () => {
  await irParaALista();
  await abrir(0);
  expect(abertas()).toEqual([]);
  expect(document.querySelectorAll('[aria-disabled]')).toHaveLength(0);
});

it('R-08: na lista, a página não rola, nem com a frase no alto da tela', async () => {
  await irParaALista();
  levarParaCima();
  await abrir(10);
  expect(rolagens).toEqual([]);
});

it('R-22: na lista, a frase que fecha toca o toque curto', async () => {
  await irParaALista();
  const pedidos: string[] = [];
  const parar = ouvirPagina({
    acordar() {},
    conferirAba() {},
    tocar: (som, posicao = 0) => pedidos.push(`${som} ${posicao}`),
  });
  await abrir(3);
  await abrir(3);
  parar();
  expect(pedidos).toEqual(['frase 3', 'passo 0']);
});

it('R-22: cada frase que abre toca a nota dela; a aberta e a pausa, o toque curto', async () => {
  const pedidos: string[] = [];
  const parar = ouvirPagina({
    acordar() {},
    conferirAba() {},
    tocar: (som, posicao = 0) => pedidos.push(`${som} ${posicao}`),
  });
  await abrir(0);
  for (let i = 1; i < 11; i++) await abrir(i);
  await abrir(10);
  await abrir(0);
  await act(async () => pausa()?.click());
  await act(async () => pausa()?.click());
  for (const acao of ['.servicos-aberto .botao', '.servicos-lista > .bot'])
    await act(async () => document.querySelector<HTMLElement>(acao)?.click());
  parar();
  expect(pedidos).toEqual([
    'passo 0',
    ...[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((i) => `frase ${i}`),
    'passo 0',
    'frase 0',
    'passo 0',
    'passo 0',
    'comeca 0',
    'bot 0',
  ]);
});

it('R-08: sem movimento, a frase que sairia por cima volta para a tela na hora', async () => {
  vi.spyOn(Element.prototype, 'getBoundingClientRect').mockReturnValue(
    new DOMRect(0, -300, 100, 40),
  );
  await act(async () => Observador.mostrar(true));
  await abrir(10);
  expect(rolagens).toEqual([-370]);
});

/** A frase fica acima da tela. */
const levarParaCima = () =>
  vi
    .spyOn(Element.prototype, 'getBoundingClientRect')
    .mockReturnValue(new DOMRect(0, -300, 100, 40));
/** Abre a última com a lista ainda se movendo. A volta faz a lista parar. */
async function comecarTroca() {
  vi.useFakeTimers();
  await mostrarFluxos();
  let andando = true;
  Element.prototype.getAnimations = () => (andando ? [TROCA] : []);
  await abrir(10);
  expect(rolagens).toEqual([]);
  return () => (andando = false);
}

it('R-08: a frase volta para a tela enquanto a lista se move, mesmo com o bot parado, e só até aí', async () => {
  const parar = await comecarTroca();
  // Fora da tela, o laço do bot para.
  await act(async () => Observador.mostrar(false));
  levarParaCima();
  await andar(17);
  expect(rolagens).toEqual([-370]);
  parar();
  await andar(17);
  rolagens = [];
  await andar(500);
  expect(rolagens).toEqual([]);
});

it.each(['wheel', 'touchmove', 'keydown', 'pointerdown'])(
  'R-08: quem rola ou age no meio da troca, com %s, não é puxado de volta',
  async (gesto) => {
    await comecarTroca();
    dispatchEvent(new Event(gesto));
    levarParaCima();
    await andar(500);
    expect(rolagens).toEqual([]);
  },
);

it('R-08: segurar o Enter que abriu a frase não solta o acompanhamento', async () => {
  await comecarTroca();
  dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', repeat: true }));
  levarParaCima();
  await andar(17);
  expect(rolagens).toEqual([-370]);
});

it('R-08: a frase que já está à vista não rola a página', async () => {
  vi.spyOn(Element.prototype, 'getBoundingClientRect').mockReturnValue(
    new DOMRect(0, 300, 100, 40),
  );
  await act(async () => Observador.mostrar(true));
  await abrir(10);
  expect(rolagens).toEqual([]);
});

it('R-14: com movimento reduzido, o serviço aparece sem animação', async () => {
  const animar = vi.spyOn(Element.prototype, 'animate');
  await abrir(3);
  expect(animar).not.toHaveBeenCalled();
});

it('R-21: na abertura da página, o serviço já aberto não se anima', async () => {
  await act(async () => raiz.render(null));
  reduzido = false;
  const animar = vi.spyOn(Element.prototype, 'animate');
  await act(async () => raiz.render(<Servicos textos={pt} />));
  expect(animar).not.toHaveBeenCalled();
  await abrir(3);
  expect(animar).toHaveBeenCalled();
  // Só as partes da frase aberta: as outras dez entrariam na conta do atraso.
  const daAberta = document.querySelector('#servico-4');
  expect(animar.mock.contexts.filter((parte) => !daAberta?.contains(parte as Element))).toEqual([]);
});

it('R-21: na lista, só a frase que abre se anima, e não a que fecha nem as outras abertas', async () => {
  await irParaALista();
  reduzido = false;
  const animar = vi.spyOn(Element.prototype, 'animate');
  await abrir(3);
  const daQuarta = document.querySelector('#servico-4');
  expect(animar.mock.contexts.length).toBeGreaterThan(0);
  expect(animar.mock.contexts.filter((parte) => !daQuarta?.contains(parte as Element))).toEqual([]);
  animar.mockClear();
  await abrir(3);
  expect(animar).not.toHaveBeenCalled();
});

/** O relógio é o do teste, e cada frase fica 100 px abaixo da anterior. */
const simularLugares = () => {
  vi.useFakeTimers();
  vi.spyOn(HTMLElement.prototype, 'offsetTop', 'get').mockImplementation(function (
    this: HTMLElement,
  ) {
    return 100 * frases().findIndex((botao) => this.contains(botao));
  });
};
/** A distância que falta para o bot chegar à frase aberta. */
const falta = () =>
  parseFloat(
    document.querySelector<HTMLElement>('.servicos-lista > .bot')?.style.getPropertyValue('--y') ??
      '',
  );

it('R-21: se a seção sai da tela no meio da troca, o bot já fica na frase aberta', async () => {
  simularLugares();
  await mostrarFluxos();
  await abrir(10);
  await andar(100);
  expect(falta()).toBeLessThan(-100);
  await act(async () => Observador.mostrar(false));
  expect(falta()).toBe(0);
});

it('R-21: outra escolha no meio da troca leva o bot de onde ele está', async () => {
  simularLugares();
  await mostrarFluxos();
  await abrir(10);
  await andar(100);
  const antes = 1000 + falta();
  expect(antes).toBeLessThan(900);
  await abrir(5);
  await andar(17);
  expect(Math.abs(500 + falta() - antes)).toBeLessThan(60);
});

/** Conta os ouvintes ligados na página, menos os que o React põe em cada imagem. */
function contarOuvintes() {
  const ligados = new Set<string>();
  const vistos: unknown[] = [];
  const nome = (x: unknown) => (vistos.includes(x) ? vistos.indexOf(x) : vistos.push(x) - 1);
  // Os da janela são cópias à parte dos da classe.
  for (const dono of [EventTarget.prototype, globalThis]) {
    const { addEventListener: ligar, removeEventListener: tirar } = dono;
    const chaveDe = (alvo: unknown, tipo: string, ouvinte: unknown) =>
      [nome(alvo), tipo, nome(ouvinte)].join();
    vi.spyOn(dono, 'addEventListener').mockImplementation(function (
      this: unknown,
      ...pedido: Parameters<typeof ligar>
    ) {
      const chave = chaveDe(this, pedido[0], pedido[1]);
      const { signal } = Object(pedido[2]) as AddEventListenerOptions;
      if (!(this instanceof HTMLImageElement || this instanceof AbortSignal)) ligados.add(chave);
      signal?.addEventListener('abort', () => ligados.delete(chave));
      ligar.apply(this as Window, pedido);
    });
    vi.spyOn(dono, 'removeEventListener').mockImplementation(function (
      this: unknown,
      ...pedido: Parameters<typeof tirar>
    ) {
      ligados.delete(chaveDe(this, pedido[0], pedido[1]));
      tirar.apply(this as Window, pedido);
    });
  }
  return () => ligados.size;
}

it('R-21: trocar de frase não acumula ouvintes, e desmontar no meio não deixa ouvinte nem espera', async () => {
  await act(async () => raiz.render(null));
  simularLugares();
  reduzido = false;
  // A subida de cada serviço ainda está em curso quando a outra frase abre.
  Element.prototype.animate = () =>
    ({ finished: new Promise(() => {}), cancel() {} }) as unknown as Animation;
  const ouvintes = contarOuvintes();
  await act(async () => raiz.render(<Servicos textos={pt} />));
  // A lista também não para de se mover.
  Element.prototype.getAnimations = () => [TROCA];
  // Só um pedaço da cena à vista: a espera de um segundo começa.
  vi.spyOn(Element.prototype, 'getBoundingClientRect').mockReturnValue(
    new DOMRect(0, innerHeight - 20, 100, 100),
  );
  await act(async () => Observador.mostrar(true));
  await abrir(3);
  const comUma = ouvintes();
  expect(comUma).toBeGreaterThan(5);
  for (const i of [7, 10, 1]) {
    await abrir(i);
    await andar(50);
  }
  expect(ouvintes()).toBe(comUma);
  expect(vi.getTimerCount()).toBeGreaterThan(0);
  await act(async () => raiz.render(null));
  expect(ouvintes()).toBe(0);
  expect(vi.getTimerCount()).toBe(0);
});

it('R-08: montar a seção não rola a página de quem recarregou', () => {
  expect(rolagens).toEqual([]);
});

it('R-08: antes de a cena aparecer, os fluxos estão completos e parados', () => {
  expect(fluxos()).toEqual([]);
});

it('R-08: à vista, os fluxos andam, e o botão os pausa e retoma, anunciando o estado', async () => {
  const rolar = vi.fn();
  Element.prototype.scrollIntoView = rolar;
  await mostrarFluxos();
  expect(fluxos()).toEqual(['fluxos-andando']);
  expect(pausa()?.getAttribute('aria-pressed')).toBe('false');
  await act(async () => pausa()?.click());
  expect(fluxos()).toEqual(['fluxos-andando', 'fluxos-pausados']);
  expect(pausa()?.getAttribute('aria-pressed')).toBe('true');
  expect(rolar).not.toHaveBeenCalled();
  await act(async () => pausa()?.click());
  expect(fluxos()).toEqual(['fluxos-andando']);
  // Com um pedaço da cena à vista, rolar poderia tirar da tela o botão, que está com o foco.
  expect(rolar).not.toHaveBeenCalled();
});

it.each([
  { onde: 'acima', y: -150 },
  { onde: 'abaixo', y: 2000 },
])('R-08: retomar leva à vista a cena que ficou toda $onde da tela', async ({ y }) => {
  const rolar = vi.fn();
  Element.prototype.scrollIntoView = rolar;
  await mostrarFluxos();
  await act(async () => pausa()?.click());
  vi.spyOn(Element.prototype, 'getBoundingClientRect').mockReturnValue(new DOMRect(0, y, 100, 100));
  await act(async () => pausa()?.click());
  expect(rolar.mock.contexts).toEqual([document.querySelector('.servicos-cena')]);
});

it('R-08: com só um pedaço da cena à vista, os fluxos andam um segundo depois de a rolagem parar', async () => {
  vi.useFakeTimers();
  reduzido = false;
  // Só 20 dos 100 pixels da cena estão na tela.
  vi.spyOn(Element.prototype, 'getBoundingClientRect').mockReturnValue(
    new DOMRect(0, innerHeight - 20, 100, 100),
  );
  await act(async () => Observador.mostrar(true));
  await act(async () => vi.advanceTimersByTime(900));
  await act(async () => dispatchEvent(new Event('scroll')));
  await act(async () => vi.advanceTimersByTime(900));
  expect(fluxos()).toEqual([]);
  await act(async () => vi.advanceTimersByTime(200));
  expect(fluxos()).toEqual(['fluxos-andando']);
});

it('R-08: os fluxos começam uma vez só, também se a rolagem para de novo depois', async () => {
  vi.useFakeTimers();
  reduzido = false;
  vi.spyOn(Element.prototype, 'getBoundingClientRect').mockReturnValue(
    new DOMRect(0, 100, 100, 100),
  );
  const comecar = vi.fn();
  const [cena, botao] = [document.createElement('div'), document.createElement('button')];
  const desligar = ligarFluxos(cena, botao, { comecar, mudarVista() {} });
  Observador.mostrar(true);
  dispatchEvent(new Event('scroll'));
  vi.advanceTimersByTime(2000);
  expect(comecar).toHaveBeenCalledTimes(1);
  expect(botao.dataset.liga).toBe('');
  desligar();
  expect(botao.dataset.liga).toBeUndefined();
});

it('R-08: longe da cena ou com a aba escondida, a rolagem parada não liga os fluxos', async () => {
  vi.useFakeTimers();
  reduzido = false;
  await act(async () => Observador.mostrar(false));
  await act(async () => dispatchEvent(new Event('scroll')));
  await act(async () => vi.advanceTimersByTime(2000));
  expect(fluxos()).toEqual([]);
  vi.spyOn(document, 'hidden', 'get').mockReturnValue(true);
  await act(async () => Observador.mostrar(true));
  await act(async () => vi.advanceTimersByTime(2000));
  expect(fluxos()).toEqual([]);
});

it('R-08: fora da tela, os fluxos param, e voltam com ela', async () => {
  await mostrarFluxos();
  await act(async () => Observador.mostrar(false));
  expect(fluxos()).toContain('fluxos-pausados');
  await act(async () => Observador.mostrar(true));
  expect(fluxos()).toEqual(['fluxos-andando']);
});

it('R-08: na lista, os fluxos seguem com outra frase aberta e param quando a deles fecha', async () => {
  await irParaALista();
  await mostrarFluxos();
  await abrir(1);
  expect(fluxos()).toEqual(['fluxos-andando']);
  await abrir(0);
  expect(fluxos()).toContain('fluxos-pausados');
  await abrir(0);
  expect(fluxos()).toEqual(['fluxos-andando']);
});

it('R-08: no computador, com outra frase aberta, os fluxos param', async () => {
  await mostrarFluxos();
  await abrir(1);
  expect(fluxos()).toContain('fluxos-pausados');
  await abrir(0);
  expect(fluxos()).toEqual(['fluxos-andando']);
});

it('R-08: com a aba escondida, os fluxos param', async () => {
  await mostrarFluxos();
  const escondida = vi.spyOn(document, 'hidden', 'get').mockReturnValue(true);
  await act(async () => document.dispatchEvent(new Event('visibilitychange')));
  expect(fluxos()).toContain('fluxos-pausados');
  escondida.mockReturnValue(false);
  await act(async () => document.dispatchEvent(new Event('visibilitychange')));
  expect(fluxos()).toEqual(['fluxos-andando']);
});
