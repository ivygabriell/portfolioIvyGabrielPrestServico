// @vitest-environment jsdom
// Títulos, blocos e botão (R-21, R-14). O jsdom não mede, não anima nem observa a tela: os três são
// trocados aqui. O navegador de verdade está em tests/tela/movimento.spec.ts.
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { blocosEmSequencia } from './entrada';
import { letrasQueGiram, logoQueSobe, tituloQueSobe } from './letras';

type Entrada = Pick<
  IntersectionObserverEntry,
  'isIntersecting' | 'boundingClientRect' | 'intersectionRect' | 'rootBounds'
>;
/** A janela do observador, que pode ser maior que o innerHeight. */
const JANELA = 768;
interface Pedida {
  alvo: Element;
  opcoes: KeyframeAnimationOptions;
  acabar: () => void;
  cancelada: boolean;
  estado: AnimationPlayState;
  /** O relógio da animação. A pausa pedida anda mais um quadro, se ninguém o fixar. */
  tempo: number;
}
/** Quanto do alvo está à vista e, se não for 100 px, a altura dele. */
let avisar: (parte: number, altura?: number) => void;
/** O aviso que já estava a caminho: o Firefox e o WebKit o entregam depois do disconnect. */
let avisarAtrasado: typeof avisar;
let observando: boolean;
let pedidas: Pedida[];
let preferencia: EventTarget & { matches: boolean };

beforeEach(() => {
  observando = false;
  pedidas = [];
  vi.stubGlobal(
    'IntersectionObserver',
    class {
      constructor(aoMudar: (entradas: Entrada[]) => void) {
        avisarAtrasado = (parte, altura = 100) => {
          const topo = JANELA - parte * altura;
          const entrada = {
            isIntersecting: parte > 0,
            boundingClientRect: new DOMRect(0, topo, 300, altura),
            intersectionRect: new DOMRect(0, topo, 300, parte * altura),
            rootBounds: new DOMRect(0, 0, 1024, JANELA),
          };
          aoMudar([entrada]);
        };
        avisar = (...medida) => {
          if (observando) avisarAtrasado(...medida);
        };
      }
      observe() {
        observando = true;
      }
      disconnect() {
        observando = false;
      }
    },
  );
  preferencia = Object.assign(new EventTarget(), { matches: false });
  vi.stubGlobal('matchMedia', (consulta: string) =>
    consulta === '(prefers-reduced-motion: reduce)' ? preferencia : new EventTarget(),
  );
  Range.prototype.getBoundingClientRect = function () {
    return new DOMRect(this.startOffset * 10, 0, 10, 20);
  };
  Element.prototype.animate = function (_quadros, opcoes) {
    let acabar = () => {};
    let falhar = () => {};
    const finished = new Promise<void>((pronto, erro) => {
      acabar = pronto;
      falhar = () => erro(new DOMException('cancelada', 'AbortError'));
    });
    const pedida: Pedida = {
      alvo: this,
      opcoes: Object(opcoes),
      acabar,
      cancelada: false,
      estado: 'running',
      tempo: 138,
    };
    pedidas.push(pedida);
    const cancel = () => {
      pedida.cancelada = true;
      falhar();
    };
    return {
      finished,
      cancel,
      effect: {
        getComputedTiming: () => ({
          endTime: Number(pedida.opcoes.delay) + Number(pedida.opcoes.duration),
        }),
      },
      get playState() {
        return pedida.estado;
      },
      get currentTime() {
        return pedida.tempo;
      },
      set currentTime(tempo) {
        pedida.tempo = tempo;
      },
      pause: () => {
        pedida.estado = 'paused';
        pedida.tempo += 20;
      },
      play: () => (pedida.estado = 'running'),
    } as unknown as Animation;
  };
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  Reflect.deleteProperty(Range.prototype, 'getBoundingClientRect');
  Reflect.deleteProperty(Element.prototype, 'animate');
  Reflect.deleteProperty(document, 'timeline');
});

