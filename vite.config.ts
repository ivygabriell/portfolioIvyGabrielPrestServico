// Vite e Vitest numa configuração só.
// Referências: https://vite.dev/config/ e https://vitest.dev/config/
import react from '@vitejs/plugin-react';
import type { Plugin } from 'vite';
import { defineConfig } from 'vitest/config';

/**
 * Em volta de cada import(), o Vite põe um código que antes busca o estilo e os vizinhos do arquivo.
 * Aqui os dois já estão na página, e ele só pesaria na abertura: fica o import() puro. Se o arquivo não
 * chega, a promessa falha do mesmo jeito, e quem pediu trata.
 * https://vite.dev/guide/features#async-chunk-loading-optimization
 */
const importPuro: Plugin = {
  name: 'import-puro',
  enforce: 'pre',
  load: (id) =>
    id === '\0vite/preload-helper.js'
      ? 'export const __vitePreload = (importar) => importar();'
      : undefined,
};

export default defineConfig({
  // Sem a volta automática para o index.html: um endereço errado responde 404 no npm run dev.
  appType: 'mpa',
  plugins: [importPuro, react()],
  build: {
    // Nenhum ativo embutido como data: (SPEC.md, "Sem nada em linha").
    assetsInlineLimit: 0,
    // Um arquivo de estilo só, que o scripts/build.mjs põe no HTML das duas páginas.
    cssCodeSplit: false,
    // O que vai para o navegador. O HTML sai do src/gerar.tsx, pelo scripts/build.mjs.
    rolldownOptions: {
      input: {
        'navegador.pt': 'src/navegador.pt.tsx',
        'navegador.en': 'src/navegador.en.tsx',
        // À parte dos dois: roda antes da primeira pintura.
        abertura: 'src/abertura/navegador.ts',
      },
    },
  },
  test: {
    include: ['src/**/*.test.{ts,tsx}', 'tests/**/*.test.{ts,tsx}'],
    // Montar o navegador simulado e o React passa dos 5 s do padrão numa máquina ocupada.
    testTimeout: 20_000,
    // Um teste isolado falha também fora do CI.
    allowOnly: false,
    // Só com --coverage. Quem cobra o número é o scripts/cobertura.mjs, nas linhas novas.
    coverage: {
      // Também o arquivo que nenhum teste importa, que conta como não coberto.
      include: ['src/**/*.{ts,tsx}'],
      exclude: ['src/**/*.test.{ts,tsx}'],
      reporter: ['lcovonly'],
    },
  },
});
