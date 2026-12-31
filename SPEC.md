# Spec: Site de serviços — V1

Situação: **aprovada pela pessoa em 2026-12-24**, com a troca de Astro por React, decisão dela. Redigida pela Lead no mesmo dia, a partir dos requisitos aprovados no mesmo dia (`processo/requisitos.md`).

**Mudou em 2026-12-28:** o desenho novo está em [`SPEC-desenho-novo.md`](SPEC-desenho-novo.md). Onde as duas divergem, vale a nova: a ação principal é o WhatsApp, o chat saiu e entraram Trabalhos e o tema escuro.

## Objective

Uma landing page em português e inglês, em nome de Ivy Gabriel, que leva donos e gestores de empresa a clicar em "Vamos começar", que abre o WhatsApp.

- **Requisitos desta versão:** R-01 a R-16.
- **Desenho:** o registrado em `processo/telas/`. Os textos são os de `processo/textos.md`.
- **Pronto quando:** a página aprovada está reconstruída nas duas línguas e passa em todos os critérios. A publicação é outra entrega, com aprovação própria.

## Decisões da pessoa (2026-12-24)

| # | Decisão | Escolha |
|---|---|---|
| 1 | Stack | **React com TypeScript** |
| 2 | Foto | pasta `privado/`, que o Git ignora; o site de produção é montado no computador da pessoa, com as fotos e o número de lá, e enviado pronto (2026-12-29; decisão 002) |
| 3 | Hospedagem | Cloudflare, só com arquivos (2026-12-29; decisão 003), **sem endereço público** no `wrangler.json`, para uma conta ligada por engano não pôr o site no ar |

**O que a escolha do React muda:** o limite de JavaScript na abertura proposto antes, 30 KB, não cabe. Só o React com o código das ilhas do portfólio dá 69 KB comprimidos (medido em 2026-12-24). O limite passa a **90 KB**: o React, os 7 KB do movimento do protótipo e uma folga que ainda acusa uma biblioteca pesada. As metas de carregamento, deslocamento e bloqueio não mudam.

### Como o React entra

O Vite gera o HTML das páginas no build, e o React assume a página no navegador. É o caminho que o portfólio já usa e provou.

| Alternativa | Por que saiu |
|---|---|
| Next.js | Também é React, mas traz servidor e mais JavaScript, de que uma página estática não precisa. |
| React só no navegador, sem HTML pronto | O texto só apareceria depois do JavaScript: pior para buscadores, para rede lenta e para o R-14. |

## Tech Stack

Versões estáveis em 2026-12-24, fixadas exatas no `package.json` e no `package-lock.json`.

| Parte | Escolha |
|---|---|
| Interface | React 19.3.1 |
| Build | Vite 8.4.6, com `@vitejs/plugin-react` 6.4.0 |
| Páginas | geradas no build com `prerenderToNodeStream`, de `react-dom/static`; `hydrateRoot` no navegador |
| Linguagem | TypeScript 6.0.3 em modo `strict`. O 7 ainda não é aceito pelo `typescript-eslint`. |
| Estilo | CSS comum, um arquivo por seção, com as cores e medidas em propriedades CSS |
| Movimento | código próprio, adaptado do protótipo. Sem biblioteca. |
| Fonte | Figtree, servida pelo próprio site |
| Testes | Vitest 5.1.2, Testing Library 16.3.3, Playwright 1.66.1 e axe 4.14.1 |
| Qualidade | ESLint 9 (o 10 ainda não é aceito pelo `eslint-plugin-jsx-a11y`), com as regras de hooks e de acessibilidade, Prettier 3, Lighthouse CI, gitleaks e osv-scanner |
| Node | 24, a versão do CI |

Dependência nova precisa da Lead.

## Commands

```
Instalar:         npm ci
Servidor local:   npm run dev
Build de prévia:  npm run build
Build de produção: AMBIENTE=producao npm run build
Servir o build:   npm run servir        (responde como a Cloudflare, com os cabeçalhos e as 404)
Tipos e lint:     npm run check         (tsc --noEmit, eslint e prettier --check)
Testes:           npm test              (vitest run)
Testes de tela:   npm run test:tela     (playwright test)
Dados privados:   npm run check:privado
Fim da tarefa:    npm run check:tarefa  (até 60 s)
Metas:            npm run lhci
```

## Project Structure

