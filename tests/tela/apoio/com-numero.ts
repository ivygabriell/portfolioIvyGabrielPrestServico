// O site gerado com um número falso, para os testes do link da conversa. É outro build, numa cópia
// do projeto e com outro servidor: o dist/ dos outros testes é o da prévia sem número.
// https://playwright.dev/docs/test-fixtures#worker-scoped-fixtures
import { cpSync, rmSync } from 'node:fs';
import type { AddressInfo } from 'node:net';
import { join } from 'node:path';
import { criarServidor } from '../../../scripts/servir.mjs';
import { NUMERO, copiarProjeto, rodar } from '../../trava/projeto';
import { test as base } from './tela';

export { expect } from './tela';
export { NUMERO };

export const test = base.extend<object, { siteComNumero: string }>({
  siteComNumero: [
    async ({ browserName }, usar) => {
      const pasta = copiarProjeto();
      cpSync('wrangler.json', join(pasta, 'wrangler.json'));
      const build = [process.execPath, 'scripts/build.mjs'];
      const { passou, saida } = rodar(pasta, build, { WHATSAPP: NUMERO });
      if (!passou) throw new Error(`sem o site para o ${browserName}: ${saida}`);
      const servidor = criarServidor(pasta).listen(0, '127.0.0.1');
      await new Promise((pronto) => servidor.once('listening', pronto));
      await usar(`http://127.0.0.1:${(servidor.address() as AddressInfo).port}`);
      servidor.closeAllConnections();
      servidor.close();
      rmSync(pasta, { recursive: true, force: true });
    },
    { scope: 'worker' },
  ],
  baseURL: async ({ siteComNumero }, usar) => usar(siteComNumero),
});