function montar(html: string) {
  document.body.innerHTML = html;
  const elemento = document.body.firstElementChild;
  if (!(elemento instanceof HTMLElement)) throw new Error('sem elemento');
  return elemento;
}
const acabarTudo = async () => {
  pedidas.forEach(({ acabar }) => acabar());
  await new Promise((pronto) => setTimeout(pronto));
};
const esperando = () => document.querySelectorAll('[data-espera]').length;
const letras = () =>
  [...document.querySelectorAll('[data-letra]')].map((letra) => letra.getAttribute('data-letra'));
const TITULO = '<h2>Sob medida, já</h2>';

it('R-21: fora da tela, o título espera escondido, com o texto inteiro no lugar', () => {
  const titulo = montar(TITULO);
  tituloQueSobe(titulo);
  expect(esperando()).toBe(0);
  avisar(0);
  expect(esperando()).toBe(1);
  expect(titulo.innerHTML).toBe('Sob medida, já');
});

it('R-21: o que já está à vista quando o script chega não se esconde nem se move', () => {
  tituloQueSobe(montar(TITULO));
  avisar(0.1);
  avisar(1);
  expect(esperando()).toBe(0);
  expect(pedidas).toEqual([]);
});

it('R-21: com metade à vista, cada letra sobe, e o texto de verdade continua lá', () => {
  const titulo = montar(TITULO);
  tituloQueSobe(titulo);
  avisar(0);
  avisar(0.3);
  expect(pedidas).toEqual([]);
  avisar(0.5);
  expect(esperando()).toBe(0);
  expect(letras().join('')).toBe('Sobmedida,já');
  expect(titulo.textContent).toBe('Sob medida, já');
  expect(titulo.querySelector('.letras')?.getAttribute('aria-hidden')).toBe('true');
});

it('R-21: o título mais alto que duas telas entra quando ocupa metade da tela', () => {
  tituloQueSobe(montar(TITULO));
  avisar(0);
  avisar(0.1, JANELA * 4);
  expect(pedidas).toEqual([]);
  avisar(0.15, JANELA * 4);
  expect(pedidas.length).toBe(12);
});

it('R-21: o texto só do leitor de tela e o que não se vê não ganham cópia', () => {
  Range.prototype.getBoundingClientRect = function () {
    const some = this.startContainer.parentElement?.hidden;
    return new DOMRect(0, 0, some ? 0 : 10, 20);
  };
  const botao = montar(
    '<button>Ver<span class="so-leitor"> o site da loja</span><b hidden>oculto</b></button>',
  );
  letrasQueGiram(botao);
  chegar(botao);
  expect(letras().join('')).toBe('Ver');
});

it('R-21: cada letra fica onde o texto a desenhou', () => {
  tituloQueSobe(montar(TITULO));
  avisar(0);
  avisar(1);
  const m = document.querySelector<HTMLElement>('[data-letra="m"]')?.style;
  expect([m?.left, m?.top, m?.getPropertyValue('--altura')]).toEqual(['40px', '0px', '20px']);
});

it('R-21: as letras do título sobem em até 0,9 s, mesmo num título comprido', () => {
  tituloQueSobe(montar(`<h2>${'letras '.repeat(12)}</h2>`));
  avisar(0);
  avisar(1);
  const fins = pedidas.map(({ opcoes }) => Number(opcoes.delay) + Number(opcoes.duration));
  expect(Math.max(...fins)).toBeGreaterThan(800);
  expect(Math.max(...fins)).toBeLessThanOrEqual(900);
});

it('R-21: no fim, o título volta a ser só o texto, e não se move de novo', async () => {
  const titulo = montar(TITULO);
  const texto = titulo.firstChild;
  tituloQueSobe(titulo);
  avisar(0);
  avisar(1);
  await acabarTudo();
  expect(titulo.outerHTML).toBe(TITULO);
  expect(titulo.firstChild).toBe(texto);
  const antes = pedidas.length;
  avisar(0);
  avisar(1);
  expect(pedidas.length).toBe(antes);
});

it('R-21: o logo se forma letra por letra', () => {
  logoQueSobe(montar('<a href="#top" aria-label="Início">IVY</a>'));
  avisar(0);
  avisar(1);
  expect(letras()).toEqual(['I', 'V', 'Y']);
  expect(pedidas.map(({ opcoes }) => opcoes.delay)).toEqual([0, 70, 140]);
});

const LISTA = '<ul><li><a href="#a">a</a></li><li><a href="#b">b</a></li><li>c</li></ul>';

