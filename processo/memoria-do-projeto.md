# Memória do site de serviços

Estado (2026-12-24): requisitos, textos, telas, spec (`SPEC.md`) e plano (`tasks/plan.md`, issues #3 a #24) aprovados. Construção a partir da T01 (#3). Nada publicado.

Decisões da pessoa:
- As decisões de produto estão em `processo/requisitos.md`.
- Todas as sessões usam `claude-opus-5-6`.
- Sem proteção da `main` nem política automática de integração. Um "ok" na conversa vale como aprovação, sem frase exata. Os testes do CI continuam obrigatórios em todo PR.
- React, por escolha da pessoa, no lugar do Astro que a Lead propôs.
- Repositório público: foto, preços, contatos, chaves e as anotações de decisão do protótipo ficam fora. A lista do que não se cita no site também é privada: pergunte à pessoa.
- Respostas curtas, em português. Escolha de desenho: mostrar variações funcionando no navegador; ela escolhe e corrige com mensagens curtas.

Pendências:
- Firefox do Playwright não abre no ambiente da Lead ("Could not find profile folder"). Provar no CI, na T02 (#4).
- Antes de publicar: chat pronto, foto real, domínio e plano da hospedagem, todos da pessoa.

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
