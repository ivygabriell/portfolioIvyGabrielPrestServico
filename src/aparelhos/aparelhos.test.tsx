// @vitest-environment jsdom
// As telas dos aparelhos no HTML do build, e a ilha na hidratação (R-07, R-14, R-15). O contrato
// está em LEIA.md. No navegador, tests/tela/aparelhos.spec.ts.
import { act } from 'react';
import { hydrateRoot } from 'react-dom/client';
import { renderToString } from 'react-dom/server';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ExemploDeTela } from '../../tests/tela/apoio/exemplo-de-tela';
import { TEXTOS_DAS_TELAS } from '../textos/telas';
import { Aparelho } from './Aparelho';
import { Ilha } from './Ilha';
import { TELAS, type NomeDaTela } from './telas';

/** O elemento em que uma seção põe o aparelho, já com o HTML do build. No jsdom, SSR é falso. */
function montar(elemento: React.ReactNode) {
  const lugar = document.createElement('div');
  vi.stubEnv('SSR', true);
  lugar.innerHTML = renderToString(elemento);
  vi.unstubAllEnvs();
  return lugar;
}
/** Os textos de uma tela, também os que estão numa lista. */
const folhas = (textos: unknown): unknown[] =>
  typeof textos === 'object' && textos !== null ? Object.values(textos).flatMap(folhas) : [textos];
const partesDe = (lugar: Element) => [...lugar.querySelectorAll('.aparelho *')];

const nomes = Object.keys(TELAS) as NomeDaTela[];
const idiomas = ['pt-BR', 'en'] as const;
const casos = nomes.flatMap((tela) => idiomas.map((idioma) => ({ tela, idioma })));

describe.each(casos)('a tela $tela em $idioma', ({ tela, idioma }) => {
  const lugar = montar(<Aparelho tela={tela} idioma={idioma} />);

  it('R-07: traz todos os textos dela', () => {
    const escrito = partesDe(lugar).flatMap((parte) =>
      [...parte.childNodes]
        .filter((no) => no.nodeType === Node.TEXT_NODE)
        .map((no) => no.nodeValue),
    );
    expect(escrito).toEqual(expect.arrayContaining(folhas(TEXTOS_DAS_TELAS[idioma][tela])));
  });

  it('R-14: é escondida do leitor de tela e só tem partes de desenho', () => {
    expect(lugar.firstElementChild?.getAttribute('aria-hidden')).toBe('true');
    const permitidas = ['b', 'img', 'path', 'small', 'span', 'svg'];
    const usadas = new Set(partesDe(lugar).map((parte) => parte.localName));
    expect([...usadas].filter((tag) => !permitidas.includes(tag))).toEqual([]);
  });

  it('R-15: não usa estilo em linha nem classe que possa bater com a do site', () => {
    expect(partesDe(lugar).filter((parte) => parte.hasAttribute('style'))).toEqual([]);
    const classes = partesDe(lugar).flatMap((parte) => [...parte.classList]);
    expect(classes.filter((nome) => !/^(quadro|notebook|celular|tela)(-|$)/.test(nome))).toEqual(
      [],
    );
  });
});

it('R-15: o exemplo do contrato traz a foto, que carrega só perto da tela', () => {
  const lugar = montar(
    <Ilha>
      <ExemploDeTela />
    </Ilha>,
  );
  const foto = lugar.querySelector('img');
  expect(foto?.getAttribute('src')).toBe('/telas/foto-luminaria.webp');
  expect(foto?.getAttribute('loading')).toBe('lazy');
  expect(foto?.getAttribute('alt')).toBe('');
});

afterEach(() => {
  vi.unstubAllGlobals();
});

it('R-15: no navegador, o React assume a página e deixa o HTML da tela como estava', async () => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  const aparelho = <Aparelho tela="ia" idioma="pt-BR" />;
  const lugar = montar(aparelho);
  const antes = lugar.innerHTML;
  const erros: unknown[] = [];
  const raiz = await act(async () =>
    hydrateRoot(lugar, aparelho, { onRecoverableError: (erro) => erros.push(erro) }),
  );
  expect(antes).toContain('Madeira de pinho');
  expect(lugar.innerHTML).toBe(antes);
  expect(erros).toEqual([]);
  await act(async () => raiz.unmount());
});
