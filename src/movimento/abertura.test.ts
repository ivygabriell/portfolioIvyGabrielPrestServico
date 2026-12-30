// @vitest-environment node
// O que não pode voltar para o JavaScript da abertura (CONSTRAINTS.md). A soma dos bytes só acusa
// quando o limite já passou; aqui, o nome do arquivo que voltou aparece na hora.
import { readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { build } from 'vite';
import { expect, it } from 'vitest';

/** Os módulos do projeto que cada script do navegador leva. */
async function gerarScripts() {
  const resultado = await build({ logLevel: 'error', build: { write: false } });
  const arquivos = 'output' in resultado ? resultado.output : [];
  return arquivos.flatMap((arquivo) =>
    arquivo.type === 'chunk'
      ? [{ ...arquivo, modulos: arquivo.moduleIds.map((id) => relative(process.cwd(), id)) }]
      : [],
  );
}

it('R-21: a abertura não leva o movimento que chega depois', async () => {
  const scripts = await gerarScripts();
  const abertura = new Set(scripts.filter(({ isEntry }) => isEntry));
  for (const { imports } of abertura)
    for (const script of scripts) if (imports.includes(script.fileName)) abertura.add(script);
  const modulos = [...abertura].flatMap((script) => script.modulos);
  expect(modulos).toContain('src/movimento/depois.ts');

  // Os trabalhos vêm do HTML pronto.
  expect(modulos).not.toContain('src/secoes/trabalhos/lista.textos.ts');

  // O que chega depois é o que o movimentos.ts entrega, sem o bot, que a primeira tela também usa.
  const entregues = [
    ...readFileSync('src/secoes/movimentos.ts', 'utf8').matchAll(/from '(.+)'/g),
  ].map(([, caminho = '']) => `${join('src/secoes', caminho)}.ts`);
  expect(entregues).toContain('src/secoes/ia/cena.ts');
  const depois = scripts.find(({ modulos }) => modulos.includes('src/secoes/movimentos.ts'));
  expect(modulos.filter((nome) => entregues.includes(nome))).toEqual([]);
  expect(depois?.modulos).toEqual(expect.arrayContaining(entregues));
});
