# 004: o movimento das seções chega num arquivo só, na primeira interação da pessoa

## Status

Aceita. A Lead aprovou em 2026-12-29, na issue #134.

## Data

2026-12-29

## Contexto

O JavaScript da abertura tem o limite de 90.000 bytes comprimidos. O build conta os scripts da página. O `npm run lhci` conta também os cabeçalhos e a fita do som, pedida logo depois de a página carregar: cerca de 2.590 bytes a mais.

Com Dúvidas, a abertura estava em 86.743 bytes no build e 89.332 na rede. Topo, Serviços e Como funciona somam cerca de 4.840, e a Abertura (R-19) ainda vem. O React sozinho pesa 68.000. Do que é do projeto, o que mais pesa sem servir na primeira tela é o movimento das seções de baixo.

## Decisão

- **Um arquivo só.** `src/secoes/movimentos.ts` reúne o movimento de todas as seções e o movimento comum delas. O React continua dono do conteúdo, que já está no HTML.
- **Pedido na primeira interação:** rolar, mover o ponteiro, tocar ou usar uma tecla. Todo caminho até uma seção de baixo passa por uma delas. A página que já abre rolada, por um link direto ou ao voltar pelo histórico, o pede na hora.
- **Nada é escondido antes de ele chegar.** Com o arquivo atrasado, o que já está à vista aparece pronto, em vez de tocar: é a mesma regra que valia para o que estava à vista quando o script chegava. Sem o arquivo, a página fica inteira e parada, e tudo o que responde ao toque continua respondendo.
- **O que segura a página fica na abertura:** o que evita que ela ande num toque ou que muda a altura de uma seção.
- **A lista de trabalhos sai do JavaScript.** O build põe os trabalhos no HTML, na língua da página, e o navegador os lê de lá (`src/secoes/trabalhos/da-pagina.ts`). Acrescentar um trabalho continua sendo mexer só na `LISTA`, e ele não pesa mais na abertura.
- **O bot e o laço de quadros ficam na abertura**, porque o topo e a página não encontrada os usam na primeira tela.

Como uma seção segue isso está em `src/movimento/LEIA.md`, e só lá.

## Medidas

Bytes comprimidos na abertura de `/`, com Dúvidas. A rede é a conta do Lighthouse, com a fita do som e os cabeçalhos.

| Forma | Build | Rede |
|---|---|---|
| Antes | 86.743 | 89.332 |
| **Como ficou** | **81.543** | **84.131** |
| Só as cenas depois (ensaio) | 83.486 | 86.073 |
| As cenas e o movimento comum depois (ensaio) | 82.220 | não medida |
| As seções de baixo inteiras depois (ensaio) | 78.503 | 81.093 |

A página que já abre rolada, como `/#duvidas` ou ao voltar pelo histórico, baixa o arquivo na hora: 90.139 bytes na rede, contra 89.480 antes, os dois já com a correção da #116. São cerca de 660 bytes a mais, o custo de vir em dois arquivos. A meta e o `npm run lhci` medem a página sem âncora, e isso não muda.

## Alternativas consideradas

- **As seções de baixo inteiras fora da abertura** (`lazy` e `Suspense`). Tira mais, 8.240 bytes. No ensaio, com o arquivo falhando, a seção Dúvidas sumiu da página. Dá para contornar, mas as perguntas e as abas não responderiam ao toque até o arquivo chegar.
- **Um arquivo por seção.** Os pedaços comprimem pior separados, e seriam sete pedidos no lugar de um.
- **A lista de trabalhos só na língua da página**, em dois arquivos ou separada pelo build. Tira menos da metade, e cada trabalho novo continuaria pesando.
- **Pedir quando a seção se aproxima da tela.** Numa tela alta, a primeira seção de baixo já está perto ao abrir, e o arquivo voltaria para a abertura. Quem pula pelo menu chegaria antes dele.
- **Pedir com a página ociosa**, como a fita do som. O arquivo contaria na abertura, e o limite é da rede.

## Consequências

- Num pulo que seja a primeira interação de todas, ou numa rede lenta, a cena da seção de chegada aparece pronta.
- Os bots de Dúvidas e de Trabalhos, que não aparecem sem script, só aparecem quando o arquivo chega, já no lugar.
- O HTML de Trabalhos leva três marcas (`data-id`, `data-cor` e `data-tela`) que o navegador lê. O `da-pagina.test.ts` falha se o HTML e a lista deixarem de bater.
- Uma seção nova acrescenta uma linha em `movimentos.ts`. O `src/movimento/abertura.test.ts` acusa, pelo nome, o arquivo que voltar para a abertura, e guarda a lista do que fica nela, com o motivo.
- O limite que aperta é o da rede: o número do build precisa ficar cerca de 2.600 bytes abaixo dele.
