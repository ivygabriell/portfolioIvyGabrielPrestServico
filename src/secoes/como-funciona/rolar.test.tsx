// @vitest-environment jsdom
// Quando a seção rola e quando fica parada (R-09, R-14). O jsdom não mede nada: as medidas da tela
// são postas à mão, e o desenho de verdade está em tests/tela/como-funciona.spec.ts.
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { interagir } from '../../movimento/interagir';
import { pt } from '../../textos/pt';
import { ComoFunciona } from './ComoFunciona';

let permitido: EventTarget & { matches: boolean };
let raiz: Root;
let alturaDaTela: number;
let topo: number;
/** A largura das letras de cada texto de etapa, que segue a escala do desenho. */
let larguraDosTextos: (escala: number) => number;
/** A fonte do site chega. */
let chegarFonte: () => void;
let quadros: FrameRequestCallback[];
let avisarTela: ((entradas: object[]) => void)[];
let avisarMedida: () => void;
/** A tela diz se a seção está à vista. */
let avisarVista: (isIntersecting: boolean) => void;
/** Se o CSS já dá à seção a altura de quando rola, até o script decidir. */
let reservada: boolean;
const rolarPor = vi.fn<(para: { top: number }) => void>();

const secao = () => document.querySelector('section') ?? document.body;
const rolando = () => secao().hasAttribute('data-rolando');
const alta = () => rolando() || (reservada && !secao().hasAttribute('data-decidida'));
const acesas = () => document.querySelectorAll('li[data-acesa]').length;

