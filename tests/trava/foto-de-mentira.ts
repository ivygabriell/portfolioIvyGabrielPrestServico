// Apoio: imagens geradas na hora, no lugar das fotos. Os testes nunca leem o privado/ de verdade.
import sharp, { type Sharp } from 'sharp';
import { FOTO_DE_FRENTE, FOTO_DO_TOPO } from '../../src/fotos/medidas.mjs';
import { escrever } from './projeto';

/** Uma cor só, igual em qualquer tamanho: fácil de reconhecer depois da conversão. */
export const COR = { r: 200, g: 90, b: 40 };

/** Com uma faixa transparente embaixo, como a do topo, que não tem fundo. */
export const pintar = ({ largura, altura }: { largura: number; altura: number }): Sharp =>
  sharp({
    create: { width: largura, height: altura - 10, channels: 4, background: COR },
  }).extend({ bottom: 10, background: '#0000' });

export const pintarComFundo = ({ largura, altura }: { largura: number; altura: number }): Sharp =>
  sharp({ create: { width: largura, height: altura, channels: 3, background: COR } });

/** Um texto que só existe nos metadados, para o procurar no arquivo servido. */
export const AUTOR = 'autoria-de-mentira';

/** Com EXIF, GPS, XMP e perfil de cor, como a foto que sai de um celular. */
export const comMetadados = (medidas: { largura: number; altura: number }): Promise<Buffer> =>
  pintar(medidas)
    .withExif({
      IFD0: { Artist: AUTOR },
      IFD3: { GPSLatitudeRef: 'N', GPSLatitude: '1/1 2/1 3/1' },
    })
    .withXmp(`<x:xmpmeta xmlns:x="adobe:ns:meta/"><a b="${AUTOR}"/></x:xmpmeta>`)
    .withIccProfile('p3')
    .webp({ lossless: true })
    .toBuffer();

/** As duas em privado/, numa cópia do projeto. */
export async function porFotos(pasta: string) {
  escrever(pasta, 'privado/foto-topo.webp', await comMetadados(FOTO_DO_TOPO));
  escrever(pasta, 'privado/foto.webp', await comMetadados(FOTO_DE_FRENTE));
}
