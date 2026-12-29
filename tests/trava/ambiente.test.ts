// R-02: a regra que decide se a versão pode sair e se os buscadores podem vê-la.
import { expect, it } from 'vitest';
import { decidirVersao } from '../../scripts/ambiente.mjs';
import { NUMERO, NUMERO_DE_PRODUCAO } from './projeto';

/** Tudo o que a produção exige. Cada teste tira uma coisa. */
const COMPLETA = {
  ambiente: 'producao',
  siteUrl: 'https://example.com',
  whatsapp: NUMERO_DE_PRODUCAO,
  fotosQueFaltam: [],
};
const FOTOS = ['privado/foto-topo.webp', 'privado/foto.webp'];
const ENDERECO_INVALIDO = /SITE_URL precisa ser só o endereço do site, com https/;

it('R-02: sem AMBIENTE, a versão é de prévia', () => {
  expect(decidirVersao({ fotosQueFaltam: FOTOS })).toEqual({
    producao: false,
    site: undefined,
    whatsapp: undefined,
  });
});

it('R-02: AMBIENTE=previa é prévia, mesmo com tudo pronto para a produção', () => {
  expect(decidirVersao({ ...COMPLETA, ambiente: 'previa' }).producao).toBe(false);
});

/** A mensagem do erro, ou nada se a versão pode sair. */
function erroDe(dados: Parameters<typeof decidirVersao>[0]) {
  try {
    decidirVersao(dados);
  } catch (erro) {
    return String(erro);
  }
  return '';
}

// Quem troca os campos no painel da hospedagem põe o número no lugar do ambiente.
it.each([
  ['com outro nome', 'Produção'],
  ['vazio', ''],
  ['com o número do WhatsApp', NUMERO_DE_PRODUCAO],
])('R-01, R-02: AMBIENTE %s falha, e a mensagem não repete o valor', (_, ambiente) => {
  expect(erroDe({ ...COMPLETA, ambiente })).toBe(
    'Error: AMBIENTE desconhecido. Use "producao" ou "previa".',
  );
});

it.each(['00', '10', '26', '90'])('R-02: a produção recusa o DDD %s, que não existe', (ddd) => {
  const mensagem = erroDe({ ...COMPLETA, whatsapp: ['55', ddd, '90000', '0000'].join('') });
  expect(mensagem).toContain('o número do WhatsApp não é válido');
  expect(mensagem.replace('55', '')).not.toMatch(/\d/);
});

it('R-02: a produção com tudo presente sai, com o endereço do site e o número', () => {
  expect(decidirVersao(COMPLETA)).toEqual({
    producao: true,
    site: 'https://example.com',
    whatsapp: NUMERO_DE_PRODUCAO,
  });
});

it.each([
  ['ausente', undefined],
  ['vazio', ''],
  ['só com espaços', ' \n'],
])('R-02: a produção falha com o número do WhatsApp %s', (_, whatsapp) => {
  expect(() => decidirVersao({ ...COMPLETA, whatsapp })).toThrow('falta o número do WhatsApp');
});

it('R-05: a prévia com o número vazio sai sem ele', () => {
  expect(decidirVersao({ whatsapp: '\n', fotosQueFaltam: FOTOS }).whatsapp).toBeUndefined();
});

it.each(['privado/foto-topo.webp', 'privado/foto.webp'])(
  'R-02: a produção falha sem %s, e a mensagem só fala dela',
  (foto) => {
    expect(erroDe({ ...COMPLETA, fotosQueFaltam: [foto] })).toBe(
      `Error: a versão de producao não pode sair:\n- falta a foto: ${foto} não existe, está vazio ou foi ignorado por FOTOS=silhueta.`,
    );
  },
);

it('R-02: a prévia sai sem as fotos', () => {
  expect(decidirVersao({ fotosQueFaltam: FOTOS }).producao).toBe(false);
});

it('R-02: a produção falha sem SITE_URL', () => {
  expect(() => decidirVersao({ ...COMPLETA, siteUrl: undefined })).toThrow(
    'falta o endereço do site',
  );
});

it('R-02: a mensagem lista tudo o que falta', () => {
  expect(() => decidirVersao({ ambiente: 'producao', fotosQueFaltam: FOTOS })).toThrow(
    /falta o número do WhatsApp.*\n.*falta a foto: privado\/foto-topo.*\n.*falta a foto: privado\/foto\.webp.*\n.*falta o endereço do site/,
  );
});

it('R-02: a mensagem junta a SITE_URL inválida ao que falta', () => {
  expect(() =>
    decidirVersao({ ...COMPLETA, fotosQueFaltam: FOTOS, siteUrl: 'example.com' }),
  ).toThrow(/falta a foto.*\n.*SITE_URL precisa ser/);
});

