// Testes de tela: três motores em três tamanhos, sobre o dist/ servido com os cabeçalhos do
// vercel.json. Rode npm run build antes.
// https://playwright.dev/docs/test-configuration e https://playwright.dev/docs/test-webserver
import { defineConfig } from '@playwright/test';
import { escolherMotores } from './tests/tela/apoio/motores';

const TAMANHOS = {
  celular: { width: 360, height: 640 },
  tablet: { width: 768, height: 1024 },
  desktop: { width: 1280, height: 720 },
};

const PORTA = process.env.PORTA ?? '4321';
const SITE = `http://127.0.0.1:${PORTA}`;

export default defineConfig({
  testDir: './tests/tela',
  testMatch: '**/*.spec.ts',
  forbidOnly: !!process.env.CI,
  retries: 0,
  fullyParallel: true,
  // O relator falha a execução se algum projeto rodar zero testes.
  reporter: [['list'], ['./tests/tela/apoio/relator.ts']],
  // O trace de uma falha vai para um artefato público no CI: sem dado privado nos testes.
  use: { baseURL: SITE, trace: 'retain-on-failure' },
  webServer: {
    command: 'npm run servir',
    url: SITE,
    env: { PORTA },
    // Um servidor esquecido aberto responderia com o build ou os cabeçalhos antigos.
    reuseExistingServer: false,
  },
  // Sem TELA_MOTOR, os nove projetos. O CI roda um motor por job.
  projects: escolherMotores(process.env.TELA_MOTOR).flatMap((motor) =>
    Object.entries(TAMANHOS).map(([tamanho, viewport]) => ({
      name: `${motor}-${tamanho}`,
      use: { browserName: motor, viewport },
    })),
  ),
});
