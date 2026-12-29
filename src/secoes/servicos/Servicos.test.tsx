// @vitest-environment jsdom
// As onze frases e os fluxos (R-08). O desenho, a rolagem e o movimento de verdade estão em
// tests/tela/servicos.spec.ts.
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { cabecaDe } from '../../../tests/textos/cabeca';
import { en } from '../../textos/en';
import { pt } from '../../textos/pt';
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

let raiz: Root;
let reduzido: boolean;
let rolagens: number[];
beforeEach(async () => {
  reduzido = true;
  rolagens = [];
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  vi.stubGlobal('matchMedia', () =>
    Object.defineProperty(new EventTarget(), 'matches', { get: () => reduzido }),
  );
  vi.stubGlobal('IntersectionObserver', Observador);
  vi.stubGlobal('scrollBy', ({ top }: { top: number }) => rolagens.push(top));
  // Nem animações: aqui, cada uma já acabou.
  Element.prototype.animate = () =>
    ({ finished: Promise.resolve(), cancel() {} }) as unknown as Animation;
  Element.prototype.getAnimations = () => [];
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

const frases = () => [...document.querySelectorAll<HTMLButtonElement>('h3 button')];
const abertas = () =>
  frases()
    .filter((botao) => botao.getAttribute('aria-expanded') === 'true')
    .map((botao) => botao.textContent);
const abrir = (i: number) => act(async () => frases()[i]?.click());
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

it('R-08: são onze frases, e começa com a primeira aberta', () => {
  expect(frases()).toHaveLength(11);
  expect(abertas()).toEqual(['“Todo dia o mesmo copia e cola.”']);
});

it('R-08: cada frase aponta para o serviço, a explicação e a ação dela', () => {
  const pares = frases().map((botao) => {
    const painel = document.getElementById(botao.getAttribute('aria-controls') ?? '');
    return [
      botao.textContent,
      ...[...(painel?.querySelectorAll('p') ?? [])].map((parte) => parte.textContent),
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

it('R-08: abrir uma frase fecha a anterior', async () => {
  await abrir(6);
  expect(abertas()).toEqual(['“Meu cliente vive no celular.”']);
});

it('R-08: tocar na frase aberta a deixa aberta, e só ela avisa que não fecha', async () => {
  await abrir(6);
  await abrir(6);
  expect(abertas()).toEqual(['“Meu cliente vive no celular.”']);
  const avisam = frases().filter((botao) => botao.getAttribute('aria-disabled') === 'true');
  expect(avisam.map((botao) => [botao.textContent, botao.disabled])).toEqual([
    ['“Meu cliente vive no celular.”', false],
  ]);
});

it('R-22: cada frase leva a marca do som de Serviços', () => {
  expect(frases().map(({ dataset }) => dataset.som)).toEqual(Array(11).fill('frase'));
});

it('R-08: as cenas são marcadas como exemplo', () => {
  expect(document.querySelector('#servicos')?.lastElementChild?.textContent).toBe(
    'Cenas de exemplo',
  );
});

it('R-08: sem movimento, a frase que sairia por cima volta para a tela na hora', async () => {
  vi.spyOn(Element.prototype, 'getBoundingClientRect').mockReturnValue(
    new DOMRect(0, -300, 100, 40),
  );
  await act(async () => Observador.mostrar(true));
  await abrir(10);
  expect(rolagens).toEqual([-370]);
});

it('R-08: se o movimento é interrompido, a frase volta para a tela quando a lista para', async () => {
  await mostrarFluxos();
  await abrir(10);
  await act(async () => Observador.mostrar(false));
  vi.spyOn(Element.prototype, 'getBoundingClientRect').mockReturnValue(
    new DOMRect(0, -300, 100, 40),
  );
  document.querySelector('.servicos-lista')?.dispatchEvent(new Event('transitionend'));
  expect(rolagens).toEqual([-370]);
});

it.each(['wheel', 'touchmove'])(
  'R-08: quem rola no meio da troca, com %s, não é puxado de volta',
  async (gesto) => {
    await mostrarFluxos();
    await abrir(10);
    dispatchEvent(new Event(gesto));
    vi.spyOn(Element.prototype, 'getBoundingClientRect').mockReturnValue(
      new DOMRect(0, -300, 100, 40),
    );
    document.querySelector('.servicos-lista')?.dispatchEvent(new Event('transitionend'));
    expect(rolagens).toEqual([]);
  },
);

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
  // Retomar leva a cena à vista: numa tela baixa, ela pode estar acima do botão.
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

it('R-08: com outra frase aberta, os fluxos param', async () => {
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
