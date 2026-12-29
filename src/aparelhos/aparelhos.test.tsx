// @vitest-environment jsdom
// As telas dos aparelhos no HTML do build, e a ilha na hidratação (R-07, R-14, R-15). O contrato
// está em LEIA.md. No navegador, tests/tela/aparelhos.spec.ts.
import { globSync } from 'node:fs';
import { basename } from 'node:path';
import { act, useState } from 'react';
import { hydrateRoot } from 'react-dom/client';
import { renderToString } from 'react-dom/server';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ExemploDeTela } from '../../tests/tela/apoio/exemplo-de-tela';
import { textosDaTela } from '../../tests/textos/das-telas';
import { folhas } from '../../tests/textos/folhas';
import { textosEscritos } from '../ler-pagina';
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
const partesDe = (lugar: Element) => [...lugar.querySelectorAll('.aparelho *')];

const nomes = Object.keys(TELAS) as NomeDaTela[];
const idiomas = ['pt-BR', 'en'] as const;
const casos = nomes.flatMap((tela) => idiomas.map((idioma) => ({ tela, idioma })));

it('R-07: toda tela com textos está na lista, e nenhuma da lista fica sem textos', () => {
  const comTextos = globSync('src/aparelhos/telas/*.textos.ts').map((arquivo) =>
    basename(arquivo, '.textos.ts'),
  );
  expect(comTextos.sort()).toEqual([...nomes].sort());
});

interface Parte {
  dona: NomeDaTela;
  onde: string;
}

/** A tela que mostra outra dentro dela: cada aparelho só diz os textos da tela dona dele. */
const PARTES: Partial<Record<NomeDaTela, Parte[]>> = {
  melhora: [
    { dona: 'melhora', onde: '.tela-melhora-monitor' },
    { dona: 'sistema', onde: '.notebook' },
  ],
  saas: [
    { dona: 'saas', onde: '.notebook' },
    { dona: 'entrar', onde: '.celular' },
  ],
};

describe.each(casos)('a tela $tela em $idioma', ({ tela, idioma }) => {
  const lugar = montar(<Aparelho tela={tela} idioma={idioma} />);

  const partes = (PARTES[tela] ?? [{ dona: tela, onde: '.aparelho' }]).map(({ dona, onde }) => ({
    aprovados: folhas(textosDaTela(dona, idioma)),
    escritos: [...lugar.querySelectorAll(onde)].flatMap(textosEscritos),
  }));

  it('R-07: traz todos os textos dela', () => {
    const faltam = partes.flatMap(({ aprovados, escritos }) =>
      aprovados.filter((texto) => /\p{L}/u.test(texto) && !escritos.includes(texto)),
    );
    expect(faltam).toEqual([]);
  });

  it('R-03: não diz nada fora dos textos dela', () => {
    const sobram = partes.flatMap(({ aprovados, escritos }) =>
      escritos.filter((texto) => !aprovados.includes(texto)),
    );
    expect(sobram).toEqual([]);
    // Todo texto está numa das partes, e nenhuma está vazia.
    expect(partes.map(({ escritos }) => escritos.length)).not.toContain(0);
    expect(partes.flatMap(({ escritos }) => escritos)).toHaveLength(textosEscritos(lugar).length);
  });

  it('R-14: é escondida do leitor de tela e só tem partes de desenho', () => {
    expect(lugar.querySelector('.aparelho')?.getAttribute('aria-hidden')).toBe('true');
    const permitidas = ['b', 'img', 'path', 'small', 'span', 'svg'];
    const usadas = new Set(partesDe(lugar).map((parte) => parte.localName));
    expect([...usadas].filter((tag) => !permitidas.includes(tag))).toEqual([]);
  });

  it('R-14, R-15: toda foto carrega só perto da janela e não tem descrição', () => {
    const fotos = [...lugar.querySelectorAll('img')];
    expect(fotos.filter((foto) => foto.getAttribute('loading') !== 'lazy')).toEqual([]);
    expect(fotos.filter((foto) => foto.getAttribute('alt') !== '')).toEqual([]);
  });

  it('R-15: não usa estilo em linha nem classe que possa bater com a do site', () => {
    expect(partesDe(lugar).filter((parte) => parte.hasAttribute('style'))).toEqual([]);
    const classes = partesDe(lugar).flatMap((parte) => [...parte.classList]);
    expect(classes.filter((nome) => !/^(quadro|notebook|celular|tela)(-|$)/.test(nome))).toEqual(
      [],
    );
  });
});

it('R-07: o atendimento pronto repete o menu, porque não entende o cliente', () => {
  const lugar = montar(<Aparelho tela="robo" idioma="pt-BR" />);
  const falas = [...lugar.querySelectorAll('.tela-conversa-fala')].map((fala) => {
    fala.querySelector('small')?.remove();
    return fala.textContent;
  });
  expect(falas).toEqual([
    'Escolha uma opção:1 para vendas2 para suporte3 para financeiro0 para voltar',
    'Oi?',
    'Opção inválida.',
    'Escolha uma opção:1 para vendas2 para suporte',
  ]);
});

it('R-07: no aplicativo da equipe, as visitas feitas têm o certo, e a atual, o número', () => {
  const lugar = montar(<Aparelho tela="app" idioma="pt-BR" />);
  const visitas = [...lugar.querySelectorAll('.tela-lista-do-dia > span')].map((visita) => [
    visita.className,
    visita.querySelector('.tela-item-marca svg') !== null,
    visita.textContent,
  ]);
  expect(visitas).toEqual([
    ['tela-item-feito', true, 'Padaria SolFoto e assinatura salvas9:00'],
    ['tela-item-feito', true, 'Mercado LimaFoto e assinatura salvas11:30'],
    ['tela-item-atual', false, '3Casa NovaRua das Acácias, 12015:00'],
  ]);
});

it('R-07: na rotina da loja, o andamento conta os itens feitos da lista', () => {
  const lugar = montar(<Aparelho tela="rotina" idioma="pt-BR" />);
  const itens = lugar.querySelectorAll('.tela-lista-do-dia > span');
  const feitos = lugar.querySelectorAll('.tela-lista-do-dia > .tela-item-feito');
  expect(lugar.querySelector('.tela-rotina-andamento')?.textContent).toBe(
    `${feitos.length} de ${itens.length}`,
  );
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

it('R-07: sem a condição do build, a seção muda de estado e a tela continua lá', async () => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  let mudar = () => {};
  function Secao() {
    const [vezes, contar] = useState(0);
    mudar = () => contar(vezes + 1);
    return (
      <div data-vezes={vezes}>
        <Ilha>
          <ExemploDeTela />
        </Ilha>
      </div>
    );
  }
  const lugar = montar(<Secao />);
  const antes = lugar.querySelector('.aparelho')?.innerHTML;
  const raiz = await act(async () => hydrateRoot(lugar, <Secao />));
  await act(async () => mudar());
  expect(lugar.querySelector('[data-vezes="1"]')).not.toBeNull();
  expect(lugar.querySelector('.aparelho')?.innerHTML).toBe(antes);
  await act(async () => raiz.unmount());
});
