# Operação

Uma mudança passa por cinco pontos até poder ir ao ar. Integrar na `main` não publica: nada no repositório envia o site.

1. **A branch sai.** O gancho [pre-push](../../../../../.githooks/pre-push) lê os commits que vão para o GitHub e recusa dado privado, inclusive o que um commit pôs e outro tirou.
2. **O CI confere.** O [ci.yml](../../../../../.github/workflows/ci.yml) roda sete checks: testes, tipos e build; dados privados; vulnerabilidades; Lighthouse; e os testes de tela em cada um dos três motores.
3. **A main recebe.** O GitHub exige um pull request com os sete checks verdes e recusa reescrever o histórico.
4. **A produção sai.** No computador de Ivy, com `AMBIENTE=producao` e `SITE_URL`. As fotos e o número vêm de `privado/`.
5. **O envio se confere.** `npm run check:envio` lê o `dist/` e recusa a prévia, uma página sem o link do WhatsApp, a silhueta no lugar da foto e qualquer arquivo que não seja do site. Rode logo depois do build, porque `npm run dev` grava a prévia na mesma pasta.

## Publicar

O site está no ar, em endereço provisório; falta o domínio próprio. A configuração que dá o endereço fica no computador de Ivy, fora do repositório: o `wrangler.json` daqui não publica em lugar nenhum. Cada envio pede a aprovação de Ivy. O que conferir no primeiro envio com o domínio está na [decisão 003](../../../../../processo/decisoes/003-hospedagem-na-cloudflare.md).

## Trocar uma foto

1. Ponha o arquivo em `privado/`, com o nome e a medida do [contrato das fotos](../../../../../src/fotos/LEIA.md).
2. Rode `npm run dev` e confira o enquadramento. O build diz o nome e o peso de cada foto que gravou.
3. Rode `npm run build` e `npm run lhci`. O CI só mede a silhueta.

## Quando algo falha

| O que aparece                                        | Causa                             | O que fazer                                                                                                                  |
| ---------------------------------------------------- | --------------------------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| "a versão de producao não pode sair"                 | Falta foto, número ou endereço    | Siga a lista da mensagem                                                                                                     |
| "carrega N bytes de JavaScript; o máximo é 90000"    | Um arquivo voltou para a abertura | O teste `abertura.test.ts`, em `src/movimento/`, diz qual                                                                    |
| "binário fora da lista"                              | Imagem nova ou mudada             | Confira que ela não mostra nada privado e atualize [binarios-conhecidos.txt](../../../../../scripts/binarios-conhecidos.txt) |
| "falta o dist/"                                      | O servidor abriu antes do build   | Rode `npm run build`                                                                                                         |
| Os testes de tela param e citam uma foto ou o número | O `dist/` tem dado de verdade     | `FOTOS=silhueta WHATSAPP= npm run build`                                                                                     |
