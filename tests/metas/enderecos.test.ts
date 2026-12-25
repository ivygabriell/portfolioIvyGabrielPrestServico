// @vitest-environment jsdom
// Meta "Requisições a outro domínio: zero", no HTML de um build de verdade. Pega o que o navegador
// busca sem a CSP nem a guarda da tela verem, como preconnect e dns-prefetch.
import { execFileSync } from 'node:child_process';
import { globSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, it } from 'vitest';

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

it('nenhuma página do build aponta para outro domínio', () => {
  const temporaria = mkdtempSync(join(tmpdir(), 'enderecos-'));
  const saida = join(temporaria, 'site');
  const env = { ...process.env, AMBIENTE: undefined, SITE_URL: SITE };
  execFileSync(process.execPath, ['scripts/build.mjs', saida], { stdio: 'pipe', env });
  const paginas = globSync('**/*.html', { cwd: saida });
  const achados = paginas.flatMap((pagina) => deFora(readFileSync(join(saida, pagina), 'utf8')));
  rmSync(temporaria, { recursive: true, force: true });
  expect({ paginas: paginas.length, achados }).toEqual({ paginas: 2, achados: [] });
});
