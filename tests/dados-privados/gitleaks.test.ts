// R-01: a falha da ferramenta de terceiros nunca passa por "nada achado" nem repete o dado.
import { existsSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { acharChaves, instalarGitleaks } from '../../scripts/gitleaks.mjs';

let pasta: string;
beforeEach(() => {
  pasta = mkdtempSync(join(tmpdir(), 'gitleaks-falso-'));
});
afterEach(() => {
  vi.unstubAllGlobals();
  rmSync(pasta, { recursive: true, force: true });
});

function falso(corpo: string) {
  const caminho = join(pasta, 'gitleaks');
  writeFileSync(caminho, `#!/bin/sh\n${corpo}\n`, { mode: 0o755 });
  return caminho;
}

it('falha sem repetir o que a ferramenta escreveu', () => {
  const binario = falso('echo dado-que-vazaria >&2; exit 1');
  expect(() => acharChaves([], binario)).toThrow(/^o gitleaks falhou \(código 1\)$/);
});

it('falha quando a ferramenta sai com 0 sem achar a chave de prova', () => {
  const binario = falso('exit 0');
  expect(() => acharChaves([], binario)).toThrow('não achou a chave de prova');
});

it('falha quando a ferramenta não existe', () => {
  expect(() => acharChaves([], join(pasta, 'nada'))).toThrow('não deu para rodar o gitleaks');
});

it('não usa um binário já instalado cuja soma não confere', async () => {
  vi.stubGlobal('fetch', () => Promise.reject(new Error('sem rede')));
  await expect(instalarGitleaks(falso('exit 0'))).rejects.toThrow('não deu para baixar');
});

it('não instala um pacote cuja soma não confere', async () => {
  vi.stubGlobal('fetch', () => Promise.resolve(new Response('outro pacote')));
  const binario = join(pasta, 'gitleaks');
  await expect(instalarGitleaks(binario)).rejects.toThrow('a soma do pacote');
  expect(existsSync(binario)).toBe(false);
});
