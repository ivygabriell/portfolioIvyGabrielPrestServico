// R-01: as regras puras. Todo caso falso é montado aqui, em tempo de execução, para o
// arquivo não disparar a própria verificação. Os números são zeros ou a faixa 555-01xx,
// reservada para exemplo; o domínio .internal é reservado e nunca recebe e-mail.
import { expect, it } from 'vitest';
import {
  acharNoTexto,
  conferirBinario,
  ehBinario,
  emailDeAutorAceito,
  lerTermos,
} from '../../scripts/regras-de-dados-privados.mjs';

const tipos = (texto: string, termos: RegExp[] = []) =>
  acharNoTexto(texto, termos).map((achado) => achado.tipo);

const NUMERO = ['9', '0000', '0000'];

it.each([
  ['formatado', `(11) ${NUMERO[0]}${NUMERO[1]}-${NUMERO[2]}`],
  ['com o código do país', `+55 11 ${NUMERO[0]}${NUMERO[1]}-${NUMERO[2]}`],
  ['só com dígitos', `11${NUMERO.join('')}`],
  ['só com dígitos e o código do país', `5511${NUMERO.join('')}`],
  ['com pontos', `11.${NUMERO[0]}${NUMERO[1]}.${NUMERO[2]}`],
  ['com o 9 separado', `11 ${NUMERO.join(' ')}`],
  ['em grupos de três', ['11', '900', '000', '000'].join(' ')],
  ['com hífen tipográfico', `(11) ${NUMERO[0]}${NUMERO[1]}\u2013${NUMERO[2]}`],
  ['com espaço que não quebra', `(11)\u00a0${NUMERO[0]}${NUMERO[1]}\u00a0${NUMERO[2]}`],
  ['em dígitos de largura inteira', `(11) ${NUMERO.join('')}`.replaceAll('0', '\uff10')],
  ['sem DDD', `${NUMERO[0]}${NUMERO[1]}-${NUMERO[2]}`],
  ['fixo formatado', ['(11) 3000', '0000'].join('-')],
  ['fixo só com dígitos', ['11', '3000', '0000'].join('')],
  ['quebrado em duas linhas', `(11)\n${NUMERO[0]}${NUMERO[1]}-${NUMERO[2]}`],
  ['de outro país', ['+1 202', '555', '0100'].join('-')],
  ['em link do WhatsApp', ['https://wa.me', '12025550100'].join('/')],
  ['em link de ligação', ['tel', '202-555-0100'].join(':')],
  ['logo depois de um \\n escrito em código', `Contato\\n11${NUMERO.join('')}`],
  ['codificado num endereço', ['?phone=', '2B12025550100'].join('%')],
])('R-01: acusa telefone %s', (_, texto) => {
  expect(tipos(`contato: ${texto}.`)).toContain('telefone');
});

it.each([
  ['data', 'aprovada em 2026-12-24, às 17:50:00'],
  ['período', 'de 2024-2025 a 2026'],
  ['mês e anos', 'desde 12.2024 2025'],
  ['larguras', '360, 768 e 1280 px; 1920 1080'],
  ['versão', 'react 19.3.1 e node 24.22.3'],
  ['hash', 'ba52fb1bfabbcde42f032afad3d6e0b19dff8ed105229a16e7caa338bbc0e84f'],
  ['decimal longo', '13.956834532374101'],
  ['desenho de SVG', 'M12 9 10 11.5 12 13.2 14 9.75 3 5 8 21'],
  ['milissegundos', '1766580000000'],
])('não confunde %s com telefone', (_, texto) => {
  expect(tipos(texto)).toEqual([]);
});

it('R-01: acusa e-mail pessoal', () => {
  expect(tipos(['pessoa', 'provedor.internal'].join('@'))).toEqual(['e-mail']);
});

it('R-01: acusa e-mail codificado num endereço', () => {
  expect(tipos(['mailto:pessoa', 'provedor.internal'].join('%40'))).toEqual(['e-mail']);
});

it.each([
  ['domínio de exemplo', 'pessoa@example.com'],
  ['domínio de teste', 'pessoa@loja.test'],
  ['noreply do GitHub', '1+pessoa@users.noreply.github.com'],
  ['endereço de clone', 'git@github.com:pessoa/projeto.git'],
  ['imagem em alta densidade', 'logo@2x.png'],
  ['pacote com versão', 'react@19.3.1 @types/node@24.19.5'],
])('aceita %s', (_, texto) => {
  expect(tipos(texto)).toEqual([]);
});

