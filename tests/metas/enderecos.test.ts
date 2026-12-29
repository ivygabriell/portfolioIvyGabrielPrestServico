// @vitest-environment jsdom
// Meta "Requisições a outro domínio: zero", no HTML de um build de verdade. Pega o que o navegador
// busca sem a CSP nem a guarda da tela verem, como preconnect e dns-prefetch.
import { globSync, readFileSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { expect, it } from 'vitest';
import { porFotos } from '../trava/foto-de-mentira';
import { copiarProjeto, NUMERO_DE_PRODUCAO, rodar } from '../trava/projeto';

const SITE = 'https://example.com';

/** Os endereços de outro domínio em qualquer atributo ou estilo. O link de navegação não conta. */
function deFora(html: string): string[] {
  const pagina = new DOMParser().parseFromString(html, 'text/html');
  const textos = [...pagina.querySelectorAll('*')].flatMap((elemento) => [
    ...(elemento.matches('style') ? [elemento.textContent] : []),
    ...[...elemento.attributes]
      .filter(({ name }) => !name.startsWith('xmlns'))
      .filter(({ name }) => !(name === 'href' && elemento.matches('a, area')))
      .map(({ value }) => value),
  ]);
  return textos
    .flatMap((texto) => texto.split(/[\s,;"'()<>=]+/))
    .filter((parte) => {
      const url = URL.canParse(parte, SITE) ? new URL(parte, SITE) : undefined;
      return url !== undefined && /^(?:https?|wss?):$/.test(url.protocol) && url.origin !== SITE;
    });
}

it.each([
  '<script src="https://fora.test/a.js"></script>',
  '<link rel="stylesheet" href="https://fora.test/a.css">',
  '<link rel="preconnect" href="https://fora.test">',
  '<link rel="dns-prefetch" href="//fora.test">',
  '<img src="https://fora.test/a.png">',
  '<img srcset="/a.png 1x, https://fora.test/a.png 2x">',
  '<iframe src="https://fora.test"></iframe>',
  '<video><source src="https://fora.test/a.mp4"></video>',
  '<form action="https://fora.test"></form>',
  '<style>@import "https://fora.test/a.css";</style>',
  '<p style="background: url(https://fora.test/a.png)"></p>',
  '<meta http-equiv="refresh" content="0;url=https://fora.test">',
])('acusa %s', (html) => {
  expect(deFora(html)).toEqual([expect.stringContaining('//fora.test')]);
});

it('não conta o link de navegação, o hreflang do site nem o endereço relativo', () => {
  const html = `<link rel="alternate" hreflang="en" href="${SITE}/en/"><img src="/a.png">
    <a href="https://fora.test">fora</a><svg xmlns="http://www.w3.org/2000/svg"></svg>`;
  expect(deFora(html)).toEqual([]);
});

// Numa cópia: na raiz, este build e o de src/build.test.ts disputariam a dist-ssr/.
it.each(['previa', 'producao'])(
  'nenhuma página da versão de %s aponta para fora',
  async (AMBIENTE) => {
    const pasta = copiarProjeto();
    await porFotos(pasta);
    const build = [process.execPath, 'scripts/build.mjs'];
    const { passou, saida } = rodar(pasta, build, {
      AMBIENTE,
      SITE_URL: SITE,
      WHATSAPP: NUMERO_DE_PRODUCAO,
    });
    const paginas = globSync('dist/**/*.html', { cwd: pasta });
    const achados = paginas.flatMap((pagina) => deFora(readFileSync(join(pasta, pagina), 'utf8')));
    rmSync(pasta, { recursive: true, force: true });
    expect(passou, saida).toBe(true);
    expect({ paginas: paginas.length, achados }).toEqual({ paginas: 4, achados: [] });
  },
);