it('R-21: os blocos esperam fora da tela e entram um depois do outro', async () => {
  const lista = montar(LISTA);
  blocosEmSequencia(lista);
  avisar(0);
  expect(esperando()).toBe(3);
  avisar(0.01);
  expect(esperando()).toBe(0);
  expect(pedidas.map(({ alvo }) => alvo)).toEqual([...lista.children]);
  expect(pedidas.map(({ opcoes }) => opcoes.delay)).toEqual([0, 45, 90]);
  await acabarTudo();
  expect(lista.outerHTML).toBe(LISTA);
});

it('R-14: o grupo só fica marcado, para o navegador não segurar a rolagem por ele, enquanto entra', async () => {
  const lista = montar(LISTA);
  blocosEmSequencia(lista);
  avisar(0);
  expect(lista.dataset.entrando).toBeUndefined();
  avisar(1);
  expect(lista.dataset.entrando).toBe('');
  await acabarTudo();
  expect(lista.dataset.entrando).toBeUndefined();
});

it.each([
  ['reduzir o movimento', () => preferencia.dispatchEvent(new Event('change'))],
  ['desmontar', (desligar: () => void) => desligar()],
])('R-14: ao %s no meio da entrada, o grupo deixa de ficar marcado', (_, interromper) => {
  const lista = montar(LISTA);
  const desligar = blocosEmSequencia(lista);
  avisar(0);
  avisar(1);
  expect(lista.dataset.entrando).toBe('');
  interromper(desligar);
  expect(lista.outerHTML).toBe(LISTA);
});

it('R-21: numa lista comprida, o último bloco não espera mais que 0,4 s', () => {
  blocosEmSequencia(montar(`<ul>${'<li>a</li>'.repeat(20)}</ul>`));
  avisar(0);
  avisar(1);
  expect(pedidas.at(-1)?.opcoes.delay).toBe(400);
});

it('R-14: o foco num bloco que espera mostra todos na hora, sem movimento', () => {
  const lista = montar(LISTA);
  blocosEmSequencia(lista);
  avisar(0);
  lista.querySelector('a')?.focus();
  expect(esperando()).toBe(0);
  avisar(1);
  expect(pedidas).toEqual([]);
});

it('R-14: um aviso que chega depois do foco não esconde os blocos', () => {
  const lista = montar(LISTA);
  blocosEmSequencia(lista);
  // O foco vem entre o navegador medir a lista, fora da tela, e avisar.
  const link = lista.querySelector('a');
  vi.spyOn(link as HTMLElement, 'matches').mockReturnValue(true);
  link?.dispatchEvent(new FocusEvent('focusin', { bubbles: true }));
  avisarAtrasado(0);
  expect(esperando()).toBe(0);
});

it('R-21: um aviso que chega depois de o título começar a subir não o faz subir de novo', () => {
  tituloQueSobe(montar(TITULO));
  avisar(0);
  avisar(0.5);
  const primeiras = pedidas.length;
  avisarAtrasado(0.8);
  expect(pedidas).toHaveLength(primeiras);
  expect(document.querySelectorAll('.letras')).toHaveLength(1);
});

it('R-14: o foco num bloco que ainda entra o põe no lugar na hora', () => {
  const lista = montar(LISTA);
  blocosEmSequencia(lista);
  avisar(0);
  avisar(1);
  lista.querySelector('a')?.focus();
  expect(pedidas.map(({ cancelada }) => cancelada)).toEqual([true, true, true]);
});

const apertar = (alvo: Element | null, button = 0) =>
  alvo?.dispatchEvent(Object.assign(new Event('pointerdown', { bubbles: true }), { button }));
const estados = () => pedidas.map(({ estado }) => estado);

it('R-14: o aperto num bloco que espera mostra todos na hora, e nenhum sai do lugar depois', () => {
  const lista = montar(LISTA);
  blocosEmSequencia(lista);
  avisar(0);
  apertar(lista.querySelector('a'));
  expect(esperando()).toBe(0);
  avisarAtrasado(1);
  expect(pedidas).toEqual([]);
});

it('R-14: o botão direito num bloco que espera não tira a entrada', () => {
  const lista = montar(LISTA);
  blocosEmSequencia(lista);
  avisar(0);
  apertar(lista, 2);
  expect(esperando()).toBe(3);
});

