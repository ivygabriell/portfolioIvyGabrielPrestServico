# 003: hospedagem na Cloudflare, só com arquivos estáticos, no lugar da Vercel

## Status

Aceita. A pessoa escolheu a Cloudflare em 2026-12-29 ("tudo na Cloudflare": domínio `.com` e hospedagem), na issue #126. A escolha não cobre publicar, criar conta nem comprar domínio. O que mudou depois está em "Atualização de 2026-12-31", no fim.

## Data

2026-12-29

## Contexto

O site é comercial, tem só arquivos prontos e é montado no computador da pessoa (decisão 002). O projeto estava preparado para a Vercel.

| | Uso comercial | Preço, consultado em 2026-12-29 |
|---|---|---|
| Vercel, plano Hobby | não: "only [...] for your personal or non-commercial use" ([termos](https://vercel.com/legal/terms)) | grátis |
| Vercel, plano Pro | sim | pago por mês ([preços](https://vercel.com/pricing); o valor do dia está na issue #126) |
| Cloudflare Workers, plano Free | os [termos](https://www.cloudflare.com/terms/) não o proíbem; no serviço grátis, vedam receber dados de cartão, o que o site não faz | grátis: "Requests to static assets are free and unlimited", sem custo de armazenamento ([cobrança](https://developers.cloudflare.com/workers/static-assets/billing-and-limitations/)) |
| Domínio na Cloudflare | sim | o preço de custo do registro, sem margem ([Registrar](https://developers.cloudflare.com/registrar/)); o valor do `.com` se confere na compra |

## Decisão

- **Workers Static Assets, sem código.** O `wrangler.json` não tem `main`: a Cloudflare entrega o `dist/`, e nada roda no servidor.
- **Os cabeçalhos ficam em `public/_headers`,** que o build copia para o `dist/`.
- **Barra final:** `html_handling: force-trailing-slash`. `/en` vai para `/en/`.
- **404:** `not_found_handling: 404-page`, que serve o [`404.html` mais próximo](https://developers.cloudflare.com/workers/static-assets/routing/static-site-generation/#custom-404-pages). O `en/404.html` atende tudo dentro de `/en/`, sem regra escrita.
- **Nenhum endereço público por padrão (R-02):** `workers_dev` e `preview_urls` são `false`, e não há rota. Se alguém enviar o site ou ligar o repositório por engano, ele não ganha endereço. O endereço entra na publicação, com o ok da pessoa.
- **O Wrangler não é dependência.** Nenhum comando de envio existe no npm, no CI ou nos ganchos, e um teste cobra isso.
- **`npm run check:envio` confere o `dist/` logo antes do envio** (issue #131). A trava da produção age no build, e `npm run dev` grava a prévia no mesmo `dist/`. O comando recusa a prévia, a página sem o endereço do site ou sem o link do WhatsApp, a silhueta no lugar da foto, uma página de 404 que falta ou está vazia, o `_headers` diferente do de `public/`, o arquivo oculto, o link simbólico e todo arquivo que não seja do site: só passam as quatro páginas, os `.js` e `.css` de `assets/` e o que existe em `public/`. Ele só lê, e a saída não mostra o número. Ele não prova que o site está certo nem que é o de hoje, porque uma produção antiga também passa.
- **`scripts/servir.mjs` imita a Cloudflare** e recusa o que não imita. A Cloudflare ignora em silêncio uma linha errada do `_headers`; aqui ela é erro.

## O que muda para quem visita

| Pedido | Vercel | Cloudflare |
|---|---|---|
| `/en` | 308 para `/en/` | 307 para `/en/` |
| `/en/nao-existe`, sem a barra | 308 para a barra, depois 404 | 404 em inglês, direto |
| `/404.html` | 200 | 307 para `/404/`, que responde 200 e tem `noindex` |
| `/api/...` | 404 da Vercel | a nossa 404 |

## Como foi conferido

A documentação não diz se o `_headers` vale nas 404 e nos redirecionamentos. O [código da Cloudflare](https://github.com/cloudflare/workers-sdk/blob/main/packages/workers-shared/asset-worker/src/handler.ts) aplica os cabeçalhos por último, em qualquer resposta. O servidor local dela (`wrangler dev` 4.177.0), com o site gerado e sem acesso à rede, confirmou: em 44 endereços, os três cabeçalhos chegaram a todas as respostas (200, 307 e 404). Essas respostas são as que `tests/tela/servir.test.ts` cobra do `scripts/servir.mjs`. O site no ar ainda precisa ser conferido, com a lista da issue #23.

## Alternativas consideradas

- **Vercel Pro.** Nada mudaria no código, mas cobra por mês para servir arquivos.
- **Vercel Hobby.** Os termos não permitem este uso.
- **Cloudflare Pages.** Também serve arquivos de graça, mas a [documentação dele](https://developers.cloudflare.com/pages/) manda começar um site novo no Workers: "For new static sites and full-stack applications, start with Cloudflare Workers".
- **Um Worker com código para os cabeçalhos e a 404.** Daria controle total, mas poria código no servidor e cada pedido contaria no limite do plano grátis.
- **Deixar a barra final no padrão (`auto-trailing-slash`).** `/en/` funcionaria igual, mas uma página num arquivo solto perderia a barra.

## Consequências

- O `_headers` vale só para arquivos. Se um dia houver código no servidor, ele precisa pôr os cabeçalhos.
- A Cloudflare não tem uma chave no repositório que desligue o envio automático, como a da Vercel. A trava é não haver endereço: quem ligar um domínio ou o `workers_dev` põe o site no ar. Com o endereço ligado, resta o `check:envio`. Ele não roda sozinho: gere a produção e confira em seguida, sem outro build no meio.
- A Vercel leva o `http://` ao `https://` [sozinha](https://vercel.com/docs/encryption). Na Cloudflare, é uma opção da zona, a [Always Use HTTPS](https://developers.cloudflare.com/ssl/edge-certificates/additional-options/always-use-https/), a ligar na publicação (issue #23).
- Os arquivos saem com `Cache-Control: public, max-age=0, must-revalidate`: o navegador pergunta se mudou antes de usar a cópia. A troca de uma foto aparece na visita seguinte.
- **`/assets/` não tem cache longo** (issue #140). Uma regra `/assets/*` de um ano no `_headers` vale também para a 404: no `wrangler dev` 4.177.0, o arquivo que não existe respondeu com `max-age=31536000, immutable`. No Chromium, essa 404 ficou guardada, e o script não rodou nem depois de o arquivo existir, como pode acontecer ao desfazer uma publicação. O ganho, numa página que a maioria visita uma ou duas vezes, não paga esse risco.
- O Lighthouse mede as 404 em `/404/` e `/en/404/`. As páginas e os limites são os mesmos.
- A conta da Cloudflare pode mudar o HTML no caminho: a [análise de visitas](https://developers.cloudflare.com/web-analytics/get-started/) e a [troca de e-mails](https://developers.cloudflare.com/waf/tools/scrape-shield/email-address-obfuscation/) põem um script na página. A CSP barra o primeiro, que vem de outro domínio, mas não o segundo. As duas opções se conferem na publicação.
- O endereço `workers.dev` é para projetos pessoais, segundo a [documentação](https://developers.cloudflare.com/workers/configuration/routing/workers-dev/). O site usa o domínio próprio.
- O `scripts/servir.mjs` não imita o `ETag`, o `Cache-Control` nem a recusa de métodos que não sejam de leitura.

## Atualização de 2026-12-31

A conta existe, no plano gratuito. Com o ok da pessoa para cada envio, o site foi publicado em 2026-12-30 e de novo em 2026-12-31, num endereço `workers.dev`, provisório até ela comprar o `.com`.

- **O `wrangler.json` do repositório não mudou:** continua sem endereço. A configuração que publica fica fora dele, no computador da pessoa, e é a única com o `workers_dev` ligado.
- **O que foi conferido no ar** está na issue #23: os cabeçalhos em todas as respostas, as 404 nas duas línguas, os arquivos iguais aos gerados e a página inicial sem `noindex`.
- **O que espera o `.com`:** desligar o `workers_dev`, ligar o Always Use HTTPS e conferir de novo a lista da #23. No endereço provisório, o `http://` não vai sozinho para o `https://`.
