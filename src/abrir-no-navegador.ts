// Apoio dos testes navegador.*.test.ts, que rodam no ambiente Node: o HTML precisa sair sem
// window, como no build, para a diferença entre o build e o navegador aparecer. Cada idioma tem
// o próprio arquivo de teste porque o React assume o documento inteiro.
// Limite: o import.meta.env.SSR vale true nos dois lados aqui, e uma diferença por ele escapa.
import { act } from 'react';
import { vi } from 'vitest';
import { builtinEnvironments } from 'vitest/runtime';
import { gerarPaginas, type Versao } from './gerar';

/** Gera o HTML, abre num navegador simulado, roda o script e conta o que o React fez. */
export async function abrirNoNavegador(
  arquivo: string,
  rodarScript: () => Promise<unknown>,
  versao?: Versao,
) {
  if (typeof window !== 'undefined') throw new Error('gere o HTML no ambiente Node, sem window');
  const arquivos = { pt: '/pt.js', en: '/en.js', abertura: '/abertura.js', estilo: '/estilo.css' };
  const html = (await gerarPaginas(arquivos, versao)).get(arquivo);
  if (html === undefined) throw new Error(`o gerador não devolveu ${arquivo}`);

  await builtinEnvironments.jsdom.setup(globalThis, { jsdom: { html } });
  // O jsdom não tem os três, e os bots os usam. A cena nunca entra na tela: ninguém anda.
  vi.stubGlobal('matchMedia', () => new EventTarget());
  vi.stubGlobal(
    'IntersectionObserver',
    class {
      observe() {}
      disconnect() {}
    },
  );
  vi.stubGlobal(
    'ResizeObserver',
    class {
      observe() {}
      disconnect() {}
    },
  );
  // O script importa os componentes de novo, já com window: um módulo que o lê ao ser importado
  // também acusa a diferença.
  vi.resetModules();

  // O React avisa da diferença entre o HTML pronto e o componente pelo console e, quando
  // refaz a página, pelo reportError.
  const avisos: unknown[] = [];
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  vi.stubGlobal('reportError', (erro: unknown) => avisos.push(erro));
  vi.spyOn(console, 'error').mockImplementation((...aviso) => avisos.push(aviso));
  vi.spyOn(console, 'warn').mockImplementation((...aviso) => avisos.push(aviso));

  const titulo = document.querySelector('h1');
  await act(rodarScript);

  return {
    avisos,
    htmlMantido: titulo !== null && document.querySelector('h1') === titulo,
    // A página ainda não responde a nenhum toque. A marca que o React deixa no elemento é o
    // único sinal de que ele assumiu; troque por uma interação quando houver a primeira.
    assumida: Object.keys(titulo ?? {}).some((chave) => chave.startsWith('__reactFiber$')),
  };
}
