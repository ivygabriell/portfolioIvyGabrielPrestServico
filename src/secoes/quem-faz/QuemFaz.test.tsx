// @vitest-environment jsdom
// Os quatro verbos e a passagem automática (R-11), com o relógio simulado. O jsdom não tem
// observador de tela nem preferência de movimento: os dois são trocados aqui. O navegador de
// verdade está em tests/tela/quem-faz.spec.ts.
import { readFileSync } from 'node:fs';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { en } from '../../textos/en';
import { pt } from '../../textos/pt';
import { QuemFaz } from './QuemFaz';

type Avisar = (parte: number) => void;
let observadores: Avisar[];
let preferencia: EventTarget & { matches: boolean };
let raiz: Root;

beforeEach(async () => {
  vi.useFakeTimers();
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  observadores = [];
  vi.stubGlobal(
    'IntersectionObserver',
    class {
      avisar: Avisar;
      constructor(aoMudar: (entradas: object[]) => void, { threshold = 0 } = {}) {
        let antes = '';
        // Como o navegador, só avisa quando a cena entra, sai ou cruza o limite pedido.
        this.avisar = (parte) => {
          const agora = `${parte > 0} ${parte >= threshold}`;
          if (agora !== antes) aoMudar([{ isIntersecting: parte > 0, intersectionRatio: parte }]);
          antes = agora;
        };
      }
      observe() {
        observadores.push(this.avisar);
      }
      takeRecords() {
        return [];
      }
      disconnect() {
        observadores = observadores.filter((avisar) => avisar !== this.avisar);
      }
    },
  );
  preferencia = Object.assign(new EventTarget(), { matches: false });
  vi.stubGlobal('matchMedia', () => preferencia);
  document.body.innerHTML = '<div></div>';
  raiz = createRoot(document.querySelector('div') ?? document.body);
  await act(async () => raiz.render(<QuemFaz titulo="Quem faz" textos={pt.quem} pedir="Pedir" />));
});

