// R-02: ligar o repositório à Vercel por engano não pode pôr o site no ar.
// A chave cobre os commits. A documentação não diz se ela cobre a importação do repositório.
// https://vercel.com/docs/project-configuration/git-configuration#turning-off-all-automatic-deployments
import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';

it('R-02: o vercel.json desliga a publicação automática de todas as branches', () => {
  // Só o false vale para todas: um objeto desliga apenas as branches que ele cita.
  expect(JSON.parse(readFileSync('vercel.json', 'utf8')).git).toEqual({ deploymentEnabled: false });
});