beforeEach(() => {
  alturaDaTela = 800;
  topo = 0;
  larguraDosTextos = () => 300;
  quadros = [];
  avisarTela = [];
  rolarPor.mockClear();
  reservada = false;
  permitido = Object.assign(new EventTarget(), { matches: true });
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  vi.stubGlobal('matchMedia', (consulta: string) =>
    consulta.includes('no-preference') ? permitido : new EventTarget(),
  );
  vi.stubGlobal('scrollBy', rolarPor);
  vi.stubGlobal('requestAnimationFrame', (quadro: FrameRequestCallback) => quadros.push(quadro));
  vi.stubGlobal('cancelAnimationFrame', () => {});
  vi.stubGlobal(
    'IntersectionObserver',
    class {
      constructor(private avisar: (entradas: object[]) => void) {
        avisarTela.push(avisar);
      }
      observe(parte: Element) {
        if (parte === secao()) avisarVista = (isIntersecting) => this.avisar([{ isIntersecting }]);
      }
      disconnect() {}
    },
  );
  vi.stubGlobal(
    'ResizeObserver',
    class {
      constructor(avisar: () => void) {
        avisarMedida = avisar;
      }
      observe() {}
      disconnect() {}
    },
  );
  vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(1280);
  vi.spyOn(HTMLElement.prototype, 'clientHeight', 'get').mockImplementation(() => alturaDaTela);
  vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockReturnValue(40);
  vi.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockReturnValue(56);
  // A linha de quem já tem algo pronto fica perto do pé da tela; o título, no alto.
  vi.spyOn(HTMLElement.prototype, 'offsetTop', 'get').mockImplementation(function (
    this: HTMLElement,
  ) {
    return this.matches('.como-pronto') ? alturaDaTela - 116 : 0;
  });
  // Parada, a seção tem 700 px; rolando, uma tela e mais 3.000 px.
  vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(
    () => new DOMRect(0, topo, 1280, alta() ? alturaDaTela + 3000 : 700),
  );
  // O jsdom não tem estas duas medidas.
  Range.prototype.getBoundingClientRect = () => {
    const palco = document.querySelector<HTMLElement>('.como-palco');
    return new DOMRect(0, 0, larguraDosTextos(Number(palco?.style.getPropertyValue('--k'))), 40);
  };
  const ready = new Promise<void>((pronta) => (chegarFonte = pronta));
  Object.defineProperty(document, 'fonts', { configurable: true, value: { ready } });
  document.body.innerHTML = '<div></div>';
  raiz = createRoot(document.querySelector('div') ?? document.body);
});
afterEach(async () => {
  await act(async () => raiz.unmount());
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

/** A página abre, a pessoa interage, e o arquivo do movimento chega. */
async function abrir() {
  await act(async () => raiz.render(<ComoFunciona textos={pt} />));
  await act(interagir);
}
/** O mesmo, com a seção fora da tela, como em quase toda visita. */
async function montar() {
  await abrir();
  await act(async () => avisarVista(false));
}
const mudarPermissao = (matches: boolean) =>
  act(async () => {
    permitido.matches = matches;
    permitido.dispatchEvent(new Event('change'));
  });
const reduzir = () => mudarPermissao(false);
const liberar = () => mudarPermissao(true);

it('R-09: com o movimento permitido, a seção rola, com o bot', async () => {
  await montar();
  expect(rolando()).toBe(true);
  expect(document.querySelectorAll('.bot')).toHaveLength(1);
});

it('R-09: a rolagem acende os textos, e voltar os apaga', async () => {
  await montar();
  const rolarAte = (rolado: number) => {
    topo = -rolado;
    quadros.splice(0).forEach((quadro) => quadro(performance.now()));
    return acesas();
  };
  avisarTela.forEach((avisar) => avisar([{ isIntersecting: true, intersectionRatio: 1 }]));
  expect([0, 1000, 3000, 1000, 0].map(rolarAte)).toEqual([1, 2, 4, 2, 1]);
});

it('R-14: com o movimento reduzido, a seção fica parada, sem bot', async () => {
  permitido.matches = false;
  await montar();
  expect(rolando()).toBe(false);
  expect(document.querySelector('.bot')).toBeNull();
});

it('R-14: reduzir o movimento depois volta às etapas prontas, no começo da seção', async () => {
  await montar();
  topo = -1500;
  await reduzir();
  expect(rolando()).toBe(false);
  expect(document.querySelector('.bot')).toBeNull();
  expect(rolarPor.mock.lastCall?.[0]).toMatchObject({ top: -1500 });
});

it('R-14: sem espaço para o desenho, a seção fica parada até a janela crescer', async () => {
  alturaDaTela = 400;
  await montar();
  expect(rolando()).toBe(false);
  expect(document.querySelector('.bot')).toBeNull();
  alturaDaTela = 800;
  await act(async () => dispatchEvent(new Event('resize')));
  expect(rolando()).toBe(true);
});

// Sem os textos, a escala é 0,86; com eles, o desenho encolhe e para em 0,78.
it('R-09: o texto que só cabe na escala em que o desenho fica deixa a seção rolar', async () => {
  larguraDosTextos = (escala) => (escala > 0.8 ? 900 : 300);
  await montar();
  expect(rolando()).toBe(true);
});

it('R-09: o texto que entraria na etapa seguinte, na escala em que o desenho fica, deixa a seção parada', async () => {
  larguraDosTextos = (escala) => (escala > 0.8 ? 300 : 900);
  await montar();
  expect(rolando()).toBe(false);
  expect(document.querySelector('.bot')).toBeNull();
});

it('R-09: a fonte que chega depois e alarga os textos deixa a seção parada', async () => {
  await montar();
  larguraDosTextos = () => 900;
  await act(async () => chegarFonte());
  expect(rolando()).toBe(false);
});

it('R-14: a fonte que chega depois de o movimento ser reduzido não muda nada', async () => {
  await montar();
  await reduzir();
  const palco = document.querySelector<HTMLElement>('.como-palco');
  palco?.style.setProperty('--k', 'intocada');
  await act(async () => chegarFonte());
  expect(palco?.style.getPropertyValue('--k')).toBe('intocada');
});

it('R-14: a janela que encolhe no meio da rolagem deixa a seção parada', async () => {
  await montar();
  alturaDaTela = 400;
  await act(async () => avisarMedida());
  expect(rolando()).toBe(false);
});

it('R-14: girar o celular perto do fim da seção leva ao começo das etapas prontas', async () => {
  await montar();
  avisarTela.forEach((avisar) => avisar([{ isIntersecting: true, intersectionRatio: 1 }]));
  const passarQuadro = () => quadros.splice(0).forEach((quadro) => quadro(performance.now()));
  topo = -3050;
  passarQuadro();
  // Deitada, a tela encolhe a seção antes de o script saber: a mesma rolagem já passa quase toda ela.
  alturaDaTela = 400;
  passarQuadro();
  await act(async () => avisarMedida());
  expect(rolando()).toBe(false);
  expect(rolarPor.mock.lastCall?.[0]).toMatchObject({ top: -3050 });
});

it('R-15: a seção que cresce acima da tela não tira do lugar o que a pessoa vê', async () => {
  topo = -700;
  await montar();
  // 3.800 px no lugar de 700.
  expect(rolarPor.mock.lastCall?.[0]).toMatchObject({ top: 3100 });
});

it('R-14: a medida que avisa antes da janela, ao girar o celular, também deixa a seção parada', async () => {
  await montar();
  alturaDaTela = 400;
  // Os dois avisos chegam antes de o React desenhar de novo.
  await act(async () => {
    avisarMedida();
    dispatchEvent(new Event('resize'));
  });
  expect(rolando()).toBe(false);
});

it('R-14: a janela que encolhe e volta antes de o React desenhar deixa a seção rolando', async () => {
  await montar();
  // Num aparelho lento, os avisos da ida e da volta chegam antes de o React desenhar de novo.
  await act(async () => {
    alturaDaTela = 400;
    dispatchEvent(new Event('resize'));
    avisarMedida();
    alturaDaTela = 800;
    dispatchEvent(new Event('resize'));
  });
  expect(rolando()).toBe(true);
});

it('R-14: a janela que encolhe e volta enquanto a seção liga deixa a seção rolando', async () => {
  await abrir();
  // A seção decide com espaço, e a janela encolhe antes de o React desenhar.
  await act(async () => {
    avisarVista(false);
    alturaDaTela = 400;
  });
  // A janela volta antes de o navegador avisar que ela encolheu: só chega o aviso da volta.
  alturaDaTela = 800;
  await act(async () => dispatchEvent(new Event('resize')));
  expect(rolando()).toBe(true);
});

it('R-14: a janela que encolhe sem aviso e depois avisa que voltou deixa a seção rolando', async () => {
  await montar();
  alturaDaTela = 400;
  await act(async () => avisarMedida());
  expect(rolando()).toBe(false);
  alturaDaTela = 800;
  await act(async () => dispatchEvent(new Event('resize')));
  expect(rolando()).toBe(true);
});

it('R-09: se o script roda antes de o CSS chegar, a seção liga quando ele chega', async () => {
  // Sem o CSS, a janela não tem altura. No WebKit acontece, uma vez ou outra.
  alturaDaTela = 0;
  await montar();
  expect(rolando()).toBe(false);
  // Sem decidir nada: a altura reservada tem de estar lá quando o CSS chegar.
  expect(secao().hasAttribute('data-decidida')).toBe(false);
  alturaDaTela = 800;
  await act(async () => dispatchEvent(new Event('load')));
  expect(rolando()).toBe(true);
});

it('R-15: com a altura já reservada no CSS, ligar a seção não mexe na página', async () => {
  reservada = true;
  topo = -3500;
  await montar();
  expect(rolando()).toBe(true);
  // Nem com zero: no WebKit, isso corta a rolagem animada da pessoa.
  expect(rolarPor).not.toHaveBeenCalled();
});

it('R-15: mudar a janela com a seção à vista não troca as etapas prontas', async () => {
  await abrir();
  await act(async () => avisarVista(true));
  alturaDaTela = 900;
  await act(async () => dispatchEvent(new Event('resize')));
  expect(rolando()).toBe(false);
});

it('R-14, R-15: reduzir o movimento não tira do lugar quem está abaixo da seção', async () => {
  topo = -3500;
  await montar();
  rolarPor.mockClear();
  await reduzir();
  expect(rolando()).toBe(false);
  // De 3.800 px para os 700 da seção parada.
  expect(rolarPor).toHaveBeenCalledExactlyOnceWith({ top: -3100, behavior: 'instant' });
});

it('R-15: se o desenho não cabe, a altura reservada sai, e quem estava abaixo fica onde está', async () => {
  reservada = true;
  alturaDaTela = 400;
  topo = -3300;
  await montar();
  expect(rolando()).toBe(false);
  // De 3.400 px para os 700 da seção parada.
  expect(rolarPor.mock.lastCall?.[0]).toMatchObject({ top: -2700 });
});

it('R-15: quem libera o movimento depois não é tirado do lugar pela altura reservada', async () => {
  permitido.matches = false;
  topo = -700;
  await montar();
  // Liberado, o CSS reservaria a altura antes de o script segurar a página.
  reservada = true;
  await liberar();
  expect(rolando()).toBe(true);
  expect(rolarPor.mock.lastCall?.[0]).toMatchObject({ top: 3100 });
});

it('R-15: com a seção à vista, as etapas prontas ficam até ela sair da tela', async () => {
  await abrir();
  await act(async () => avisarVista(true));
  expect(rolando()).toBe(false);
  expect(secao().hasAttribute('data-decidida')).toBe(false);
  await act(async () => avisarVista(false));
  expect(rolando()).toBe(true);
});

it('R-14: a barra do navegador que some não faz a seção sem espaço tentar de novo', async () => {
  alturaDaTela = 400;
  await montar();
  const tentar = vi.spyOn(secao(), 'toggleAttribute');
  vi.stubGlobal('innerHeight', 900);
  await act(async () => dispatchEvent(new Event('resize')));
  expect(tentar).not.toHaveBeenCalled();
});

it('R-15: antes de a pessoa chegar à seção, a página não rola sozinha', async () => {
  topo = 900;
  await montar();
  expect(rolarPor).not.toHaveBeenCalled();
});
