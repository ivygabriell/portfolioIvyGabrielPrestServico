# 002: as fotos da pessoa entram só no build, pelo sharp, no lugar de uma silhueta do mesmo nome

## Status

Aceita. A Lead aprovou o `sharp` e a mudança no `lighthouserc.mjs` em 2026-12-29, na issue #64. A pessoa decidiu no mesmo dia de onde a produção tira as fotos, na issue #124.

## Data

2026-12-29

## Contexto

O site mostra duas fotos da pessoa, e o repositório é público. As fotos só existem em `privado/`, no computador dela. O histórico público não se apaga, então uma foto que entrasse por engano ficaria lá.

A do topo pode ser o maior elemento da abertura, e o LCP tem o limite de 2,5 s: ela precisa sair em mais de um tamanho. O arquivo de uma câmera também pode trazer EXIF com o lugar e a data.

## Decisão

- **Mesmo nome, dois conteúdos.** `public/` tem uma silhueta para cada arquivo servido. O build troca a silhueta pela foto dentro de `dist/`, que o Git ignora. O HTML e o JavaScript são iguais nos dois casos, e a hidratação não precisa saber qual das duas está lá.
- **`sharp` 0.35.6, só no build.** Ele gera as larguras, aplica a posição do EXIF, converte a cor para sRGB e deixa os metadados de fora, que é o [comportamento padrão dele](https://sharp.pixelplumbing.com/api-output/). Só abre quando há uma foto, e nunca vai para o navegador.
- **A foto errada para o build.** Só passa um WebP inteiro, na medida exata, e a do topo precisa ter fundo transparente. A cópia da silhueta também é recusada. O limite de pixels é o da própria foto. A mensagem diz o nome do arquivo e a medida, sem o erro do `sharp`.
- **`FOTOS=silhueta`** gera o site como se as fotos não existissem. A guarda dos testes de tela para se achar em `dist/` algo diferente das silhuetas, antes de abrir a página: nenhuma captura nem trace mostra a foto.
- **O Lighthouse não guarda a tela.** `final-screenshot`, `screenshot-thumbnails` e a captura da página inteira estão desligadas. As metas, o perfil e o número de medidas não mudaram.
- **A produção é montada no computador da pessoa.** O build lê as fotos e o número do WhatsApp de `privado/`, e o site vai pronto para a hospedagem. As fotos originais e a pasta não saem do computador. Como enviar é da tarefa de publicação.

## Alternativas consideradas

- **O Chromium do Playwright, no lugar do `sharp`.** Evitaria uma dependência, porque ele já está no projeto. Mas o build passaria a precisar de um navegador, também na hospedagem, e a página teria de abrir a foto. O WebP sairia do `canvas`, sem controle do perfil de cor nem de um limite de pixels.
- **A pessoa exportar cada tamanho à mão.** Nada a instalar, mas os metadados e a cor dependeriam de alguém lembrar, a cada troca de foto.
- **Outro endereço para a foto.** O HTML mudaria com ela, e o navegador precisaria ler qual das duas o build pôs.
- **A hospedagem montar o site, com as fotos num [armazenamento fechado](https://vercel.com/docs/vercel-blob/private-storage).** Era o plano do `SPEC.md`. Pediria guardar as fotos em mais um serviço e uma chave para o build ler de lá.

## Consequências

- Trocar a foto é trocar o arquivo em `privado/` e gerar o site de novo.
- Um ponto com alfa abaixo de 16 (de 255) perde a cor e o alfa antes de a foto mudar de tamanho: num recorte mal apagado, o fundo não aparece, mas iria no arquivo. Um fundo mais visível do que isso continua, e se vê na tela.
- As silhuetas são WebP sem perda, e o `check:privado` recusa outro tipo em `public/foto*.webp`, mesmo na lista. Uma foto salva sem perda e posta na lista só é recusada por `tests/trava/silhuetas.test.ts`.
- O build recusa uma pasta de saída que o Git veria.
- Trocar uma medida pede: `src/fotos/medidas.mjs`, a proporção em `src/fotos/fotos.css`, `node scripts/silhuetas.mjs` e a lista em `scripts/binarios-conhecidos.txt`.
- O CI só mede a silhueta. O LCP com a foto real é conferido no computador da pessoa, com `npm run build` e `npm run lhci`.
- O endereço não tem hash. Se um dia a hospedagem guardar as imagens por muito tempo, a troca da foto demora a aparecer.
- Publicar depende do computador da pessoa: na hospedagem não existe `privado/`, e o build de produção para sem as fotos.
