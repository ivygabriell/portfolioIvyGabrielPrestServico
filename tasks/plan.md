# Implementation Plan: site de serviços — V1

Source spec: SPEC.md e SPEC-desenho-novo.md

Situação: **aprovado pela pessoa em 2026-12-24**. As tarefas vivem nas issues do GitHub; esta lista é o índice, na ordem de construção. O estado de cada tarefa é o da issue.

**Revisão de 2026-12-28, com o desenho novo aprovado pela pessoa:** entram as tarefas T23 a T29, e as seções passam a seguir o desenho novo. As issues #13 a #23 ainda descrevem o desenho antigo: não as use antes de a Lead reescrever. A ordem que vale é a da seção "Ordem depois do desenho novo".

## Overview

Reconstruir em React a página aprovada, em português e inglês, com as proteções e os testes antes das seções. Nada é publicado neste plano.

## Architecture Decisions

- A geração do HTML e as verificações partem do que o portfólio já provou, copiadas e adaptadas.
- Proteções primeiro: o que entra num repositório público não se desfaz.
- A página não encontrada vem antes das seções: é pequena e exercita cabeçalho, botão, bot e idioma de uma vez.
- A conta da rolagem (T15) vem separada do desenho dela (T16), que é a parte de maior risco.
- Uma Builder por vez. A partir da T10, as seções são independentes e duas podem correr juntas; só `src/paginas/Inicio.tsx` é comum, com uma linha por seção.

## Task List

### Fase 1: base

| Tarefa | Issue | Trilha | Tamanho | Requisitos | Depende de |
|---|---|---|---|---|---|
| T01 · Gerar a página mínima em português e inglês | #3 | Padrão | M | R-03 | nenhuma |
| T02 · Rodar os testes de tela nos três navegadores | #4 | Padrão | M | R-14, R-15 | T01 |
| T03 · Recusar dado privado no repositório | #5 | Profundo | M | R-01 | T01 |
| T04 · Travar a versão de produção | #6 | Padrão | S | R-02 | T01 |
| T05 · Cobrar as metas de qualidade no CI | #7 | Profundo | M | R-14, R-15 | T02, T03 |

**Parada:** as proteções funcionam, e o Firefox roda no CI. Se falhar, resolver antes de seguir.

### Fase 2: o que todas as seções usam

| Tarefa | Issue | Trilha | Tamanho | Requisitos | Depende de |
|---|---|---|---|---|---|
| T06 · Pôr identidade, textos, cabeçalho e rodapé | #8 | Padrão | M | R-03, R-04 | T02 |
| T07 · Abrir o menu do celular e trocar de idioma | #9 | Padrão | S | R-03, R-04 | T06 |
| T08 · Pedir orçamento num ponto só | #10 | Padrão | S | R-05 | T06 |
| T09 · Criar o bot e o laço de movimento | #11 | Padrão | M | R-06, R-14 | T06 |
| T10 · Fazer a página não encontrada | #12 | Padrão | S | R-16 | T07, T08, T09 |

**Parada:** a pessoa vê o 404, o menu e os bots no computador e no celular.

### Fase 3: primeira metade da página

| Tarefa | Issue | Trilha | Tamanho | Requisitos | Depende de |
|---|---|---|---|---|---|
| T11 · Topo: escolher o serviço | #13 | Padrão | M | R-07 | T10 |
| T12 · Topo: telas de exemplo e passagem automática | #14 | Padrão | M | R-07 | T11 |
| T13 · Serviços: abrir e fechar as frases | #15 | Padrão | M | R-08 | T10 |
| T14 · Serviços: cenas de exemplo | #16 | Padrão | M | R-08 | T13 |
| T15 · Como funciona: etapas paradas e conta da linha | #17 | Padrão | M | R-09 | T10 |
| T16 · Como funciona: linha desenhada pela rolagem | #18 | Padrão | M | R-09 | T15 |

**Parada:** a pessoa compara topo, Serviços e Como funciona com o protótipo.

### Fase 4: segunda metade da página

