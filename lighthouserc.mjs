// Metas de carregamento do CONSTRAINTS.md: npm run lhci, depois do npm run build.
// Sem a parte "upload": o relatório não sai do computador que mediu.
// https://googlechrome.github.io/lighthouse-ci/docs/configuration.html
const PORTA = 4322; // outra que não a dos testes de tela

/** @param {number} limite */
const ate = (limite) => ['error', { maxNumericValue: limite, aggregationMethod: 'median' }];

export default {
  ci: {
    collect: {
      // Com a porta ocupada, o servidor sai com erro, e a coleta para: nunca mede outro site.
      startServerCommand: `PORTA=${PORTA} node scripts/servir.mjs`,
      startServerReadyPattern: 'http://127',
      startServerReadyTimeout: 30_000,
      // As duas de 404 vão pelo endereço do arquivo, que responde 200: o Lighthouse não mede quem
      // responde 404.
      url: ['/', '/en/', '/404/', '/en/404/'].map(
        (caminho) => `http://127.0.0.1:${PORTA}${caminho}`,
      ),
      numberOfRuns: 5,
      settings: {
        formFactor: 'mobile',
        throttlingMethod: 'simulate',
        onlyCategories: ['performance'],
        // R-01: sem as três capturas da tela. No computador da pessoa, elas guardariam a foto no
        // relatório. Nenhuma entra nas metas.
        // https://github.com/GoogleChrome/lighthouse/blob/v13.9.0/docs/configuration.md
        skipAudits: ['final-screenshot', 'screenshot-thumbnails'],
        disableFullPageScreenshot: true,
      },
    },
    assert: {
      // O CI mostra o valor medido também quando passa.
      includePassedAssertions: true,
      assertions: {
        'largest-contentful-paint': ate(2500),
        'cumulative-layout-shift': ate(0.1),
        'total-blocking-time': ate(200),
        // Os bytes que passaram pela rede, já comprimidos, com os cabeçalhos.
        'resource-summary:script:size': ate(90_000),
      },
    },
  },
};
