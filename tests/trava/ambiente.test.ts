// R-02: a regra que decide se a versão pode sair e se os buscadores podem vê-la.
import { expect, it } from 'vitest';
import { decidirVersao } from '../../scripts/ambiente.mjs';

/** Tudo o que a produção exige. Cada teste tira uma coisa. */
const COMPLETA = {
  ambiente: 'producao',
  siteUrl: 'https://example.com',
  acao: 'chat',
  temFoto: true,
};
const ENDERECO_INVALIDO = /SITE_URL precisa ser só o endereço do site, com https/;

it('R-02: sem AMBIENTE, a versão é de prévia', () => {
  expect(decidirVersao({ acao: 'aviso', temFoto: false })).toEqual({
    producao: false,
    site: undefined,
  });
});

it('R-02: AMBIENTE=previa é prévia, mesmo com tudo pronto para a produção', () => {
  expect(decidirVersao({ ...COMPLETA, ambiente: 'previa' }).producao).toBe(false);
});

it('R-02: um AMBIENTE desconhecido falha e a mensagem diz o valor', () => {
  expect(() => decidirVersao({ ...COMPLETA, ambiente: 'Produção' })).toThrow(
    'AMBIENTE desconhecido: "Produção"',
  );
});

it('R-02: AMBIENTE vazio falha', () => {
  expect(() => decidirVersao({ ...COMPLETA, ambiente: '' })).toThrow('AMBIENTE desconhecido: ""');
});

it('R-02: a produção com tudo presente sai, com o endereço do site', () => {
  expect(decidirVersao(COMPLETA)).toEqual({ producao: true, site: 'https://example.com' });
});

it('R-02: a produção falha sem o chat', () => {
  expect(() => decidirVersao({ ...COMPLETA, acao: 'aviso' })).toThrow('falta o chat');
});

it('R-02: a produção falha sem a foto', () => {
  expect(() => decidirVersao({ ...COMPLETA, temFoto: false })).toThrow('falta a foto');
});

it('R-02: a produção falha sem SITE_URL', () => {
  expect(() => decidirVersao({ ...COMPLETA, siteUrl: undefined })).toThrow(
    'falta o endereço do site',
  );
});

it('R-02: a mensagem lista tudo o que falta', () => {
  expect(() => decidirVersao({ ambiente: 'producao', acao: 'aviso', temFoto: false })).toThrow(
    /falta o chat.*\n.*falta a foto.*\n.*falta o endereço do site/,
  );
});

it('R-02: a mensagem junta a SITE_URL inválida ao que falta', () => {
  expect(() => decidirVersao({ ...COMPLETA, temFoto: false, siteUrl: 'example.com' })).toThrow(
    /falta a foto.*\n.*SITE_URL precisa ser/,
  );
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
  expect(() =>
    decidirVersao({ acao: 'aviso', temFoto: false, siteUrl: 'http://example.com' }),
  ).toThrow(ENDERECO_INVALIDO);
});

it('R-02: a barra no fim de SITE_URL não muda o endereço', () => {
  expect(decidirVersao({ ...COMPLETA, siteUrl: 'https://example.com/' }).site).toBe(
    'https://example.com',
  );
});
