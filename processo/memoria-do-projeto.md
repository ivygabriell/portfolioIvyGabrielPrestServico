# Memória do site de serviços

Desenho novo (2026-12-28): a pessoa aprovou outra estrutura, com WhatsApp no lugar do chat, Trabalhos, Sobre mim e tema escuro. Está em `SPEC-desenho-novo.md`, nos requisitos, em `processo/textos-desenho-novo.md` e nas telas; o `textos.md` só muda junto com o código, porque um teste compara os dois; a ordem nova está no `tasks/plan.md`. Em 2026-12-28 ela aprovou tudo o que está nas specs, com o inglês e os trabalhos de exemplo. Ainda em 2026-12-28 ela escolheu o movimento "Sobe" (R-21) e trocou Sob medida pela cena da planta que se constrói (R-10), e pediu efeitos sonoros, com o site começando com o som ligado (R-22). Depois pôs a própria foto no topo, de perfil e colorida, e deixou a de frente em Sobre mim (R-07, R-11). Protótipo aprovado: `site-servicos/perfil/`, no computador dela, fora do Git. Os PRs #46 a #49 são do desenho antigo: não integre como estão, reaproveite nas mesmas branches. O #47 e o #48 não compilam juntos (`topo.nomes`), e o #48 tem um defeito de rolagem no R-08.

Estado (2026-12-27): T01 a T10 (#3 a #12) integradas, com os cabeçalhos de segurança (#33) e o movimento dos bots por seção (#42). Prontos: identidade, cabeçalho, menu, idioma, aviso de "Pedir orçamento", bots e página não encontrada. As seções começam na T11. Nada publicado.

Decisões da pessoa:
- As decisões de produto estão em `processo/requisitos.md`.
- Todas as sessões usam `claude-opus-5-6`. Em 2026-12-27 ela pediu para iniciar todas as tarefas: neste plano, até quatro Builders correm juntas, e os comandos pesados entram numa fila (`lockf`), um por vez, para não pesar o computador dela.
- Sem proteção da `main` nem política automática de integração. Um "ok" na conversa vale como aprovação, sem frase exata. Os testes do CI continuam obrigatórios em todo PR.
- React, por escolha da pessoa, no lugar do Astro que a Lead propôs.
- Repositório público: foto, preços, contatos, chaves e as anotações de decisão do protótipo ficam fora. A lista do que não se cita fica só no computador dela, em `privado/nao-citar.txt`, que o Git ignora. Sem o arquivo, o `check:privado` avisa: peça a lista a ela.
- Respostas curtas, em português. Escolha de desenho: mostrar variações funcionando no navegador; ela escolhe e corrige com mensagens curtas.
- Sem paradas até o fim do plano (2026-12-27). Só a publicação, o desvio do plano e o que a seção Este projeto lista esperam o ok dela.

Pendências:
- Decisão da pessoa: o `CONSTRAINTS.md` diz que o Lighthouse mede `/` e `/en/`; desde a T10 ele mede também as duas páginas de 404. Falta o ok para corrigir a frase; os limites não mudam.
- Da pessoa, antes de publicar: ouvir os sons também num celular.
- Da Lead: seguir o `tasks/plan.md` a partir da T23, uma por vez até a T31, e então parar para a pessoa ver. A T32 (fotos) vem antes do topo.
- Da pessoa, antes de publicar: os trabalhos que ficam e onde o site de cada um mora. Os doze do protótipo são exemplos.
- Antes de publicar: número do WhatsApp, as duas fotos reais, domínio e plano da hospedagem, todos da pessoa. O número nunca entra no repositório.
- Na publicação: a documentação da Vercel não diz se `deploymentEnabled: false` barra o primeiro deploy ao importar o repositório. Não conecte o repositório à Vercel antes do ok dela, e defina `AMBIENTE=producao` só no ambiente Production.
- Na primeira prévia hospedada, conferir com `curl -I`: `/en/nao-existe/` responde 404 em inglês; a CSP, o `nosniff` e o `Referrer-Policy` chegam às duas 404; `/en/nao-existe` vai para a barra final e depois 404; o que `/api/x/` e `//example.com/a` devolvem. Aceito: um endereço que começa com `/api` recebe a 404 da Vercel.

Aprendizados:
- Trocar uma captura exige manter a linha antiga em `scripts/binarios-conhecidos.txt` até o merge. O próximo PR que tocar a lista tira as linhas repetidas mais antigas.
- Animação e som com regras de início diferentes fazem o som "às vezes sair". Os dois partem do mesmo sinal. O teste mede a saída de áudio de verdade, e não só se o som foi pedido.
- Som de cena marcado de uma vez continua depois que a cena sai da tela, e a pessoa não sabe de onde vem. Cada som confere, na hora de tocar, se a cena está à vista.
- Em Sob medida, a pessoa recusou duas rodadas em que quem visita escolhia algo. Ela quer que a seção explique sozinha: o serviço nasce do contexto.
- O Firefox do Playwright não abre no computador dela; a prova dele é o CI.
- CI verde na branch não garante a `main`: lá a base da comparação é outra. Simule com um SHA real em `BASE_DO_DIFF` e confira a execução depois do merge.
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
- #42 (movimento dos bots) · Padrão · Builder · nenhuma · ajuste depois da revisão, no contrato escrito e em testes

---

# Memória do projeto

A memória do projeto é o que a próxima sessão precisa saber para não recomeçar do zero. Guarde em `processo/memoria-do-projeto.md`. **Regra:** guarde o que não dá para descobrir lendo o código ou o histórico (decisões, preferências, pendências e aprendizados), e nunca dados sensíveis.

## O que guardar

| Tipo | Exemplos |
|---|---|
| **Quem é a pessoa e como trabalha** | Idioma das respostas, preferências de comunicação e como confirmar a interpretação do pedido |
| **Fluxo combinado** | Uma branch por mudança; enviar a branch antes de integrar; só a Lead integra; sem proteção da `main` nem política automática de integração (decisão da pessoa, 2026-12-24) |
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