it.each([
  ['em reais', ['R', ' 1.500'].join('$')],
  ['em dólar', ['US', ' 20'].join('$')],
  ['por extenso', ['300', 'reais'].join(' ')],
  ['só com o cifrão', ['', '1,500.00'].join('$')],
])('R-01: acusa preço %s', (_, texto) => {
  expect(tipos(`custa ${texto} por mês`)).toEqual(['preço']);
});

it('não confunde variável de shell nem template com preço', () => {
  expect(tipos('echo "$1" $2 ${total} s/(a)/$1/')).toEqual([]);
});

it('R-01: acusa imagem embutida em texto', () => {
  expect(tipos(['data:image/png', 'base64,AAAA'].join(';'))).toEqual(['mídia embutida em texto']);
});

it('R-01: acusa foto em base64 sem o prefixo data:', () => {
  expect(tipos(['/9j', 'A'.repeat(120)].join('/'))).toEqual(['mídia embutida em texto']);
});

it('R-01: diz a linha do achado e não devolve o dado', () => {
  const email = ['pessoa', 'provedor.internal'].join('@');
  expect(acharNoTexto(`um\ndois\n${email}\n`, [])).toEqual([{ tipo: 'e-mail', linha: 3 }]);
});

const TERMO = 'termo da lista privada';

it.each([
  ['com outra caixa e sem acento', 'sobre a PALAVRA FICTICIA aqui'],
  ['com o acento decomposto', 'palavra ficti\u0301cia'],
  ['com hífen', 'palavra-ficticia.html'],
  ['junto', 'palavraFicticia'],
  ['quebrado em duas linhas', 'palavra\n  fictícia'],
])('R-01: acusa o termo %s', (_, texto) => {
  expect(tipos(texto, lerTermos('\n  Palavra Fictícia \r\n\n'))).toEqual([TERMO]);
});

it('não acusa o termo dentro de outra palavra', () => {
  expect(tipos('banana', lerTermos('nan'))).toEqual([]);
});

it('trata o termo como texto, não como expressão', () => {
  expect(tipos('axb', lerTermos('a.b'))).toEqual([]);
});

it.each([
  ['1+pessoa@users.noreply.github.com', true],
  ['noreply@github.com', true],
  ['pessoa@example.com', false],
  ['a@users.noreply.github.com.example.com', false],
  ['', false],
])('R-01: e-mail de autor "%s" aceito: %s', (email, aceito) => {
  expect(emailDeAutorAceito(email)).toBe(aceito);
});

it.each([
  ['com byte nulo e extensão de texto', 'nota.txt', Buffer.from([65, 0, 66]), true],
  ['fora do UTF-8', 'nota.txt', Buffer.from([0xff, 0xd8, 0xff]), true],
  ['PDF em ASCII', 'nota.md', Buffer.from('%PDF-1.4'), true],
  ['SVG pelo nome', 'icone.SVG', Buffer.from('<svg/>'), true],
  ['ponteiro do Git LFS', 'x.txt', Buffer.from('version https://git-lfs.github.com/spec/v1'), true],
  ['texto com acento', 'nota.md', Buffer.from('olá'), false],
])('R-01: decide pelo conteúdo: %s', (_, caminho, bytes, binario) => {
  expect(ehBinario(caminho, bytes)).toBe(binario);
});

const PNG = Buffer.from('\x89PNG\r\n\x1a\n\0', 'latin1');
const SOMA_DO_PNG = '7e47b0ea2ecbb4b2eb3a0a0a3f6d0f1c';

it('R-01: recusa binário fora da lista', () => {
  expect(conferirBinario('foto.png', PNG, '')).toEqual(['binário fora da lista']);
});

it('R-01: recusa binário com o conteúdo trocado', () => {
  const lista = `${SOMA_DO_PNG.repeat(2)}  foto.png\n`;
  expect(conferirBinario('foto.png', PNG, lista)).toEqual(['binário diferente do da lista']);
});

it.each([
  ['EXIF de JPEG', Buffer.from('\xff\xd8\xff\xe1\0\0Exif\0\0', 'latin1')],
  ['XMP', Buffer.from('\0http://ns.adobe.com/xap/1.0/', 'latin1')],
  ['texto de PNG', Buffer.concat([PNG, Buffer.from('tEXtComment')])],
  ['EXIF de WebP', Buffer.from('RIFF\0\0\0\0WEBPEXIF', 'latin1')],
  ['TIFF', Buffer.from('II*\0', 'latin1')],
  ['localização de vídeo', Buffer.from('\0\0\0\x18ftypmp42\xa9xyz', 'latin1')],
])('R-01: recusa metadados: %s', (_, bytes) => {
  expect(conferirBinario('x', bytes, '')).toContain('metadados no binário');
});
