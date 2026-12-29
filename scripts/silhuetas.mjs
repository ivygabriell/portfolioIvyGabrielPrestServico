// Desenha as silhuetas em public/, no lugar das fotos: node scripts/silhuetas.mjs. Só se roda à mão,
// quando o desenho ou uma largura muda; depois, atualize o scripts/binarios-conhecidos.txt.
// São figuras inventadas: nenhuma foi traçada por cima de uma foto. O preenchimento claro aparece nas
// cores da marca e no tema escuro; o contorno, no tema claro.
import sharp from 'sharp';
import { FOTO_DE_FRENTE, FOTO_DO_TOPO, arquivoDaFoto } from '../src/fotos/medidas.mjs';

// O queixo fica onde o das fotos fica: a 690 px do alto na do topo e a 543 px na de frente.
const DESENHOS = [
  {
    medidas: FOTO_DO_TOPO,
    // De perfil, virada para a esquerda, onde está a frase. No círculo só aparecem os primeiros 690 px
    // da largura: a cabeça inteira cabe neles.
    forma:
      'M385 50C555 50 655 165 655 330C655 440 615 510 575 575C555 610 555 655 580 700C650 740 742 800 850 990H40C60 880 145 815 260 780C292 768 302 740 298 706C260 712 192 716 166 690C142 664 166 640 156 616C144 600 144 588 158 576C142 562 144 544 152 528C120 522 96 508 106 484C126 440 144 410 140 362C126 170 230 50 385 50Z',
  },
  {
    medidas: FOTO_DE_FRENTE,
    forma:
      'M378 22C520 22 598 130 594 270C590 420 500 543 458 543C456 566 470 582 500 590C600 606 690 620 716 680H40C66 620 156 606 256 590C286 582 300 566 298 543C256 543 166 420 162 270C158 130 236 22 378 22Z',
  },
];

for (const { medidas, forma } of DESENHOS) {
  const { largura, altura, larguras } = medidas;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${largura}" height="${altura}"><path d="${forma}" fill="#efe6da" stroke="#655a51" stroke-width="8"/></svg>`;
  for (const width of larguras)
    await sharp(Buffer.from(svg))
      .resize({ width })
      .webp({ lossless: true })
      .toFile(`public/${arquivoDaFoto(medidas, width)}`);
}