it('R-02: SITE_URL sem https falha', () => {
  expect(() => decidirVersao({ ...COMPLETA, siteUrl: 'http://example.com' })).toThrow(
    ENDERECO_INVALIDO,
  );
});

it('R-02: SITE_URL que não é um endereço falha', () => {
  expect(() => decidirVersao({ ...COMPLETA, siteUrl: 'example.com' })).toThrow(ENDERECO_INVALIDO);
});

it('R-02: SITE_URL com caminho falha, porque o site fica na raiz', () => {
  expect(() => decidirVersao({ ...COMPLETA, siteUrl: 'https://example.com/en/' })).toThrow(
    ENDERECO_INVALIDO,
  );
});

it('R-02: SITE_URL com busca falha', () => {
  expect(() => decidirVersao({ ...COMPLETA, siteUrl: 'https://example.com/?a=1' })).toThrow(
    ENDERECO_INVALIDO,
  );
});

it('R-02: SITE_URL com senha falha', () => {
  expect(() => decidirVersao({ ...COMPLETA, siteUrl: 'https://a:b@example.com' })).toThrow(
    ENDERECO_INVALIDO,
  );
});

it('R-02: SITE_URL inválida falha também na prévia', () => {
  expect(() => decidirVersao({ fotosQueFaltam: FOTOS, siteUrl: 'http://example.com' })).toThrow(
    ENDERECO_INVALIDO,
  );
});

it('R-02: a barra no fim de SITE_URL não muda o endereço', () => {
  expect(decidirVersao({ ...COMPLETA, siteUrl: 'https://example.com/' }).site).toBe(
    'https://example.com',
  );
});

// Os números falsos são montados aqui: com a pontuação, o check:privado os acusaria.
const PARTES = ['55', '00', '90000', '0000'] as const;
const [PAIS, DDD, COMECO, FIM] = PARTES;

it.each([
  ['só com dígitos', PARTES.join('')],
  ['com o "+"', `+${PARTES.join('')}`],
  ['com pontuação', `+${PAIS} (${DDD}) ${COMECO}-${FIM}`],
  ['com pontos', PARTES.join('.')],
  ['com a quebra de linha do fim do arquivo', `${PARTES.join('')}\r\n`],
  [
    'com as marcas invisíveis e o hífen de quem copia do celular',
    `\u202a+${PAIS} ${DDD} ${COMECO}\u2011${FIM}\u202c`,
  ],
])('R-05: aceita o número %s e guarda só os dígitos', (_, whatsapp) => {
  expect(decidirVersao({ whatsapp, fotosQueFaltam: FOTOS }).whatsapp).toBe(NUMERO);
});

it('R-05: aceita um número sem o nono dígito, como o de um telefone fixo', () => {
  const whatsapp = [PAIS, DDD, '3000', FIM].join('');
  expect(decidirVersao({ whatsapp, fotosQueFaltam: FOTOS }).whatsapp).toBe(whatsapp);
});

it.each([
  ['com letras', `${PARTES.join('')}a`],
  ['sem o código do país', [DDD, COMECO, FIM].join('')],
  ['com o zero da operadora antes do DDD', `${PAIS} 099 3000-${FIM}`],
  ['sem o código do país, com o DDD 55', [PAIS, COMECO, FIM].join('')],
  ['com o código de outro país', ['1', '202', '555', '0100'].join('')],
  ['com zeros no lugar do "+"', `00${PARTES.join('')}`],
  ['com um dígito a menos', PARTES.join('').slice(0, -2)],
  ['com um dígito a mais', `${PARTES.join('')}0`],
  ['de celular sem começar por 9', [PAIS, DDD, '80000', FIM].join('')],
  ['de oito dígitos começando por 0', [PAIS, DDD, '0000', FIM].join('')],
  ['de oito dígitos começando por 1', [PAIS, DDD, '1000', FIM].join('')],
  ['duas vezes, um por linha', `${PARTES.join('')}\n${PARTES.join('')}`],
  ['com um endereço no lugar', `https://example.com/${PARTES.join('')}`],
])('R-01, R-05: recusa o número %s, também na prévia, sem o repetir', (_, whatsapp) => {
  const mensagem = erroDe({ whatsapp, fotosQueFaltam: FOTOS });
  expect(mensagem).toContain('o número do WhatsApp não é válido');
  // Nem inteiro nem em pedaços: fora o 55 do exemplo, a mensagem não tem dígito nenhum.
  expect(mensagem.replace('55', '')).not.toMatch(/\d/);
});
