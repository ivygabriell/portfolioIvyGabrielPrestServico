# Decisões importantes

Cada linha leva ao registro completo, com o contexto, as alternativas e as consequências.

| Decisão                | Escolha                                             | Alternativa descartada                                      | Registro                                                                            |
| ---------------------- | --------------------------------------------------- | ----------------------------------------------------------- | ----------------------------------------------------------------------------------- |
| Como as páginas nascem | React desenhado no build e assumido no navegador    | Next.js, e React só no navegador                            | [SPEC.md, "Como o React entra"](../../../../../SPEC.md)                             |
| Limite de JavaScript   | 90 KB na abertura                                   | 30 KB, em que o React não cabe                              | [SPEC.md, "Decisões da pessoa"](../../../../../SPEC.md)                             |
| Telas de exemplo       | Prontas no HTML, numa ilha que o React não assume   | Componente comum, que deixava 166 bytes livres no limite    | [Decisão 001](../../../../../processo/decisoes/001-telas-vivas.md)                  |
| Fotos                  | Só no build, no lugar de uma silhueta de mesmo nome | A hospedagem montar o site, com as fotos em mais um serviço | [Decisão 002](../../../../../processo/decisoes/002-fotos-locais.md)                 |
| Hospedagem             | Cloudflare, só com arquivos                         | Vercel, cujo plano grátis não aceita uso comercial          | [Decisão 003](../../../../../processo/decisoes/003-hospedagem-na-cloudflare.md)     |
| Movimento das seções   | Num arquivo só, na primeira interação               | As seções de baixo inteiras fora da abertura                | [Decisão 004](../../../../../processo/decisoes/004-movimento-depois-da-abertura.md) |
| Som                    | Criado no navegador, só em resposta a um clique     | Arquivos de áudio e som de rolagem                          | [Requisito R-22](../../../../../processo/requisitos.md)                             |
