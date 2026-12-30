// @vitest-environment jsdom
// A escolha do serviço no topo (R-07). O jsdom não desenha: o movimento, as medidas e a cor de
// verdade estão em tests/tela/topo.spec.ts.
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { cabecaDe } from '../../../tests/textos/cabeca';
import { ouvirPagina } from '../../som/ouvinte';
import { en } from '../../textos/en';
import { pt } from '../../textos/pt';
import type { Textos } from '../../textos/tipos';
import { Topo } from './Topo';

let desmontar = () => {};
beforeEach(() => {
  // No jsdom, as telas esperariam para sempre: src/aparelhos/LEIA.md.
  vi.stubEnv('SSR', true);
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  // Sem movimento: aqui só interessa o que a escolha mostra.
  vi.stubGlobal('matchMedia', () => Object.assign(new EventTarget(), { matches: true }));
  vi.stubGlobal(
    'IntersectionObserver',
    class {
      observe() {}
      disconnect() {}
      takeRecords() {
        return [];
      }
    },
  );
});
afterEach(() => {
  desmontar();
  Reflect.deleteProperty(Element.prototype, 'animate');
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

function montar(textos: Textos) {
  const lugar = document.createElement('div');
  document.body.replaceChildren(lugar);
  const raiz = createRoot(lugar);
  act(() => raiz.render(<Topo textos={textos} />));
  desmontar = () => {
    desmontar = () => {};
    act(() => raiz.unmount());
  };
}

const texto = (seletor: string) => document.querySelector(seletor)?.textContent;
const botoes = () => [
  ...document.querySelectorAll<HTMLButtonElement>('.topo-escolha [aria-pressed]'),
];
const escolher = (nome: string) =>
  act(() =>
    botoes()
      .find((botao) => botao.textContent === nome)
      ?.click(),
  );
/** O que está à vista: o começo da frase, a cor da seção e os botões marcados. */
const estado = () => ({
  palavra: texto('.topo-entra'),
  cor: document.querySelector<HTMLElement>('.topo')?.dataset.servico,
  marcados: botoes()
    .filter((botao) => botao.getAttribute('aria-pressed') === 'true')
    .map((botao) => botao.textContent),
});

it('R-03: em português, a seção mostra o título, o apoio e a linha do botão aprovados', () => {
  expect(cabecaDe(<Topo textos={pt} />)).toEqual([
    // O leitor de tela lê a primeira; a outra é a que troca, e só se vê.
    'A tecnologia certa para a sua empresa começa aqui. A tecnologia certa para a sua empresa começa aqui.',
    'Construo IA, automações, sistemas e sites para o jeito como a sua empresa trabalha.',
    'Uma conversa de 30 minutos pelo WhatsApp.',
  ]);
});

it('R-03: em inglês, a seção mostra o título, o apoio e a linha do botão aprovados', () => {
  expect(cabecaDe(<Topo textos={en} />)).toEqual([
    'The right technology for your company starts here. The right technology for your company starts here.',
    'I build AI, automation, systems and websites around the way your company works.',
    'A 30-minute conversation on WhatsApp.',
  ]);
});

it.each([pt, en])('R-07: os serviços em $lang vêm na ordem aprovada', (textos) => {
  montar(textos);
  const { ia, automacao, sistema, atendimento, site } = textos.topo.servicos;
  expect(botoes().map((botao) => botao.textContent)).toEqual(
    [ia, automacao, sistema, atendimento, site].map(({ nome }) => nome),
  );
});

const SERVICOS = ['ia', 'automacao', 'sistema', 'atendimento', 'site'] as const;
const CASOS = [pt, en].flatMap((textos) =>
  SERVICOS.map((servico) => ({
    textos,
    servico,
    lang: textos.lang,
    ...textos.topo.servicos[servico],
  })),
);

it.each(CASOS)(
  'R-07: escolher $nome, em $lang, troca a palavra e a cor e marca só o botão dele',
  ({ textos, servico, nome, palavra }) => {
    montar(textos);
    escolher(nome);
    expect(estado()).toEqual({ palavra, cor: servico, marcados: [nome] });
  },
);

it.each([pt, en])(
  'R-07, R-14: o HTML em $lang já traz a frase do começo completa, sem nada marcado nem em linha',
  (textos) => {
    const html = renderToStaticMarkup(<Topo textos={textos} />);
    document.body.innerHTML = html;
    expect(estado()).toEqual({
      palavra: textos.topo.frase[0],
      cor: 'ia',
      marcados: [],
    });
    expect(html).not.toContain('style=');
  },
);

it.each([
  { textos: pt, lang: pt.lang, etiqueta: 'Ivy Gabriel · Engenheiro de Software' },
  { textos: en, lang: en.lang, etiqueta: 'Ivy Gabriel · Software Engineer' },
])(
  'R-07: em $lang, a foto tem a descrição aprovada, em português, e a etiqueta diz o nome e a profissão',
  ({ textos, etiqueta }) => {
    montar(textos);
    const foto = document.querySelector<HTMLImageElement>('.foto');
    expect([foto?.alt, foto?.lang]).toEqual(['Foto de Ivy Gabriel de perfil', 'pt-BR']);
    expect(texto('.topo-etiqueta')).toBe(etiqueta);
  },
);

it('R-22: cada serviço clicado faz a nota dele, e o que já está escolhido, o toque curto', () => {
  const tocar = vi.fn();
  const calar = ouvirPagina({ acordar() {}, conferirAba() {}, tocar });
  montar(pt);
  ['IA', 'Automação', 'Sistema', 'Atendimento', 'Site', 'Site'].forEach(escolher);
  calar();
  expect(tocar.mock.calls).toEqual([
    ['servico', 0],
    ['servico', 1],
    ['servico', 2],
    ['servico', 3],
    ['servico', 4],
    ['passo', undefined],
  ]);
});

it('R-07: escolher o serviço que já está à vista não troca nada', () => {
  montar(pt);
  escolher('Site');
  expect(texto('.topo-sai')).toBe('A tecnologia certa');
  escolher('Site');
  expect(texto('.topo-sai')).toBe('A tecnologia certa');
});

/** Permite o movimento e põe um animate falso, que o jsdom não tem. */
function comMovimento() {
  const preferencia = Object.assign(new EventTarget(), { matches: false });
  vi.stubGlobal('matchMedia', () => preferencia);
  /** O que começou e ainda não foi interrompido. */
  const correndo = new Set<Element>();
  const cancelar = vi.fn((elemento: Element) => correndo.delete(elemento));
  Element.prototype.animate = function () {
    correndo.add(this);
    return { cancel: () => cancelar(this) } as unknown as Animation;
  };
  const preferirReduzido = (matches: boolean) => {
    preferencia.matches = matches;
    act(() => void preferencia.dispatchEvent(new Event('change')));
  };
  return { correndo, cancelar, preferirReduzido };
}

it('R-07: uma escolha no meio da troca interrompe a anterior e anima só a nova', () => {
  const { correndo } = comMovimento();
  montar(pt);
  escolher('Sistema');
  // Cada letra, a palavra e a pílula.
  expect(correndo.size).toBe('Atecnologiacerta'.length + 'Osistemacerto'.length + 2);
  escolher('IA');
  expect(correndo.size).toBe('Osistemacerto'.length + 'AIAcerta'.length + 2);
  desmontar();
  expect(correndo.size).toBe(0);
});

it('R-14: o movimento reduzido ligado no meio da troca vai direto ao fim dela', () => {
  const { correndo, preferirReduzido } = comMovimento();
  montar(pt);
  escolher('Sistema');
  preferirReduzido(false);
  expect(correndo.size).toBeGreaterThan(0);
  preferirReduzido(true);
  expect(correndo.size).toBe(0);
  expect(texto('.topo-entra')).toBe('O sistema certo');
});

it('R-14: depois que o topo sai, a preferência de movimento não chama mais a troca', () => {
  const { cancelar, preferirReduzido } = comMovimento();
  montar(pt);
  escolher('Sistema');
  desmontar();
  cancelar.mockClear();
  preferirReduzido(true);
  expect(cancelar).not.toHaveBeenCalled();
});

/** As telas montadas, com a escolhida e a que entra em movimento. */
const telas = () =>
  [...document.querySelectorAll<HTMLElement>('.topo-tela')].map(({ dataset }) => dataset);

it.each([pt, en])(
  'R-07: as cinco telas estão prontas no HTML em $lang, e só a da IA à vista',
  (textos) => {
    document.body.innerHTML = renderToStaticMarkup(<Topo textos={textos} />);
    const prontas = [...document.querySelectorAll('.topo-tela')].map((lugar) => [
      lugar.querySelector('.tela')?.className.replace(/^tela tela-de-/, ''),
      lugar.getAttribute('data-escolhida'),
    ]);
    expect(prontas).toEqual([
      ['notebook tela-ia', 'true'],
      ['notebook tela-auto', 'false'],
      ['notebook tela-sistema', 'false'],
      ['celular', 'false'],
      ['notebook tela-site', 'false'],
    ]);
    expect(texto('.topo-marca')).toBe(textos.topo.marca);
  },
);

it('R-07: cada escolha mostra só a tela do serviço, e a troca de tela entra em movimento', () => {
  montar(pt);
  const vistas = ['Automação', 'Sistema', 'Atendimento', 'Site', 'IA'].map((nome) => {
    escolher(nome);
    return telas().map(({ escolhida, entra }) => `${escolhida} ${entra}`);
  });
  const so = (qual: number) =>
    Array.from({ length: 5 }, (_, i) => (i === qual ? 'true true' : 'false undefined'));
  expect(vistas).toEqual([so(1), so(2), so(3), so(4), so(0)]);
});

it('R-07: da frase do começo para a IA, a tela é a mesma e não entra de novo', () => {
  montar(pt);
  escolher('IA');
  expect(telas()[0]).toMatchObject({ escolhida: 'true' });
  expect(telas()[0]?.entra).toBeUndefined();
});
