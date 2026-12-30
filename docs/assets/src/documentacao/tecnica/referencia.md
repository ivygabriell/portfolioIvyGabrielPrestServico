# Referência

## Endereços

| Endereço                        | Resposta                                          |
| ------------------------------- | ------------------------------------------------- |
| `/`                             | A página em português                             |
| `/en/`                          | A página em inglês                                |
| `/en`                           | 307 para `/en/`                                   |
| Qualquer outro                  | 404, com a página de endereço errado em português |
| Qualquer outro dentro de `/en/` | 404, com a página em inglês                       |

As seções têm âncoras iguais nas duas línguas: `#servicos`, `#ia`, `#como`, `#medida`, `#trabalhos`, `#quem` e `#duvidas`.

## Configuração

O build lê quatro variáveis de ambiente. Nenhuma é necessária para a prévia.

| Variável   | Valores                                       | Sem ela                                                     |
| ---------- | --------------------------------------------- | ----------------------------------------------------------- |
| `AMBIENTE` | `previa` ou `producao`                        | prévia                                                      |
| `SITE_URL` | O endereço do site, com `https` e sem caminho | Na prévia, os endereços ficam relativos; a produção não sai |
| `WHATSAPP` | Código do país, DDD e número                  | Vale `privado/whatsapp.txt`; vazia, o site sai sem número   |
| `FOTOS`    | `silhueta`, para ignorar as fotos             | Valem as de `privado/`, se existirem                        |

A pasta `privado/` pode ter `foto-topo.webp` (839 × 964 px), `foto.webp` (756 × 652 px), `whatsapp.txt` e `nao-citar.txt`, a lista de termos que o site não menciona.

## Comandos

| Comando                          | O que faz                                                         |
| -------------------------------- | ----------------------------------------------------------------- |
| `npm ci`                         | Instala as dependências e liga o gancho do Git                    |
| `npm run dev`                    | Gera o site e o abre em `http://localhost:4173/`                  |
| `npm run build`                  | Gera o site em `dist/`                                            |
| `npm run servir`                 | Serve o `dist/` em `http://127.0.0.1:4321`; `PORTA` muda a porta  |
| `npm test`                       | Testes rápidos                                                    |
| `npm run test:tela`              | Testes de tela, sobre o `dist/`                                   |
| `npm run check`                  | Silenciados, tipos, lint e formato                                |
| `npm run check:tarefa`           | A conferência antes de entregar, em até 60 segundos               |
| `npm run check:rapida`           | Os testes e a cobertura das linhas novas, sem os dois mais lentos |
| `npm run check:cobertura`        | Todos os testes e a cobertura das linhas novas                    |
| `npm run check:privado`          | Dado privado nos arquivos e nos commits fora da `main`            |
| `npm run check:envio`            | Se o `dist/` é uma produção pronta                                |
| `npm run check:vulnerabilidades` | Dependências com falha conhecida                                  |
| `npm run lhci`                   | As metas de carregamento, sobre o `dist/`                         |

## Cabeçalhos

O [_headers](../../../../../public/_headers) vale para toda resposta, inclusive a 404 e o redirecionamento.

| Cabeçalho                 | Valor                                                                             |
| ------------------------- | --------------------------------------------------------------------------------- |
| `Content-Security-Policy` | `default-src 'self'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'` |
| `X-Content-Type-Options`  | `nosniff`                                                                         |
| `Referrer-Policy`         | `strict-origin-when-cross-origin`                                                 |

## Imagens deste documento

| Comando                          | O que gera                                                                        |
| -------------------------------- | --------------------------------------------------------------------------------- |
| `node docs/assets/src/gerar.mjs` | Todos os desenhos, as capturas e a demonstração; aceita nomes, como `banner topo` |
| `node docs/assets/src/pdf.mjs`   | Este PDF                                                                          |

As capturas usam um site gerado na hora, com a silhueta e sem o número. O programa confere as duas coisas e para antes da primeira imagem se achar uma foto. A demonstração precisa do `ffmpeg`.
