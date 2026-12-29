// R-01, R-02: a conversão das fotos da pessoa, com imagens de mentira.
import sharp from 'sharp';
import { expect, it } from 'vitest';
import { converterFoto } from '../../scripts/fotos.mjs';
import { FOTO_DE_FRENTE, FOTO_DO_TOPO } from '../../src/fotos/medidas.mjs';
import { AUTOR, COR, comMetadados, pintar, pintarComFundo } from './foto-de-mentira';

const RECUSA_DO_TOPO =
  'privado/foto-topo.webp não serve: precisa ser um WebP inteiro, de 839 × 964 px, com fundo transparente.';

const medir = async (bytes: Buffer) => {
  const { format, width, height } = await sharp(bytes).metadata();
  return { format, width, height };
};
/** A cor do primeiro ponto, sem deixar o perfil de cor a corrigir. */
const primeiroPonto = async (bytes: Buffer) => [
  ...(await sharp(bytes, { ignoreIcc: true }).raw().toBuffer()).subarray(0, 3),
];

it('R-07: a foto do topo sai nas três larguras, na proporção do original', async () => {
  const saidas = await converterFoto(await pintar(FOTO_DO_TOPO).webp().toBuffer(), FOTO_DO_TOPO);
  expect(saidas.map(({ arquivo }) => arquivo)).toEqual([
    'foto-topo-480.webp',
    'foto-topo-640.webp',
    'foto-topo-839.webp',
  ]);
  expect(await Promise.all(saidas.map(({ bytes }) => medir(bytes)))).toEqual([
    { format: 'webp', width: 480, height: 552 },
    { format: 'webp', width: 640, height: 735 },
    { format: 'webp', width: 839, height: 964 },
  ]);
});

it('R-11: a foto de frente sai numa largura só', async () => {
  const original = await pintar(FOTO_DE_FRENTE).webp().toBuffer();
  const saidas = await converterFoto(original, FOTO_DE_FRENTE);
  expect(saidas.map(({ arquivo }) => arquivo)).toEqual(['foto-756.webp']);
});

it('R-01: nenhum tamanho leva EXIF, GPS, XMP nem perfil de cor', async () => {
  const original = await comMetadados(FOTO_DO_TOPO);
  // A imagem de mentira tem mesmo tudo o que precisa sair.
  const { exif, xmp, icc } = await sharp(original).metadata();
  expect([exif, xmp, icc].map((dado) => dado !== undefined)).toEqual([true, true, true]);
  expect(original.includes(AUTOR)).toBe(true);

  const saidas = await converterFoto(original, FOTO_DO_TOPO);
  for (const { bytes } of saidas) {
    expect(await sharp(bytes).metadata()).not.toHaveProperty(['exif']);
    // Os blocos do WebP que guardam metadados, e o texto que estava neles.
    expect(bytes.toString('latin1')).not.toMatch(new RegExp(`EXIF|XMP |ICCP|${AUTOR}`));
  }
});

it('R-07: a cor continua certa sem o perfil', async () => {
  const original = await comMetadados(FOTO_DO_TOPO);
  // Só tirar o perfil trocaria a cor: os números do original estão em outro espaço.
  expect(Math.abs(((await primeiroPonto(original))[0] ?? 0) - COR.r)).toBeGreaterThan(5);
  const [{ bytes } = { bytes: original }] = await converterFoto(original, FOTO_DO_TOPO);
  const [r = 0, g = 0, b = 0] = await primeiroPonto(bytes);
  expect(Math.max(Math.abs(r - COR.r), Math.abs(g - COR.g), Math.abs(b - COR.b))).toBeLessThan(5);
});

it('R-07: o fundo transparente continua transparente', async () => {
  const vazia = { width: 839, height: 964, channels: 4, background: '#0000' } as const;
  const saidas = await converterFoto(
    await sharp({ create: vazia }).webp().toBuffer(),
    FOTO_DO_TOPO,
  );
  const { channels } = await sharp(saidas[0]?.bytes).stats();
  expect(channels[3]?.max).toBe(0);
});

/**
 * Um recorte mal apagado: uma faixa com a COR no alto, à esquerda, e um fundo de duas cores quase
 * transparente. A borda direita da faixa é suave.
 */
function recorte(alfaDoFundo: number) {
  const { largura, altura } = FOTO_DO_TOPO;
  const pontos = Buffer.alloc(largura * altura * 4);
  for (let y = 0; y < altura; y += 1)
    for (let x = 0; x < largura; x += 1) {
      const naFaixa = y < 300 && x < 300;
      const { r, g, b } = naFaixa ? COR : y < 650 ? { r: 0, g: 0, b: 255 } : { r: 0, g: 255, b: 0 };
      const alfa = naFaixa ? Math.min(255, (300 - x) * 12) : alfaDoFundo;
      pontos.set([r, g, b, alfa], (y * largura + x) * 4);
    }
  return sharp(pontos, { raw: { width: largura, height: altura, channels: 4 } });
}
/** Os pontos de um pedaço da saída, em medidas do original. */
async function pedaco(bytes: Buffer, [x, y, w, h]: [number, number, number, number]) {
  const { width } = await sharp(bytes).metadata();
  const escala = width / FOTO_DO_TOPO.largura;
  const [left = 0, top = 0, largura = 0, altura = 0] = [x, y, w, h].map((valor) =>
    Math.round(valor * escala),
  );
  const dados = await sharp(bytes)
    .extract({ left, top, width: largura, height: altura })
    .raw()
    .toBuffer();
  return Array.from({ length: dados.length / 4 }, (_, i) => [...dados.subarray(i * 4, i * 4 + 4)]);
}