it.each(['pointerup', 'pointercancel'])(
  'R-14: a entrada para enquanto a pessoa aperta um bloco e segue no %s, sem recomeçar o que acabou',
  (soltar) => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    const lista = montar(LISTA);
    blocosEmSequencia(lista);
    avisar(0);
    avisar(1);
    if (pedidas[0]) pedidas[0].estado = 'finished';
    apertar(lista.querySelector('a'));
    expect(estados()).toEqual(['finished', 'paused', 'paused']);
    window.dispatchEvent(new Event(soltar));
    // O clique do toque ainda vem.
    expect(estados()).toEqual(['finished', 'paused', 'paused']);
    vi.advanceTimersByTime(100);
    expect(estados()).toEqual(['finished', 'running', 'running']);
  },
);

it('R-14: a pausa vale no mesmo instante, sem andar mais um quadro', () => {
  const lista = montar(LISTA);
  blocosEmSequencia(lista);
  avisar(0);
  avisar(1);
  apertar(lista);
  expect(pedidas.map(({ tempo }) => tempo)).toEqual([138, 138, 138]);
});

it.each([
  ['no WebKit, que desenha entre os quadros, o bloco para onde a pessoa o vê', 138, 3, 150],
  ['no fim da entrada, ele para antes de acabar: do fim, o play recomeçaria', 475, 3, 479],
  ['no Firefox, que arredonda o currentTime, o bloco não anda', 138, 0.2, 138],
])('R-14: %s', (_, tempo, volta, parado) => {
  // O último quadro foi há 12 ms.
  vi.stubGlobal('performance', { now: () => 1012 });
  Object.assign(document, { timeline: { currentTime: 1000 } });
  const lista = montar('<ul><li><a href="#a">a</a></li></ul>');
  blocosEmSequencia(lista);
  avisar(0);
  avisar(1);
  const [pedida] = pedidas;
  if (!pedida) throw new Error('sem animação');
  pedida.tempo = tempo;
  // Ao pausar, o bloco volta estes pixels.
  pedida.alvo.getBoundingClientRect = () =>
    new DOMRect(0, pedida.estado === 'running' ? 0 : volta, 300, 44);
  apertar(lista);
  expect(pedida.tempo).toBe(parado);
});

it('R-14: sem o aviso de que a pessoa soltou, a entrada segue sozinha em 600 ms', () => {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
  const lista = montar(LISTA);
  blocosEmSequencia(lista);
  avisar(0);
  avisar(1);
  apertar(lista);
  vi.advanceTimersByTime(599);
  expect(estados()).toEqual(['paused', 'paused', 'paused']);
  vi.advanceTimersByTime(1);
  expect(estados()).toEqual(['running', 'running', 'running']);
});

it('R-14: o botão direito não para a entrada', () => {
  const lista = montar(LISTA);
  blocosEmSequencia(lista);
  avisar(0);
  avisar(1);
  apertar(lista, 2);
  expect(estados()).toEqual(['running', 'running', 'running']);
});

it('R-21: com a tela ampliada pelos dedos, os blocos e o título entram', () => {
  vi.stubGlobal('innerHeight', 200);
  blocosEmSequencia(montar(LISTA));
  avisar(0);
  avisar(0.1);
  expect(pedidas.length).toBe(3);
  tituloQueSobe(montar(TITULO));
  avisar(0);
  avisar(0.5);
  expect(pedidas.length).toBe(15);
});

it('R-14: o foco que vem do clique não encerra a entrada', () => {
  const lista = montar(LISTA);
  blocosEmSequencia(lista);
  avisar(0);
  avisar(1);
  const link = lista.querySelector('a');
  // O jsdom conta todo foco como do teclado.
  if (link) Object.assign(link, { matches: () => false });
  link?.focus();
  expect(pedidas.some(({ cancelada }) => cancelada)).toBe(false);
});

it('R-14: com movimento reduzido, nada se esconde nem se move', () => {
  preferencia.matches = true;
  tituloQueSobe(montar(TITULO));
  expect(observando).toBe(false);
  expect(esperando()).toBe(0);
});

