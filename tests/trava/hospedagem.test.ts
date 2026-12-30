// R-02: nada põe o site no ar sozinho, e ligar o repositório à Cloudflare por engano também não.
// Sem workers.dev, sem endereço de versão e sem rota, um envio não ganha endereço público.
// https://developers.cloudflare.com/workers/configuration/routing/workers-dev/#disabling-workersdev-in-the-wrangler-configuration-file
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, it } from 'vitest';

it('R-02: o wrangler.json só leva arquivos, sem endereço público, código, conta nem chave', () => {
  // O arquivo inteiro: um campo novo, como main, routes ou account_id, passa por esta revisão.
  expect(JSON.parse(readFileSync('wrangler.json', 'utf8'))).toEqual({
    name: 'site-de-servicos',
    compatibility_date: '2026-12-17',
    workers_dev: false,
    preview_urls: false,
    assets: {
      directory: './dist',
      html_handling: 'force-trailing-slash',
      not_found_handling: '404-page',
    },
  });
});

const lerPasta = (pasta: string) =>
  readdirSync(pasta).map((nome) => readFileSync(join(pasta, nome), 'utf8'));

it('R-02: nenhum script do npm, job do CI ou gancho chama a ferramenta de envio', () => {
  const { scripts } = JSON.parse(readFileSync('package.json', 'utf8'));
  const comandos = [JSON.stringify(scripts), ...lerPasta('.github/workflows')];
  expect([...comandos, ...lerPasta('.githooks')].join('\n')).not.toMatch(
    /wrangler|cloudflare|vercel/i,
  );
});