it.each([1, 8, 15])(
  'R-01: o fundo apagado só pela metade, com alfa %i, não deixa a cor no arquivo',
  async (alfa) => {
    // Guardada de lado e em outro espaço de cor, como sai de um celular.
    const deLado = sharp(await recorte(alfa).rotate(270).png().toBuffer())
      .withMetadata({ orientation: 6 })
      .withIccProfile('p3')
      .webp({ lossless: true });
    const saidas = await converterFoto(await deLado.toBuffer(), FOTO_DO_TOPO);
    expect(saidas).toHaveLength(3);
    for (const { bytes } of saidas) {
      const azul = await pedaco(bytes, [400, 400, 300, 200]);
      const verde = await pedaco(bytes, [400, 720, 300, 200]);
      // Um valor só nos dois lados, e transparente: quem ignora o alfa não vê a divisa.
      const valores = new Set([...azul, ...verde].map(String));
      expect([...valores]).toHaveLength(1);
      expect(azul[0]?.[3]).toBe(0);
      // A pessoa continua no lugar e na cor dela.
      const [r = 0, g = 0, b = 0, opaco] = (await pedaco(bytes, [100, 100, 20, 20]))[0] ?? [];
      expect(opaco).toBe(255);
      expect(Math.max(Math.abs(r - COR.r), Math.abs(g - COR.g), Math.abs(b - COR.b))).toBeLessThan(
        6,
      );
    }
  },
);

it('R-07: a borda do recorte continua suave', async () => {
  const saidas = await converterFoto(
    await recorte(1).webp({ lossless: true }).toBuffer(),
    FOTO_DO_TOPO,
  );
  for (const { bytes } of saidas) {
    const linha = (await pedaco(bytes, [270, 150, 40, 2])).map(([, , , alfa = 0]) => alfa);
    const suaves = new Set(linha.filter((alfa) => alfa > 0 && alfa < 255));
    expect(suaves.size).toBeGreaterThan(8);
  }
});

it('a foto guardada de lado, com a posição no EXIF, sai em pé', async () => {
  const deLado = pintar({ largura: 964, altura: 839 }).withMetadata({ orientation: 6 });
  const saidas = await converterFoto(await deLado.webp().toBuffer(), FOTO_DO_TOPO);
  expect(await medir(saidas[2]?.bytes ?? Buffer.alloc(0))).toMatchObject({
    width: 839,
    height: 964,
  });
});

const inteira = () => comMetadados(FOTO_DO_TOPO);
it.each<[string, () => Promise<Buffer>]>([
  ['em PNG', () => pintar(FOTO_DO_TOPO).png().toBuffer()],
  ['em JPEG', () => pintar(FOTO_DO_TOPO).jpeg().toBuffer()],
  ['que não é imagem', async () => Buffer.from('uma foto de mentira')],
  ['cortada no meio', async () => (await inteira()).subarray(0, -200)],
  ['menor que o pedido', () => pintar({ largura: 838, altura: 964 }).webp().toBuffer()],
  ['mais baixa que o pedido', () => pintar({ largura: 839, altura: 963 }).webp().toBuffer()],
  ['grande demais', () => pintar({ largura: 4000, altura: 4000 }).webp().toBuffer()],
  ['com fundo', () => pintarComFundo(FOTO_DO_TOPO).webp().toBuffer()],
  [
    'com fundo meio transparente',
    () =>
      pintarComFundo(FOTO_DO_TOPO)
        .ensureAlpha(16 / 255)
        .webp()
        .toBuffer(),
  ],
  ['da outra foto', () => pintar(FOTO_DE_FRENTE).webp().toBuffer()],
])('R-01, R-02: recusa a foto %s, e a mensagem só diz o nome e o que se pede', async (_, criar) => {
  const erro = await converterFoto(await criar(), FOTO_DO_TOPO).catch((motivo) => motivo);
  expect(erro).toBeInstanceOf(Error);
  expect(erro.message).toBe(RECUSA_DO_TOPO);
  // O erro do sharp não vai junto: o Node o escreveria no log.
  expect(erro.cause).toBeUndefined();
});

it('um erro nas medidas do projeto não culpa a foto', async () => {
  const original = await pintar(FOTO_DO_TOPO).webp().toBuffer();
  const erro = await converterFoto(original, { ...FOTO_DO_TOPO, larguras: [0] }).catch(
    (motivo) => motivo,
  );
  expect(erro).toBeInstanceOf(Error);
  expect(erro.message).not.toContain('não serve');
});

it('R-11: a foto de frente pode ter fundo', async () => {
  const original = await pintarComFundo(FOTO_DE_FRENTE).webp().toBuffer();
  await expect(converterFoto(original, FOTO_DE_FRENTE)).resolves.toHaveLength(1);
});

it('R-01: recusa um corpo estragado com o cabeçalho certo', async () => {
  const bytes = await pintar(FOTO_DO_TOPO).webp({ lossless: true }).toBuffer();
  bytes.fill(0xff, 40);
  await expect(converterFoto(bytes, FOTO_DO_TOPO)).rejects.toThrow(RECUSA_DO_TOPO);
});