| Tarefa | Issue | Trilha | Tamanho | Requisitos | Depende de |
|---|---|---|---|---|---|
| T17 · Sob medida: chave e blocos | #19 | Padrão | M | R-10 | T10 |
| T18 · Quem faz: verbos, silhueta e foto local | #20 | Profundo | M | R-11, R-01 | T03, T10 |
| T19 · Dúvidas: seis perguntas | #21 | Padrão | S | R-12 | T10 |
| T20 · Chamada final: os bots trazem a placa | #22 | Padrão | M | R-13 | T10 |
| T21 · Conferir a página inteira | #23 | Padrão | M | R-14, R-15 | T12, T14, T16, T17, T18, T19, T20 |
| T22 · README e documentação | #24 | Básico | M | sem R-xx aplicável | T21 |

**Parada:** a pessoa aprova o site inteiro. Depois, com outra aprovação, vem a publicação.

### Ordem depois do desenho novo

| Tarefa | Trilha | Tamanho | Requisitos | Depende de |
|---|---|---|---|---|
| T23 · Moldura: textos comuns, menu com seis seções que desenrola e rodapé | Padrão | M | R-03, R-04, R-13, R-21 | T10 |
| T24 · Vamos começar: WhatsApp e trava da produção | Profundo | M | R-05, R-02, R-01 | T23 |
| T25 · Tema claro e escuro | Padrão | M | R-18, R-14 | T23 |
| T26 · Aparelhos e telas de exemplo: medir, escolher e fazer a base | Padrão | M | R-07, R-15 | T23 |
| T30 · Movimento comum: títulos, botão e entrada dos blocos | Padrão | M | R-21, R-14 | T25 |
| T11 e T12 · Topo, na branch do PR #47 | Padrão | M | R-07 | T24, T25, T26, T30 |
| T28 · Abertura com o nome | Padrão | S | R-19, R-15 | T11 e T12 |
| T29 · IA na sua operação | Padrão | M | R-20 | T24, T25, T30 |
| T15 e T16 · Como funciona, na branch do PR #46 | Padrão | M | R-09 | T24, T25, T30 |
| T17 · Sob medida: o pronto e o que se constrói | Padrão | M | R-10 | T24, T25, T26, T30 |
| T18 · Sobre mim, na branch do PR #49, e foto local | Profundo | M | R-11, R-01 | T24, T25, T30 |
| T19 · Dúvidas: nove perguntas | Padrão | S | R-12 | T24, T25, T30 |
| T20 · Chamada final | Padrão | M | R-13 | T24, T25, T30 |
| T13 e T14 · Serviços, na branch do PR #48 | Padrão | M | R-08 | T24, T25, T26, T30 |
| T27 · Trabalhos | Padrão | M | R-17 | T24, T25, T26, T30 |
| T21 · Conferir a página inteira | Padrão | M | R-14, R-15 | todas as seções |
| T22 · README e documentação | Básico | M | sem R-xx aplicável | T21 |

T24, T25, T26 e T30 tocam arquivos comuns e correm uma por vez. As seções correm juntas depois delas, até quatro.

**Paradas:** depois da T26 e da T30, a pessoa vê a moldura, os dois temas, um aparelho pronto e um título em movimento. No fim, aprova o site inteiro. A publicação pede outra aprovação.

## Risks and Mitigations

| Risk | Impact | Mitigation |
|---|---|---|
| A linha da rolagem se comporta diferente em cada navegador | High | conta pura e testada na T15; teste em pontos fixos nos três motores na T16 |
| Um dado privado entra no histórico público | High | T03 antes de qualquer seção; a foto só existe em `privado/` |
| O Firefox não roda | Med | provado no CI já na T02 |
| O inglês, com outro tamanho, quebra o desenho | Med | cada seção é testada nas duas línguas |
| O React deixa pouca folga de JavaScript | Med | limite de 90 KB medido em todo PR a partir da T05 |
| A 404 em inglês não funciona na Vercel | Low | conferida na primeira prévia hospedada, antes de publicar |

## Open Questions

Antes da T17: a confirmação do inglês novo de Sob medida. Só para publicar: os trabalhos que ficam e o site de cada um, domínio, plano da hospedagem, armazenamento da foto e o número do WhatsApp.
