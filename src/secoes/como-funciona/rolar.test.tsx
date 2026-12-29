// @vitest-environment jsdom
// Quando a seção rola e quando fica parada (R-09, R-14). O jsdom não mede nada: as medidas da tela
// são postas à mão, e o desenho de verdade está em tests/tela/como-funciona.spec.ts.
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { pt } from '../../textos/pt';
import { ComoFunciona } from './ComoFunciona';

let permitido: EventTarget & { matches: boolean };
let raiz: Root;
let alturaDaTela: number;
let topo: number;
let quadros: FrameRequestCallback[];
let avisarTela: ((entradas: object[]) => void)[];
let avisarMedida: () => void;
const rolarPor = vi.fn();
const rolarPara = vi.fn();

const secao = () => document.querySelector('section') ?? document.body;
const rolando = () => secao().hasAttribute('data-rolando');
const acesas = () => document.querySelectorAll('li[data-acesa]').length;

beforeEach(() => {
  alturaDaTela = 800;
  topo = 0;
  quadros = [];
  avisarTela = [];
  rolarPor.mockClear();
  rolarPara.mockClear();
  history.replaceState(null, '');
  permitido = Object.assign(new EventTarget(), { matches: true });
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  vi.stubGlobal('matchMedia', (consulta: string) =>
    consulta.includes('no-preference') ? permitido : new EventTarget(),
  );
  vi.stubGlobal('scrollBy', rolarPor);
  vi.stubGlobal('scrollTo', rolarPara);
  vi.stubGlobal('scrollY', 0);
  vi.stubGlobal('requestAnimationFrame', (quadro: FrameRequestCallback) => quadros.push(quadro));
  vi.stubGlobal('cancelAnimationFrame', () => {});
  vi.stubGlobal(
    'IntersectionObserver',
    class {
      constructor(avisar: (entradas: object[]) => void) {
        avisarTela.push(avisar);
      }
      observe() {}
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
  // Parada, a seção tem 700 px; rolando, uma tela e mais 3.000 px.
  vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(
    () => new DOMRect(0, topo, 1280, rolando() ? alturaDaTela + 3000 : 700),
  );
  document.body.innerHTML = '<div></div>';
  raiz = createRoot(document.querySelector('div') ?? document.body);
});
afterEach(async () => {
  await act(async () => raiz.unmount());
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

const montar = () => act(async () => raiz.render(<ComoFunciona textos={pt} />));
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

it('R-15: a página recarregada volta para onde estava, sem somar o que a seção cresceu', async () => {
  await montar();
  vi.stubGlobal('scrollY', 4500);
  dispatchEvent(new Event('pagehide'));
  await act(async () => raiz.unmount());
  raiz = createRoot(document.querySelector('div') ?? document.body);
  // O navegador já repôs o que coube na página ainda baixa.
  vi.spyOn(document.documentElement, 'scrollHeight', 'get').mockReturnValue(2000 + innerHeight);
  vi.stubGlobal('scrollY', 2000);
  topo = -1000;
  rolarPor.mockClear();
  await montar();
  expect(rolarPara.mock.lastCall?.[0]).toMatchObject({ top: 4500 });
  expect(rolarPor).not.toHaveBeenCalled();
});

it.each(['beforeunload', 'pagehide'])('R-15: no %s, a rolagem fica anotada', async (saida) => {
  await montar();
  vi.stubGlobal('scrollY', 4500);
  dispatchEvent(new Event(saida));
  expect(history.state).toEqual({ rolagem: 4500 });
});

it('R-15: a aba que se esconde anota a rolagem', async () => {
  await montar();
  vi.stubGlobal('scrollY', 4500);
  vi.spyOn(document, 'hidden', 'get').mockReturnValue(true);
  document.dispatchEvent(new Event('visibilitychange'));
  expect(history.state).toEqual({ rolagem: 4500 });
});

it('R-15: a aba que volta a aparecer não anota nada', async () => {
  await montar();
  vi.stubGlobal('scrollY', 4500);
  vi.spyOn(document, 'hidden', 'get').mockReturnValue(false);
  document.dispatchEvent(new Event('visibilitychange'));
  expect(history.state).toBeNull();
});

it('R-15: parada, a seção apaga a anotação, que contava com ela alta', async () => {
  history.replaceState({ rolagem: 4500, outra: 1 }, '');
  alturaDaTela = 400;
  await montar();
  dispatchEvent(new Event('pagehide'));
  expect(history.state).toEqual({ outra: 1 });
});

it('R-15: quem abre com movimento reduzido e o libera depois não é levado à posição antiga', async () => {
  history.replaceState({ rolagem: 4500 }, '');
  permitido.matches = false;
  await montar();
  await liberar();
  expect(rolando()).toBe(true);
  expect(rolarPara).not.toHaveBeenCalled();
});

it('R-15: a anotação vale uma vez só', async () => {
  history.replaceState({ rolagem: 4500 }, '');
  await montar();
  expect(rolarPara).toHaveBeenCalledTimes(1);
  await reduzir();
  await liberar();
  expect(rolando()).toBe(true);
  expect(rolarPara).toHaveBeenCalledTimes(1);
});

it('R-15: quem rolou a página recarregada antes do script fica onde está', async () => {
  history.replaceState({ rolagem: 4500 }, '');
  vi.spyOn(document.documentElement, 'scrollHeight', 'get').mockReturnValue(2000 + innerHeight);
  vi.stubGlobal('scrollY', 1200);
  topo = -700;
  await montar();
  expect(rolarPara).not.toHaveBeenCalled();
  expect(rolarPor.mock.lastCall?.[0]).toMatchObject({ top: 3100 });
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
