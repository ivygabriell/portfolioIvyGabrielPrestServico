# Memória do site de serviços

Estado (2026-12-25): fundação pronta, T01 a T05 (#3 a #7) integradas. O CI cobra testes, tipos, dados privados, vulnerabilidades, carregamento e telas em Chrome, Firefox e Safari. A página ainda não tem o desenho: ele começa na T06 (#8). Nada publicado.

Decisões da pessoa:
- As decisões de produto estão em `processo/requisitos.md`.
- Todas as sessões usam `claude-opus-5-6`. Uma sessão de construção por vez, para não pesar o computador dela.
- Sem proteção da `main` nem política automática de integração. Um "ok" na conversa vale como aprovação, sem frase exata. Os testes do CI continuam obrigatórios em todo PR.
- React, por escolha da pessoa, no lugar do Astro que a Lead propôs.
- Repositório público: foto, preços, contatos, chaves e as anotações de decisão do protótipo ficam fora. A lista do que não se cita fica só no computador dela, em `privado/nao-citar.txt`, que o Git ignora. Sem o arquivo, o `check:privado` avisa: peça a lista a ela.
- Respostas curtas, em português. Escolha de desenho: mostrar variações funcionando no navegador; ela escolhe e corrige com mensagens curtas.
- Paradas para mostrar o resultado a ela: depois da T05, da T10, da T16 e da T22.

Pendências:
- Decisão da pessoa: acrescentar os cabeçalhos `X-Content-Type-Options` e `Referrer-Policy`, que não estão na spec.
- Antes de publicar: chat pronto, foto real, domínio e plano da hospedagem, todos da pessoa.
- Na publicação: a documentação da Vercel não diz se `deploymentEnabled: false` barra o primeiro deploy ao importar o repositório. Não conecte o repositório à Vercel antes do ok dela, e defina `AMBIENTE=producao` só no ambiente Production.

Aprendizados:
- O Firefox do Playwright não abre no computador dela; a prova dele é o CI.
- CI verde na branch não garante a `main`: lá a base da comparação é outra. Simule com um SHA real em `BASE_DO_DIFF` e confira a execução depois do merge.
- Teste que gera o site roda numa cópia (`copiarProjeto()`). Na raiz, dois builds disputam a `dist-ssr/` e falham ao acaso.
- Um check só está pronto quando um teste prova que ele bloqueia. Na T05, a revisão achou isso trocando o código de saída.

Tarefas (issue · trilha · sessão · passagens · retrabalho):
- #5 (T03) · Profundo · Builder · sessão fechada no meio e retomada em outra, na mesma branch · ajuste depois da revisão
- #6 (T04) · Profundo · Builder · idem · um teste acrescentado depois da revisão
- #7 (T05) · Profundo · Builder · nenhuma · dividida em dois PRs (#30 e #31), cada um com um ajuste depois da revisão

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