```
src/
  gerar.tsx         gera o HTML de cada página no build
  navegador.pt.tsx, navegador.en.tsx   ligam o React, cada um só com os textos do seu idioma
  paginas/          Documento, Inicio e NaoEncontrada
  layout/           Cabecalho, Rodape e Aviso
  secoes/           uma pasta por seção: componente, estilo, movimento e teste
  componentes/      Bot e BotaoConversa
  aparelhos/        notebook e celular com telas vivas; o contrato está no LEIA.md da pasta
  fotos/            as duas fotos da pessoa; o contrato está no LEIA.md da pasta
  textos/           pt.ts, en.ts e o tipo que obriga os dois a terem as mesmas chaves
  movimento/        laço de animação, olhos do bot e contas puras, com teste
  conversa.ts       o único ponto que decide o que "Vamos começar" faz
  estilos/          tokens e base
public/             fonte, ícone, robots.txt e _headers, com os cabeçalhos de toda resposta
privado/            as duas fotos, o número do WhatsApp e a lista do que não se cita; o Git ignora
scripts/            build, verificações e o servidor de teste
tests/tela/         Playwright
wrangler.json       hospedagem: barra final, 404 por pasta e nenhum endereço público
```

## Code Style

TypeScript estrito, nomes em português e a versão mais simples que resolve. Conta pura fica separada do que mexe na tela, para ter teste rápido.

```ts
// src/movimento/contas.ts
/** Suaviza um avanço de 0 a 1, sem passar dos limites. */
export function suaviza(avanco: number): number {
  const t = Math.min(1, Math.max(0, avanco));
  return t * t * (3 - 2 * t);
}
```

- **HTML primeiro.** O conteúdo sai pronto do build. O React só acrescenta movimento e troca de estado.
- **Estado no React, quadro a quadro fora dele.** O que a pessoa escolhe é estado do componente. A animação mexe direto no elemento, por `ref`, dentro de um efeito que se limpa sozinho. Assim a página não é redesenhada 60 vezes por segundo.
- **Sem nada em linha.** Nenhum `style=` (nem a propriedade `style` do React), `<style>`, `<script>` com conteúdo nem `dangerouslySetInnerHTML`. Cor de cada item vem de classe; posição de animação entra por propriedade CSS, no navegador.
- **Um bot só.** Um componente e um módulo de olhos servem a todas as seções.
- **Uma seção não conhece a outra.** Classe leva o nome da seção como prefixo.
- Abstração só no terceiro uso. O comentário explica o porquê.

## Como cada parte funciona

- **Idiomas (R-03):** português em `/`, inglês em `/en/`. O tipo dos textos faz o build falhar se faltar uma chave. O link de idioma leva a seção atual no endereço (`/en/#duvidas`).
- **Vamos começar (R-05):** todo botão usa o `src/conversa.ts`. Com o número, é um link comum para o WhatsApp; sem ele, só na prévia, mostra o aviso.
- **Trava da produção (R-02):** `AMBIENTE=producao` falha sem o número do WhatsApp, sem uma das duas fotos ou sem `SITE_URL`. Qualquer outro build sai com `noindex`.
- **Fotos (R-07, R-11):** o build converte `privado/foto-topo.webp` e `privado/foto.webp`, se existirem, para as larguras servidas; senão, saem as silhuetas. As capturas de teste usam sempre a silhueta. Detalhes na decisão 002.
- **Dados privados (R-01):** `check:privado` procura telefone, e-mail e chave nos arquivos e nos commits do PR, e recusa imagem fora da lista conhecida; aceita só os dados de exemplo aprovados pela pessoa, listados no arquivo da regra. Se `privado/nao-citar.txt` existir, confere também os termos dele, só no computador da pessoa.
- **Movimento (R-06):** um laço só, que para com a cena fora da tela, com a aba escondida ou após 5 s sem interação. As passagens automáticas do topo e de Quem faz são mudança de conteúdo e terminam sozinhas; qualquer escolha as interrompe.
- **Como funciona (R-09):** a posição da linha é uma conta pura da rolagem. Assim dá para testar cada ponto sem depender do navegador.
- **Movimento reduzido:** o CSS entrega o estado final, e o script não inicia o laço. As escolhas continuam respondendo.
- **Sem JavaScript (R-14):** o HTML já traz tudo, e `@media (scripting: none)` abre os cinco serviços e as seis respostas. Conferido nos motores do Chrome e do Safari; a documentação confirma o Firefox.
- **Página não encontrada (R-16):** `404.html` na raiz e em `en/`. A Cloudflare serve o mais próximo do endereço pedido (decisão 003).

## Segurança

O site não tem login, banco, formulário nem envio de dados. O que há para proteger:

