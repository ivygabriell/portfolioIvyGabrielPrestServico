// R-02: decide se a versão pode sair e se é a de produção (SPEC.md, "Trava da produção").
import { DDD } from './regras-de-dados-privados.mjs';

/** @param {string} siteUrl */
function lerSite(siteUrl) {
  const url = URL.canParse(siteUrl) ? new URL(siteUrl) : undefined;
  // O site fica na raiz: caminho, busca ou senha no endereço estragariam os links.
  return url?.protocol === 'https:' && url.href === `${url.origin}/` ? url.origin : undefined;
}

/**
 * O número do WhatsApp só com os dígitos, com o código do país, como o link pede, ou undefined se
 * não for um número brasileiro: 55, DDD e oito dígitos, ou nove, começando por 9. O DDD 00, que não
 * existe, é o dos testes, e só a prévia o aceita.
 * @param {string} texto @param {boolean} producao
 */
function lerNumero(texto, producao) {
  // \p{Cf}: as marcas invisíveis que vêm junto de um número copiado do celular.
  const digitos = texto.replace(/[\s().\p{Pd}\p{Cf}]/gu, '').replace(/^\+/, '');
  const ddd = producao ? DDD : `(?:00|${DDD})`;
  return new RegExp(`^55${ddd}(?:9\\d{8}|[2-9]\\d{7})$`).test(digitos) ? digitos : undefined;
}

/**
 * Falha com a lista de tudo o que impede a versão de sair.
 * R-01: o log do build pode ser público. Nenhuma mensagem repete um valor recebido: no painel da
 * hospedagem, o número pode ter ido parar no campo errado.
 * @param {object} dados
 * @param {string} [dados.ambiente] AMBIENTE: "producao", "previa" ou nada, que é prévia.
 * @param {string} [dados.siteUrl] SITE_URL.
 * @param {string} [dados.whatsapp] O número, como a pessoa o escreveu.
 * @param {string[]} dados.fotosQueFaltam O caminho, dentro do projeto, de cada foto que não existe.
 * @returns {{ producao: boolean, site: string | undefined, whatsapp: string | undefined }}
 */
export function decidirVersao({ ambiente = 'previa', siteUrl, whatsapp = '', fotosQueFaltam }) {
  if (ambiente !== 'producao' && ambiente !== 'previa')
    throw new Error('AMBIENTE desconhecido. Use "producao" ou "previa".');

  const producao = ambiente === 'producao';
  const site = siteUrl ? lerSite(siteUrl) : undefined;
  const temNumero = whatsapp.trim() !== '';
  const numero = lerNumero(whatsapp, producao);
  const problemas = [];
  if (producao && !temNumero)
    problemas.push('falta o número do WhatsApp: defina WHATSAPP ou crie privado/whatsapp.txt.');
  if (temNumero && !numero)
    problemas.push(
      'o número do WhatsApp não é válido: escreva o código do país (55), um DDD que existe e o resto.',
    );
  if (producao)
    for (const foto of fotosQueFaltam)
      problemas.push(
        `falta a foto: ${foto} não existe, está vazio ou foi ignorado por FOTOS=silhueta.`,
      );
  if (producao && !siteUrl) problemas.push('falta o endereço do site: defina SITE_URL.');
  if (siteUrl && !site)
    problemas.push('SITE_URL precisa ser só o endereço do site, com https: https://example.com');
  if (problemas.length > 0)
    throw new Error([`a versão de ${ambiente} não pode sair:`, ...problemas].join('\n- '));
  return { producao, site, whatsapp: numero };
}
