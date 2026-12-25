// R-02: decide se a versão pode sair e se é a de produção (SPEC.md, "Trava da produção").

/** @param {string} siteUrl */
function lerSite(siteUrl) {
  const url = URL.canParse(siteUrl) ? new URL(siteUrl) : undefined;
  // O site fica na raiz: caminho, busca ou senha no endereço estragariam os links.
  return url?.protocol === 'https:' && url.href === `${url.origin}/` ? url.origin : undefined;
}

/**
 * Falha com a lista de tudo o que impede a versão de sair.
 * @param {object} dados
 * @param {string} [dados.ambiente] AMBIENTE: "producao", "previa" ou nada, que é prévia.
 * @param {string} [dados.siteUrl] SITE_URL.
 * @param {string} dados.acao O que "Pedir orçamento" faz (src/orcamento.ts).
 * @param {boolean} dados.temFoto
 * @returns {{ producao: boolean, site: string | undefined }}
 */
export function decidirVersao({ ambiente = 'previa', siteUrl, acao, temFoto }) {
  if (ambiente !== 'producao' && ambiente !== 'previa')
    throw new Error(`AMBIENTE desconhecido: "${ambiente}". Use "producao" ou "previa".`);

  const producao = ambiente === 'producao';
  const site = siteUrl ? lerSite(siteUrl) : undefined;
  const problemas = [];
  if (producao && acao !== 'chat')
    problemas.push(`falta o chat: a ação em src/orcamento.ts ainda é "${acao}".`);
  if (producao && !temFoto)
    problemas.push('falta a foto: privado/foto.webp não existe ou está vazio.');
  if (producao && !siteUrl) problemas.push('falta o endereço do site: defina SITE_URL.');
  if (siteUrl && !site)
    problemas.push('SITE_URL precisa ser só o endereço do site, com https: https://example.com');
  if (problemas.length > 0)
    throw new Error([`a versão de ${ambiente} não pode sair:`, ...problemas].join('\n- '));
  return { producao, site };
}