it('R-14: se o movimento é reduzido durante a espera, o título aparece sem se mover', () => {
  tituloQueSobe(montar(TITULO));
  avisar(0);
  preferencia.matches = true;
  avisar(1);
  expect(esperando()).toBe(0);
  expect(pedidas).toEqual([]);
});

it.each([
  ['reduzir o movimento', () => preferencia.dispatchEvent(new Event('change'))],
  ['imprimir', () => window.dispatchEvent(new Event('beforeprint'))],
  [
    'mudar a largura',
    () => {
      vi.stubGlobal('innerWidth', innerWidth + 1);
      window.dispatchEvent(new Event('resize'));
    },
  ],
])('R-21, R-14: ao %s no meio, o título vai direto ao fim', (_, interromper) => {
  const titulo = montar(TITULO);
  tituloQueSobe(titulo);
  avisar(0);
  avisar(1);
  interromper();
  expect(titulo.outerHTML).toBe(TITULO);
  expect(pedidas.every(({ cancelada }) => cancelada)).toBe(true);
});

it('R-21: a barra do celular que some muda só a altura, e o título segue', () => {
  tituloQueSobe(montar(TITULO));
  avisar(0);
  avisar(1);
  window.dispatchEvent(new Event('resize'));
  expect(letras().length).toBe(12);
});

it('R-21: ao desmontar na espera, nada fica escondido nem observado', () => {
  const titulo = montar(TITULO);
  const desligar = tituloQueSobe(titulo);
  avisar(0);
  desligar();
  expect(titulo.outerHTML).toBe(TITULO);
  expect(observando).toBe(false);
});

it('R-21: ao desmontar no meio, o título volta a ser só o texto', () => {
  const titulo = montar(TITULO);
  const desligar = tituloQueSobe(titulo);
  avisar(0);
  avisar(1);
  desligar();
  expect(titulo.outerHTML).toBe(TITULO);
});

const BOTAO = '<button><svg></svg>Vamos começar</button>';
/** O jsdom não tem o tipo do ponteiro no evento de mouse. */
const chegar = (botao: Element, pointerType = 'mouse') =>
  botao.dispatchEvent(Object.assign(new Event('pointerenter'), { pointerType }));

it('R-21: quando o mouse chega, as letras do botão giram, com o ícone, e o texto volta', async () => {
  const botao = montar(BOTAO);
  letrasQueGiram(botao);
  chegar(botao);
  expect(letras().join('')).toBe('Vamoscomeçar');
  expect(pedidas.map(({ alvo }) => alvo.tagName)).toEqual([...Array(12).fill('I'), 'svg']);
  expect(botao.textContent).toBe('Vamos começar');
  await acabarTudo();
  expect(botao.outerHTML).toBe(BOTAO);
});

it('R-21: o botão sem ícone também gira', () => {
  const botao = montar('<button>Começar</button>');
  letrasQueGiram(botao);
  chegar(botao);
  expect(pedidas.length).toBe(7);
});

it('R-21: o mouse que sai e volta logo não recomeça o giro; depois, gira de novo', async () => {
  vi.useFakeTimers({ toFake: ['performance'] });
  const botao = montar(BOTAO);
  letrasQueGiram(botao);
  chegar(botao);
  vi.advanceTimersByTime(600);
  chegar(botao);
  expect(pedidas.length).toBe(13);
  vi.advanceTimersByTime(60);
  chegar(botao);
  expect(pedidas.length).toBe(26);
  expect(botao.querySelectorAll('.letras').length).toBe(1);
});

it('R-21: o toque não gira as letras', () => {
  const botao = montar(BOTAO);
  letrasQueGiram(botao);
  chegar(botao, 'touch');
  expect(pedidas).toEqual([]);
});

it('R-14: com movimento reduzido, o botão não gira', () => {
  const botao = montar(BOTAO);
  letrasQueGiram(botao);
  preferencia.matches = true;
  chegar(botao);
  expect(pedidas).toEqual([]);
});

it('R-21: desligado, o botão volta ao texto e não gira mais', () => {
  const botao = montar(BOTAO);
  const desligar = letrasQueGiram(botao);
  chegar(botao);
  desligar();
  expect(botao.outerHTML).toBe(BOTAO);
  chegar(botao);
  expect(letras()).toEqual([]);
});
