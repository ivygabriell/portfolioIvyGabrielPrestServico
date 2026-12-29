// R-01: o que está em public/ no lugar das fotos é um desenho, e nunca uma foto.
import { readdirSync } from 'node:fs';
import sharp from 'sharp';
import { expect, it } from 'vitest';
import { FOTO_DE_FRENTE, FOTO_DO_TOPO } from '../../src/fotos/medidas.mjs';

const TAMANHOS = [
  ['foto-topo-480.webp', 480, 552],
  ['foto-topo-640.webp', 640, 735],
  ['foto-topo-839.webp', 839, 964],
  ['foto-756.webp', 756, 652],
] as const;

const PREENCHIMENTO = 0xefe6da;
const CONTORNO = 0x655a51;

it('R-01: public/ só tem estas imagens com nome de foto', () => {
  const fotos = readdirSync('public').filter((nome) => nome.startsWith('foto'));
  expect(fotos.sort()).toEqual(TAMANHOS.map(([nome]) => nome).sort());
});

it('R-07, R-11: a maior silhueta de cada uma tem o tamanho da foto', () => {
  expect([FOTO_DO_TOPO, FOTO_DE_FRENTE].map(({ largura, altura }) => [largura, altura])).toEqual([
    [839, 964],
    [756, 652],
  ]);
});

it.each(TAMANHOS)('R-01: %s tem %i × %i px e só as duas cores do desenho', async (nome, w, h) => {
  const { data, info } = await sharp(`public/${nome}`).raw().toBuffer({ resolveWithObject: true });
  expect([info.width, info.height, info.channels]).toEqual([w, h, 4]);
  const visiveis = Array.from({ length: w * h }, (_, i) => data.readUInt32BE(i * 4)).filter(
    (ponto) => (ponto & 0xff) > 0,
  );
  const doDesenho = visiveis.filter((ponto) => [PREENCHIMENTO, CONTORNO].includes(ponto >>> 8));
  // O resto é a borda suavizada entre as duas. Uma foto teria milhares de cores.
  expect(doDesenho.length / visiveis.length).toBeGreaterThan(0.95);
});
