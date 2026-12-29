# Memória do site de serviços

Desenho que vale (2026-12-28): o protótipo `site-servicos/viva/`, no computador da pessoa, fora do Git. Ela aprovou a copy completa, IA e Automação no topo, o item "IA" no menu, telas vivas no topo, em Serviços, em Sob medida e em Trabalhos, e o som só de clique. Está em `SPEC-desenho-novo.md`, nos requisitos, em `processo/textos-desenho-novo.md` e nas telas; o `textos.md` só muda junto com o código, porque um teste compara os dois. Os PRs #46 a #49 são do desenho antigo: não integre como estão, reaproveite nas mesmas branches. Os worktrees deles foram fechados em 2026-12-28; o do topo tinha ajustes sem commit, guardados como `wip` na branch. O #47 e o #48 não compilam juntos (`topo.nomes`), e o #48 tem um defeito de rolagem no R-08.

Estado (2026-12-29): T01 a T10 (#3 a #12), T23 a T26 (#53 a #56) e T32 (#64) integradas, com os cabeçalhos de segurança (#33), o movimento dos bots por seção (#42) e o servidor de testes (#43). Prontos: identidade, menu e rodapé com sete seções, idioma, "Vamos começar" com o WhatsApp e a trava do número, bots, página não encontrada, tema claro e escuro, fotos pelo build e a base das telas vivas. Em construção: movimento (#57) e a divisão dos testes de tela no CI (#76). Faltam o som e as seções. Nada publicado.

Decisões da pessoa:
- As decisões de produto estão em `processo/requisitos.md`.
- Todas as sessões usam `claude-opus-5-6`. Em 2026-12-29 ela confirmou: o máximo de tarefas ao mesmo tempo, desde que não deem conflito. O "até quatro" que estava aqui foi escrito pela Lead, e não por ela.
- Proteção simples da `main` desde 2026-12-29, a pedido dela: PR e os sete checks do CI verdes, sem aprovação no GitHub. Sem política automática de integração. Um "ok" na conversa vale como aprovação, sem frase exata. Os testes do CI continuam obrigatórios em todo PR.
- React, por escolha da pessoa, no lugar do Astro que a Lead propôs.
- Repositório público: foto, preços, contatos, chaves e as anotações de decisão do protótipo ficam fora. A lista do que não se cita fica só no computador dela, em `privado/nao-citar.txt`, que o Git ignora. Sem o arquivo, o `check:privado` avisa: peça a lista a ela.
- Respostas curtas, em português. Escolha de desenho: mostrar variações funcionando no navegador; ela escolhe e corrige com mensagens curtas.
- Sem paradas até o fim do plano (2026-12-27). Só a publicação, o desvio do plano e o que a seção Este projeto lista esperam o ok dela.

Pendências:
- Decisão da pessoa: o `CONSTRAINTS.md` diz que o Lighthouse mede `/` e `/en/`; desde a T10 ele mede também as duas páginas de 404. Falta o ok para corrigir a frase; os limites não mudam.
- Da pessoa, antes de publicar: ouvir os sons também num celular e tocar em "Vamos começar" para conferir se abre a conversa certa. O build valida o formato do número, não um dígito trocado.
- Da Lead: seguir o `tasks/plan.md` até o fim, sem parar, como a pessoa pediu em 2026-12-28. Só um desvio do plano ou a publicação esperam por ela. A cada merge, abra todas as tarefas prontas que não colidem, inclusive bugs. Em 2026-12-29 ela pediu para não receber mais pedidos de aprovação até o código estar todo pronto.
- Da pessoa, antes de publicar: os trabalhos que ficam e onde o site de cada um mora. Os doze do protótipo são exemplos.
- Antes de publicar: número do WhatsApp, as duas fotos reais, domínio e plano da hospedagem, todos da pessoa. O número e as fotos nunca entram no repositório.
- Com as fotos reais, no computador da pessoa: conferir o enquadramento, o LCP e se sobrou fundo no recorte da foto do topo. E decidir de onde a produção tira as fotos; a Lead sugeriu montar o site no computador dela e enviar pronto.
- Da pessoa, no fim: ver o primeiro "4" da página não encontrada no escuro, que fica apagado (2,69:1). É só desenho.
- Na publicação: a documentação da Vercel não diz se `deploymentEnabled: false` barra o primeiro deploy ao importar o repositório. Não conecte o repositório à Vercel antes do ok dela, e defina `AMBIENTE=producao` só no ambiente Production.
- Na primeira prévia hospedada, conferir com `curl -I`: `/en/nao-existe/` responde 404 em inglês; a CSP, o `nosniff` e o `Referrer-Policy` chegam às duas 404; `/en/nao-existe` vai para a barra final e depois 404; o que `/api/x/` e `//example.com/a` devolvem. Aceito: um endereço que começa com `/api` recebe a 404 da Vercel.

Aprendizados:
- Trocar uma captura exige manter a linha antiga em `scripts/binarios-conhecidos.txt` até o merge. O próximo PR que tocar a lista tira as linhas repetidas mais antigas.
- O teste de som mede a saída de áudio de verdade, e não só se o som foi pedido.
- Som de rolagem e de cena foi tentado mais de uma vez, e a pessoa o achou com defeito: o número de sons mudava com a velocidade da rolagem. Ficou só o som de clique. Não proponha som de cena de novo.
- Em Sob medida, a pessoa recusou duas rodadas em que quem visita escolhia algo. Ela quer que a seção explique sozinha: o serviço nasce do contexto.
- As instruções de cada tarefa apontam para o harness, sem copiar as regras dele (pedido da pessoa, 2026-12-29).
- As revisões também disputam a fila dos comandos pesados: com seis ao mesmo tempo, uma Builder esperou 27 minutos. Dê prazo a quem mede desempenho.
- Um teste com número ímpar de cliques passou com dois deles perdidos. Conte os eventos, e não só o estado final.
- O Firefox do Playwright não abre no computador dela; a prova dele é o CI.
- CI verde na branch não garante a `main`: lá a base da comparação é outra. Simule com um SHA real em `BASE_DO_DIFF` e confira a execução depois do merge.
- O repouso do computador corta as respostas das Builders. Depois de cada repouso, retome as sessões e peça um commit a cada fatia verde.
- Teste que gera o site roda numa cópia (`copiarProjeto()`). Na raiz, dois builds disputam a `dist-ssr/` e falham ao acaso.
- Um check só está pronto quando um teste prova que ele bloqueia. Na T05, a revisão achou isso trocando o código de saída.
- Antes de abrir seções em paralelo, feche o que elas dividem. O contrato dos bots (#42) nasceu disso, e a revisão achou nos exemplos dele erros que as seções copiariam.
- Revisor que faz mutação trabalha numa cópia. Mesmo assim, confira a pasta principal com `git status` depois: em 2026-12-27 um script escreveu nela por engano, e foi desfeito.

Tarefas (issue · trilha · sessão · passagens · retrabalho):
- #5 (T03) · Profundo · Builder · sessão fechada no meio e retomada em outra, na mesma branch · ajuste depois da revisão
- #6 (T04) · Profundo · Builder · idem · um teste acrescentado depois da revisão
- #7 (T05) · Profundo · Builder · nenhuma · dividida em dois PRs (#30 e #31), cada um com um ajuste depois da revisão
- #8 a #10 (T06 a T08) · Padrão · Builder · nenhuma · sem registro
- #11 (T09) · Padrão · Builder · nenhuma · dividida em dois PRs (#38 e #39)
- #12 (T10) · Padrão, com segurança · Builder · o computador reiniciou; retomada na mesma branch · ajuste depois da revisão: um teste antigo tinha ficado mais fraco
- #53 (T23) · Padrão · Builder · nenhuma · ajustes depois do CI e da revisão: menu a 900 px e título a 320 px
- #54 (T24) · Profundo · Builder · parada várias vezes pelo repouso do computador, na mesma sessão · ajuste depois da revisão: DDD na produção e busca do número de verdade no `check:privado`
- #43 (servidor de testes) · Básico · Builder · nenhuma · sem retrabalho
- #55 (T25) · Padrão · Builder · reinício do aplicativo · ajuste depois da revisão, no teste de cliques e na impressão
- #56 (T26) · Padrão · Builder · reinício do aplicativo · duas rodadas de ajuste depois da revisão; PR com perto de 2.000 linhas, exceção registrada
- #64 (T32) · Profundo · Builder · reinício do aplicativo · ajuste depois da revisão: fundo recuperável no recorte e erro nosso que culpava a foto
- As três correram juntas, sem colisão além do `bancada.ts`. O consumo de cada sessão não foi medido.
- #42 (movimento dos bots) · Padrão · Builder · nenhuma · ajuste depois da revisão, no contrato escrito e em testes

---

# Memória do projeto

A memória do projeto é o que a próxima sessão precisa saber para não recomeçar do zero. Guarde em `processo/memoria-do-projeto.md`. **Regra:** guarde o que não dá para descobrir lendo o código ou o histórico (decisões, preferências, pendências e aprendizados), e nunca dados sensíveis.

## O que guardar

| Tipo | Exemplos |
|---|---|
| **Quem é a pessoa e como trabalha** | Idioma das respostas, preferências de comunicação e como confirmar a interpretação do pedido |
| **Fluxo combinado** | Uma branch por mudança; enviar a branch antes de integrar; só a Lead integra; proteção simples da `main` (2026-12-29), sem política automática de integração (2026-12-24) |
| **Decisões do projeto** | Público-alvo, estrutura aprovada, paleta, o que não pode mudar, o que ficou de fora e por quê |
| **Estado** | O que está integrado, o que está em andamento, o endereço do repositório, os comandos de teste |
| **Pendências** | Lista curta e viva, com a decisão que cada uma espera |
| **Aprendizados** | O que mudou no aceite ou na verificação do projeto após uma regressão |
| **Tarefas e retrabalho** | Por tarefa: a issue, a sessão (Builder #N, Designer), as passagens por cota, se houve retrabalho e por quê, e o consumo. É a medida do trabalho na Fase 9 |
| **Referências** | Onde estão a spec, o plano, o painel de tarefas e a referência estudada |

## O que NÃO guardar

- E-mail, telefone, tokens, chaves e senhas.
- O que já está no código ou no histórico do Git (estrutura de arquivos, quem mudou o quê).
- Detalhes que só valem para a conversa de hoje.

## Gabarito

```markdown
---
name: nome-curto-do-projeto
description: uma linha que diga para que serve esta memória
type: project
---

Estado (AAAA-MM-DD): o que está integrado e onde (repositório, branch principal, comandos de teste).

Decisões da pessoa: ...

Pendências (em aberto):
- ...

Tarefas (issue · trilha · sessão · passagens · retrabalho · consumo):
- #N · Padrão · Builder (API e dados) · nenhuma · sem retrabalho · consumo da sessão

**Why:** por que esta memória existe.
**How to apply:** como usar nas próximas sessões.
```

Mantenha **uma linha por memória** no índice (`MEMORY.md`), com um gancho que diga quando ela é relevante, e atualize ou apague memórias que ficaram erradas.
