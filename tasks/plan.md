# Implementation Plan: site de serviços — V1

Source spec: SPEC.md e SPEC-desenho-novo.md

Situação: **aprovado pela pessoa em 2026-12-24**. As tarefas vivem nas issues do GitHub; esta lista é o índice, na ordem de construção. O estado de cada tarefa é o da issue.

**Revisão de 2026-12-28, com o desenho novo aprovado pela pessoa:** entram as tarefas T23 a T29, e as seções passam a seguir o desenho novo. As issues #13 a #23 ainda descrevem o desenho antigo: não as use antes de a Lead reescrever. A ordem que vale é a da seção "Ordem depois do desenho novo".

**Segunda revisão de 2026-12-28, aprovada pela pessoa:** a copy completa, IA e Automação no topo, telas vivas em quatro seções e som só de clique. A ordem não muda. Ela pediu para seguir até o fim sem parar, desde que o caminho não mude.

**Situação em 2026-12-30:** as nove seções e a abertura estão na `main`. Restam só os PRs do fim, da conferência (#23) e da documentação (#24), e a publicação, que espera o ok da pessoa. No caminho, a #134 mudou a ordem: o movimento das seções passou a chegar depois da abertura (decisão 004), e as últimas seções entraram empilhadas, uma sobre a outra.

**Situação em 2026-12-31:** o plano terminou, e o site está no ar em endereço provisório desde 2026-12-30. O que veio depois, das issues #151 a #169, está só nas issues.

## Overview

Reconstruir em React a página aprovada, em português e inglês, com as proteções e os testes antes das seções. Nada é publicado neste plano.

## Architecture Decisions

- A geração do HTML e as verificações partem do que o portfólio já provou, copiadas e adaptadas.
- Proteções primeiro: o que entra num repositório público não se desfaz.
- A página não encontrada vem antes das seções: é pequena e exercita cabeçalho, botão, bot e idioma de uma vez.
- A conta da rolagem (T15) vem separada do desenho dela (T16), que é a parte de maior risco.
- Uma Builder para cada tarefa pronta que não colide, sem número fixo. As seções são independentes; só `src/paginas/Inicio.tsx` é comum, com uma linha por seção.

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

| Tarefa | Issue | Trilha | Tamanho | Requisitos | Depende de |
|---|---|---|---|---|---|
| T23 · Moldura: textos comuns, menu com sete seções que desenrola e rodapé | #53 | Padrão | M | R-03, R-04, R-13, R-21 | T10 |
| T24 · Vamos começar: WhatsApp e trava da produção | #54 | Profundo | M | R-05, R-02, R-01 | T23 |
| T25 · Tema claro e escuro | #55 | Padrão | M | R-18, R-14 | T23 |
| T26 · Aparelhos e telas vivas: medir, escolher e fazer a base | #56 | Padrão | M | R-07, R-15 | T23 |
| T30 · Movimento comum: títulos, botão e entrada dos blocos | #57 | Padrão | M | R-21, R-14 | T25 |
| T31 · Som de clique: a fita, o botão e o ouvinte da página | #61 | Padrão | M | R-22, R-14 | T30 |
| T32 · Fotos locais: as duas fotos, as silhuetas e a trava da produção | #64 | Profundo | S | R-01, R-02, R-07, R-11 | T24 |
| T11 e T12 · Topo, na branch do PR #47 | #13 e #14 | Padrão | M | R-07, R-01 | T24, T25, T26, T30, T31, T32 |
| T28 · Abertura com o nome | #59 | Padrão | S | R-19, R-15 | T11 e T12 |
| T29 · IA na sua operação | #60 | Padrão | M | R-20 | T24, T25, T30, T31 |
| T15 e T16 · Como funciona, na branch do PR #46 | #17 e #18 | Padrão | M | R-09 | T24, T25, T30, T31 |
| T17 · Sob medida: o pronto e o que se constrói | #19 | Padrão | M | R-10 | T24, T25, T26, T30, T31 |
| T18 · Sobre mim, na branch do PR #49 | #20 | Profundo | M | R-11, R-01 | T24, T25, T30, T31, T32 |
| T19 · Dúvidas: dez perguntas | #21 | Padrão | S | R-12 | T24, T25, T30, T31 |
| T20 · Chamada final | #22 | Padrão | M | R-13 | T24, T25, T30, T31 |
| T13 e T14 · Serviços, na branch do PR #48 | #15 e #16 | Padrão | M | R-08 | T24, T25, T26, T30, T31 |
| T27 · Trabalhos | #58 | Padrão | M | R-17 | T24, T25, T26, T30, T31 |
| T21 · Conferir a página inteira | #23 | Padrão | M | R-14, R-15 | todas as seções |
| T22 · README e documentação | #24 | Básico | M | sem R-xx aplicável | T21 |

Correm juntas todas as tarefas prontas: as dependências já estão na `main`, e os arquivos não se cruzam com os de uma tarefa aberta. A T32 só depende da T24. As seções abrem todas juntas quando as dependências de cada uma entrarem.

**Paradas:** nenhuma no meio, por pedido da pessoa em 2026-12-28. Só um desvio do plano para o trabalho. No fim, ela vê, ouve e aprova o site inteiro. A publicação pede outra aprovação.

## Risks and Mitigations

| Risk | Impact | Mitigation |
|---|---|---|
| A linha da rolagem se comporta diferente em cada navegador | High | conta pura e testada na T15; teste em pontos fixos nos três motores na T16 |
| Um dado privado entra no histórico público | High | T03 antes de qualquer seção; a foto só existe em `privado/` |
| O Firefox não roda | Med | provado no CI já na T02 |
| O inglês, com outro tamanho, quebra o desenho | Med | cada seção é testada nas duas línguas |
| O React deixa pouca folga de JavaScript | Med | limite de 90 KB medido em todo PR a partir da T05 |
| A 404 em inglês não funciona na Cloudflare | Low | provada no runtime dela, no computador; conferida de novo com o site no ar (#23) |

## Open Questions

Só da pessoa: o domínio `.com`, o "Vamos começar" num celular e os endereços dos trabalhos. Cada publicação nova pede outro ok.