| Risco | Controle |
|---|---|
| Dado privado num repositório público | `check:privado` no fim da tarefa e no CI, com um caso falso que prova que ele acusa |
| Script estranho na página | política de conteúdo (CSP) só com `'self'`, sem `unsafe-inline`; nenhum recurso de outro domínio |
| Página dentro de outra, para enganar quem visita | `frame-ancestors 'none'` |
| Arquivo lido como outro tipo; caminho da página revelado a outro site | `X-Content-Type-Options: nosniff` e `Referrer-Policy: strict-origin-when-cross-origin`, nas páginas, nos arquivos e na 404 |
| Dependência com falha conhecida | osv-scanner no CI; nota 7 ou mais bloqueia |
| Publicação sem querer | nenhum comando de envio, nenhum endereço público no `wrangler.json` e trava da produção |

## Testing Strategy

Teste antes do código em toda mudança de comportamento. Cada critério `[auto]` vira um teste que cita o R-xx.

| Nível | Ferramenta | O que cobre |
|---|---|---|
| Componentes | Vitest e Testing Library | estados e escolhas de cada seção |
| Contas e regras | Vitest | movimento, textos, travas de produção, dados privados |
| Tela | Playwright, em Chromium, Firefox e WebKit, em 360, 768 e 1280 px | escolhas, teclado, menu, idiomas, 404, movimento reduzido e sem JavaScript |
| Larguras | Playwright, no Chromium | 320 e 1920 px, sem sobra nem corte |
| Acessibilidade | axe | cada seção e estado, nas duas línguas |
| Desenho | captura ao lado do protótipo | 360 e 1280 px, conferidas pela Lead e aprovadas pela pessoa |

## Metas de qualidade

Depois da aprovação, viram o `CONSTRAINTS.md`. Todas bloqueiam o PR.

| Meta | Número |
|---|---|
| Tipos, lint e formato | zero erros |
| Cobertura das linhas novas em `src/**/*.{ts,tsx}` | 80% |
| Violações do axe (WCAG 2.2 AA) | zero |
| Conteúdo principal na tela (LCP), no celular | até 2,5 s |
| Deslocamento (CLS) | até 0,1 |
| Bloqueio (TBT) | até 200 ms |
| JavaScript na abertura | até 90 KB comprimidos |
| Cookies, armazenamento e requisições a outro domínio | zero |
| Vulnerabilidade conhecida com nota 7 ou mais | zero |
| Teste pulado, isolado ou verificação silenciada | zero |

## O que vem do portfólio

Copiado e adaptado, sem ligação entre os dois: a geração das páginas (`gerar.tsx` e `build.mjs`), as verificações de segredos, dados pessoais, dependências, testes pulados e cobertura, e a ordem dos jobs do CI. Ficam de lá: Zod, currículo, conteúdo por arquivo, medição, redirecionamentos e o código que roda na Cloudflare.

## Boundaries

- **Sempre:** seguir o desenho registrado e os textos aprovados; teste antes do código; começar pelo celular; rodar `check:tarefa` antes de entregar.
- **Perguntar antes:** dependência nova; mudança de desenho ou de texto; qualquer recurso de outro domínio; mudança no CI ou nas metas.
- **Nunca:** pôr foto, preço, contato ou chave no repositório; inventar cliente, número, prazo ou garantia; publicar, comprar domínio ou configurar conta sem a aprovação da pessoa; afrouxar meta ou pular teste para passar.

## Success Criteria

- Todos os critérios `[auto]` de R-01 a R-16 passam no CI, nos três navegadores.
- As metas da tabela passam nas duas línguas.
- A pessoa comparou cada seção com o protótipo, em 360 e 1280 px, e aprovou.
- O build de produção se recusa a sair sem o número do WhatsApp, as duas fotos e o endereço.

## Out of Scope (Deferred)

- Publicação, compra do domínio, conta na Cloudflare e como enviar o site pronto.
- Imagem de prévia para redes sociais: pede desenho.
- Medição de visitas e aviso de privacidade.

## Open Questions

Nenhuma trava a construção. O site está no ar em endereço provisório desde 2026-12-30; falta a compra do domínio (decisão 003).

## Fontes

Consultadas em 2026-12-24:

- React, geração estática: https://react.dev/reference/react-dom/static/prerenderToNodeStream
- React, assumir o HTML no navegador: https://react.dev/reference/react-dom/client/hydrateRoot
- Vite, geração no build: https://vite.dev/guide/ssr#pre-rendering-ssg
- Cloudflare, arquivos estáticos (2026-12-29): https://developers.cloudflare.com/workers/static-assets/
- Cloudflare, `_headers` (2026-12-29): https://developers.cloudflare.com/workers/static-assets/headers/
- `scripting` em `@media`: https://developer.mozilla.org/docs/Web/CSS/@media/scripting
