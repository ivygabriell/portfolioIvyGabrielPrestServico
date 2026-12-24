// Apoio dos testes navegador.*.test.ts. Cada idioma tem o próprio arquivo de teste porque o
// React assume o documento inteiro, e cada arquivo ganha um documento novo.
import { act } from 'react';
import { vi } from 'vitest';
import { gerarPaginas } from './gerar';

/** Abre o HTML pronto, roda o script da página e conta o que o React fez com ela. */
export async function abrirNoNavegador(arquivo: string, rodarScript: () => Promise<unknown>) {
  // O React avisa da diferença entre o HTML pronto e o componente pelo console e, quando
  // refaz a página, pelo reportError.
  const avisos: unknown[] = [];
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  vi.stubGlobal('reportError', (erro: unknown) => avisos.push(erro));
  vi.spyOn(console, 'error').mockImplementation((...aviso) => avisos.push(aviso));
  vi.spyOn(console, 'warn').mockImplementation((...aviso) => avisos.push(aviso));

  const html = (await gerarPaginas({ pt: '/pt.js', en: '/en.js' })).get(arquivo);
  if (html === undefined) throw new Error(`o gerador não devolveu ${arquivo}`);
  document.open();
  document.write(html);
  document.close();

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