afterEach(async () => {
  await act(async () => raiz.unmount());
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

const verbos = () => [...document.querySelectorAll<HTMLElement>('.quem-verbos button')];
const passar = (ms: number) => act(async () => vi.advanceTimersByTime(ms));
/** Quanto do painel está na tela, de 0 a 1. */
const porNaTela = (parte: number) =>
  act(async () => [...observadores].forEach((avisar) => avisar(parte)));
const clicar = (i: number) => act(async () => verbos()[i]?.click());
const passarOPonteiro = (tipo: string, i: number, pointerType: string, movementX = 0) =>
  act(async () => {
    const evento = new MouseEvent(tipo, { bubbles: true, movementX });
    verbos()[i]?.dispatchEvent(Object.assign(evento, { pointerType }));
  });
const mover = (i: number, pointerType = 'mouse') =>
  passarOPonteiro('pointermove', i, pointerType, 3);

/** O que está à vista: o verbo, a frase, a cor do painel, o objeto e o bot. */
const aVista = () => ({
  verbo: verbos()
    .filter((botao) => botao.getAttribute('aria-pressed') === 'true')
    .map((botao) => botao.textContent),
  frase: document.querySelector('.quem-ativo p')?.textContent,
  painel: document.querySelector('.quem-painel')?.className,
  objeto: [...document.querySelectorAll('.quem-objeto-ativo')].map(({ classList }) => classList[1]),
  bot: document.querySelector('.bot')?.classList[1],
});
const verbo = () => aVista().verbo.join();

const [conversa, desenha, constroi, entrega] = pt.quem.passos;
const CONVERSA = {
  verbo: [conversa.nome],
  frase: conversa.texto,
  painel: 'quem-painel quem-cobalto',
  objeto: ['quem-balao'],
  bot: 'bot-mostarda',
};

it('R-11: começa no primeiro verbo', () => {
  expect(aVista()).toEqual(CONVERSA);
});

it('R-11: Desenha troca a frase, a cor, o objeto e o bot', async () => {
  await clicar(1);
  expect(aVista()).toEqual({
    verbo: [desenha.nome],
    frase: desenha.texto,
    painel: 'quem-painel quem-mostarda',
    objeto: ['quem-esboco'],
    bot: 'bot-tinta',
  });
});

it('R-11: Constrói troca a frase, a cor, o objeto e o bot', async () => {
  await clicar(2);
  expect(aVista()).toEqual({
    verbo: [constroi.nome],
    frase: constroi.texto,
    painel: 'quem-painel quem-laranja',
    objeto: ['quem-blocos'],
    bot: 'bot-tinta',
  });
});

it('R-11: Entrega troca a frase, a cor, o objeto e o bot', async () => {
  await clicar(3);
  expect(aVista()).toEqual({
    verbo: [entrega.nome],
    frase: entrega.texto,
    painel: 'quem-painel quem-verde',
    objeto: ['quem-feito'],
    bot: 'bot-mostarda',
  });
});

it('R-11: com metade do painel na tela, passa uma vez pelos quatro e termina no primeiro', async () => {
  const vistos = [];
  await porNaTela(0.5);
  for (let i = 0; i < 5; i += 1) {
    await passar(1000);
    vistos.push(verbo());
    await passar(900);
  }
  expect(vistos).toEqual(['Conversa', 'Desenha', 'Constrói', 'Entrega', 'Conversa']);
  await passar(20_000);
  expect(aVista()).toEqual(CONVERSA);
});

it('R-11: a passagem não recomeça quando o painel volta à tela', async () => {
  await porNaTela(1);
  await passar(8000);
  await porNaTela(0);
  await porNaTela(1);
  await passar(2500);
  expect(verbo()).toBe('Conversa');
});

it('R-11: com menos de metade do painel na tela, a passagem espera', async () => {
  await porNaTela(0.4);
  await passar(2500);
  expect(verbo()).toBe('Conversa');
  await porNaTela(0.6);
  await passar(2500);
  expect(verbo()).toBe('Desenha');
});

it('R-11: escolher um verbo para a passagem', async () => {
  await porNaTela(1);
  await passar(2500);
  await clicar(3);
  await passar(20_000);
  expect(verbo()).toBe('Entrega');
});

it('R-11: tocar no verbo já ativo também para a passagem', async () => {
  await porNaTela(1);
  await passar(2500);
  await clicar(1);
  await passar(20_000);
  expect(verbo()).toBe('Desenha');
});

it('R-11: quem escolheu antes de o painel aparecer não vê a passagem', async () => {
  await clicar(2);
  await porNaTela(1);
  await passar(20_000);
  expect(verbo()).toBe('Constrói');
});

it('R-11: a escolha continua quando o painel sai da tela logo depois', async () => {
  await porNaTela(1);
  await passar(2500);
  await clicar(3);
  await porNaTela(0);
  expect(verbo()).toBe('Entrega');
});

it('R-06, R-11: fora da tela, a passagem acaba no primeiro verbo', async () => {
  await porNaTela(1);
  await passar(2500);
  await porNaTela(0);
  expect(verbo()).toBe('Conversa');
});

it('R-14: com movimento reduzido, nada passa sozinho, e a escolha responde', async () => {
  preferencia.matches = true;
  await porNaTela(1);
  await passar(20_000);
  expect(verbo()).toBe('Conversa');
  await clicar(1);
  expect(verbo()).toBe('Desenha');
});

it('R-14: o foco do teclado num verbo para a passagem', async () => {
  await porNaTela(1);
  await passar(2500);
  await act(async () => verbos()[0]?.focus());
  await passar(20_000);
  expect(verbo()).toBe('Desenha');
});

it('R-11: o mouse levado até um verbo o escolhe em 140 ms', async () => {
  await mover(2);
  await passar(100);
  await mover(2);
  await passar(39);
  expect(verbo()).toBe('Conversa');
  await passar(1);
  expect(verbo()).toBe('Constrói');
});

it('R-11: o mouse que só atravessa um verbo não o escolhe', async () => {
  await mover(2);
  await passar(100);
  await passarOPonteiro('pointerout', 2, 'mouse');
  await passar(1000);
  expect(verbo()).toBe('Conversa');
});

it('R-11: o mouse que volta a um verbo o escolhe de novo', async () => {
  await mover(2);
  await passar(140);
  await passarOPonteiro('pointerout', 2, 'mouse');
  await clicar(0);
  await mover(2);
  await passar(140);
  expect(verbo()).toBe('Constrói');
});

it('R-11: o verbo que desliza até o mouse parado não corta a passagem', async () => {
  await porNaTela(1);
  await passar(2000);
  await passarOPonteiro('pointerover', 1, 'mouse');
  await passarOPonteiro('pointermove', 1, 'mouse');
  await passar(1900);
  expect(verbo()).toBe('Constrói');
});

it('R-11: a escolha do teclado vale mais que o mouse que acabou de chegar a outro verbo', async () => {
  await mover(2);
  await passar(100);
  await clicar(3);
  await passar(1000);
  await mover(2);
  await passar(1000);
  expect(verbo()).toBe('Entrega');
});

it('R-11: o dedo que passa por um verbo não o escolhe', async () => {
  await mover(2, 'touch');
  await passar(1000);
  expect(verbo()).toBe('Conversa');
});

it('R-06: ao trocar de verbo, o bot pula', async () => {
  const altura = () =>
    Number(document.querySelector<HTMLElement>('.bot')?.style.getPropertyValue('--altura'));
  await porNaTela(0.3);
  await passar(100);
  expect(altura()).toBe(0);
  await clicar(1);
  await passar(200);
  expect(altura()).toBeGreaterThan(40);
});

it('R-06: um toque no bot faz ele pular mais baixo que na troca de verbo', async () => {
  const altura = () =>
    Number(document.querySelector<HTMLElement>('.bot')?.style.getPropertyValue('--altura'));
  await porNaTela(0.3);
  await act(async () => document.querySelector<HTMLElement>('.bot')?.click());
  await passar(170);
  expect(altura()).toBeGreaterThan(15);
  expect(altura()).toBeLessThan(25);
});

it('R-06: com o ponteiro longe, o bot olha para a imagem', async () => {
  const olhos = () => document.querySelector('.bot path')?.getAttribute('d');
  const painel = document.querySelector('.quem-painel');
  await porNaTela(0.3);
  await passar(1500);
  const deFrente = olhos();
  // O jsdom não mede nada: o painel passa a ter tamanho, e o bot fica no canto dele.
  vi.spyOn(painel ?? document.body, 'getBoundingClientRect').mockReturnValue(
    new DOMRect(0, 0, 600, 600),
  );
  await passar(1500);
  expect(olhos()).not.toBe(deFrente);
});

it('R-06, R-11: ao sair da página, nada fica observando, esperando nem pedindo quadros', async () => {
  await porNaTela(1);
  await passar(2500);
  await mover(2);
  await act(async () => raiz.render(null));
  expect(observadores).toEqual([]);
  expect(vi.getTimerCount()).toBe(0);
});

it.each([pt, en])('R-11: a imagem tem descrição, largura e altura, em $lang', ({ quem }) => {
  const html = renderToStaticMarkup(<QuemFaz titulo="" textos={quem} pedir="" />);
  const imagem = new DOMParser().parseFromString(html, 'text/html').querySelector('img');
  expect(imagem?.alt).toBe(quem.foto);
  expect([imagem?.width, imagem?.height]).toEqual([756, 652]);
  expect(imagem?.getAttribute('src')).toBe('/silhueta.svg');
});

it('R-01: a silhueta é só um círculo e um retângulo, do tamanho declarado', () => {
  const arquivo = readFileSync('public/silhueta.svg', 'utf8');
  const { documentElement: svg } = new DOMParser().parseFromString(arquivo, 'image/svg+xml');
  const partes = [...svg.querySelectorAll('*')];
  expect(partes.map(({ tagName }) => tagName)).toEqual(['g', 'circle', 'rect']);
  expect([svg.getAttribute('width'), svg.getAttribute('height')]).toEqual(['756', '652']);
  // Fora o endereço do SVG, só números e a cor: nada de texto, link, imagem embutida nem metadado.
  const valores = [svg, ...partes].flatMap(({ attributes }) => [...attributes].map((a) => a.value));
  expect(valores.join(' ')).toMatch(/^http:\/\/www\.w3\.org\/2000\/svg [\d #A-F]+$/);
  expect(arquivo.replace(/<[^>!?]+>/g, '').trim()).toBe('');
});
