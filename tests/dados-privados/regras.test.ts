// R-01: as regras puras. Todo caso falso é montado aqui, em tempo de execução, para o
// arquivo não disparar a própria verificação. Os números são zeros ou a faixa 555-01xx,
// reservada para exemplo; o domínio .internal é reservado e nunca recebe e-mail.
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { decidirVersao } from '../../scripts/ambiente.mjs';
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
  ['fixo parecido com o maior inteiro de 32 bits', ['21', '4748', '0000'].join('')],
  ['quebrado em duas linhas', `(11)\n${NUMERO[0]}${NUMERO[1]}-${NUMERO[2]}`],
  // Uma conta antiga do WhatsApp mostra o celular sem o nono dígito.
  ['de celular sem o nono dígito, com o código do país', ['55', '11', '8000', '0000'].join('')],
  ['de celular sem o nono dígito, com espaços', ['55', '11', '8000', '0000'].join(' ')],
  ['de outro país', ['+1 202', '555', '0100'].join('-')],
  ['em link do WhatsApp', ['https://wa.me', '12025550100'].join('/')],
  ['em link de ligação', ['tel', '202-555-0100'].join(':')],
  ['logo depois de um \\n escrito em código', `Contato\\n11${NUMERO.join('')}`],
  ['depois de vírgula, num CSV', `1,Pessoa,1,11${NUMERO.join('')},x`],
  ['formatado depois de vírgula colada', `1,11 ${NUMERO[0]}${NUMERO[1]}-${NUMERO[2]}`],
  ['junto e sem DDD', `{ ddd: 11, numero: ${NUMERO.join('')} }`],
  ['sem DDD e com ponto', `${NUMERO[0]}${NUMERO[1]}.${NUMERO[2]}`],
  ['fixo com 0xx', ['0xx11 3000', '0000'].join('-')],
  ['com \\u00a0', ['11', `${NUMERO[0]}${NUMERO[1]}`, NUMERO[2]].join('\\u00a0')],
  ['com \\u202f', ['(11)', ['3000', '0000'].join('-')].join('\\u202f')],
  ['com \\u2010', ['(11) 3000', '0000'].join('\\u2010')],
  ['com \\u{2011}', ['(11) 3000', '0000'].join('\\u{2011}')],
  ['com &nbsp;', ['(11)', '3000', '0000'].join('&nbsp;')],
  ['com &#160;', ['(11)', '3000', '0000'].join('&#160;')],
  ['com &#8209;', ['(11) 3000', '0000'].join('&#8209;')],
  ['com &#x2011;', ['(11) 3000', '0000'].join('&#x2011;')],
  ['com %20', ['(11)', '3000', '0000'].join('%20')],
  ['com %E2%80%91', ['(11) 3000', '0000'].join('%E2%80%91')],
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
  ['z-index alto', 'z-index: 999999999; z-index: 99999999999'],
  ['maior inteiro de 32 bits', 'z-index: 2147483647; const MAX = 2147483647;'],
  ['medidas de CSS', 'inset: 11px 3000px 2000px; margin: 24px 2400px; 90000px 1234px'],
  ['viewBox deslocado', '<svg viewBox="-12 -12 2400 3600">'],
  ['traço de SVG', '<path d="M 12 24 2400 3600 L 11 3000 4000 z"/>'],
  ['decimais curtos', 'translate(11.3000, 0.900000001) scale(0.912345678)'],
  ['data e hora', '24/12/2026 21:30, 2026-12-24T21:30:00.000Z, 20261224'],
  ['mês e anos com barra', '12/2024-2025'],
  ['porcentagem', '100%25 e 50% 20%'],
])('não confunde %s com telefone', (_, texto) => {
  expect(tipos(texto)).toEqual([]);
});

const DDDS = Array.from({ length: 89 }, (_, i) => String(i + 11)).filter(
  (ddd) => !/0$|^(?:2[3569]|36|39|5[26789]|7[268])$/.test(ddd),
);

// O número de verdade é um dos que a geração do site aceita, e a regra acusa quase todos. O limite:
// escapam oito dígitos que parecem dois anos, como 2020 2024, e os separados em grupos raros. Por
// isso o check:privado também procura o próprio número, quando privado/whatsapp.txt existe.
it.each(['90000', '99123', '2000', '5000', '6000', '7000', '8000', '9000'])(
  'R-01: acusa, em qualquer DDD, o número que o site aceita e que começa por %s',
  (comeco) => {
    const numeros = DDDS.map((ddd) => ['55', ddd, comeco, '0000'].join(''));
    const aceitos = numeros.map(
      (whatsapp) => decidirVersao({ whatsapp, fotosQueFaltam: [] }).whatsapp,
    );
    expect(aceitos).toEqual(numeros);
    expect(numeros.filter((numero) => !tipos(numero).includes('telefone'))).toEqual([]);
  },
);

// Montados em pedaços, para este arquivo não disparar a verificação.
it.each([
  ['com os dois códigos entre parênteses', ['(55) (62) 8', '123-', '0000']],
  ['com o código do país entre parênteses', ['(55) 62 8', '123-', '0000']],
  ['com espaço dentro dos parênteses', ['55 ( 62 ) 8', '123-', '0000']],
  ['com o primeiro dígito separado por ponto', ['55 62 8.', '123.', '0000']],
  ['com o primeiro dígito separado por espaço', ['55 (62) 8 ', '123 ', '0000']],
  ['com uma marca invisível no meio', ['55 62 98123', '\u200e', '0000']],
  ['com cada parte isolada por marcas', ['55 \u206662\u2069 \u206698123\u2069-', '0000']],
])('R-01: acusa o número com o código do país %s', (_, partes) => {
  const whatsapp = partes.join('');
  expect(decidirVersao({ whatsapp, fotosQueFaltam: [] }).whatsapp).toMatch(/^5562/);
  expect(tipos(whatsapp)).toContain('telefone');
});

it.each(['55 12 2020 2024', '55 62 2023-2024'])(
  'aceita anos depois de dois números: %s',
  (texto) => {
    expect(tipos(texto)).toEqual([]);
  },
);

it('R-01: acusa, em qualquer DDD entre parênteses, o celular sem o nono dígito e sem o 55', () => {
  const numeros = DDDS.flatMap((ddd) =>
    ['6', '7', '8', '9'].map((d) => [`(${ddd}) ${d}123`, '4567'].join('-')),
  );
  expect(numeros.filter((numero) => !tipos(numero).includes('telefone'))).toEqual([]);
});

it.each([
  ['junto', '(11)8', '1234567'],
  ['com espaço dentro dos parênteses', '( 11 ) 8', '123-4567'],
  ['com o primeiro dígito separado', '(11) 8 ', '123 4567'],
  ['com o zero da operadora', '(011) 8', '123.4567'],
  ['com uma palavra colada', 'WhatsApp(11) 8', '123-4567'],
])('R-01: acusa o celular sem o nono dígito e sem o 55 %s', (_, ...partes) => {
  expect(tipos(partes.join(''))).toEqual(['telefone']);
});

it.each([
  ['com um DDD que não existe', '(20) 8123-4567'],
  ['com dígitos a mais', '(11) 8123-45678'],
  ['com dígitos a menos', '(11) 8123-456'],
  ['de uma chamada em código', 'Array(11), 8123, 4567'],
  ['de porcentagem', 'min(95%) 8123 4567'],
])('aceita o que só parece um celular entre parênteses, %s', (_, texto) => {
  expect(tipos(texto)).toEqual([]);
});

it('aceita o número falso dos testes, que tem um DDD que não existe', () => {
  expect(tipos("const NUMERO = '5500900000000';")).toEqual([]);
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
  ['com &nbsp;', ['R', '&nbsp;1.500'].join('$')],
  ['com o símbolo numa marca', ['<span>R', '</span> 1.500'].join('$')],
  ['com o número numa marca', ['R', ' <b class="x">1.500</b>'].join('$')],
  ['em negrito de Markdown', ['R', ' **1.500**'].join('$')],
  ['com a sigla depois', ['1500', 'BRL'].join(' ')],
  ['em euro', ['', ' 1.500'].join('€')],
  ['com o euro depois', ['1.500 ', ''].join('€')],
  ['em euro, por extenso', ['500', 'euros'].join(' ')],
  // JSX como o Prettier o quebra.
  ['com {" "} entre marcas', ['<span>R', '</span>{" "}\n      <b>1.500</b>'].join('$')],
  ['com recuo entre marcas', ['R', '</span>\n        <span>1.500'].join('$')],
  ["com {' '} depois do símbolo", ['R', "{' '}\n      <b>1.500</b>"].join('$')],
  ['com {` `} antes do nome da moeda', ['<b>1.500</b>{` `}\n      ', 'reais'].join('')],
])('R-01: acusa preço %s', (_, texto) => {
  expect(tipos(`custa ${texto} por mês`)).toEqual(['preço']);
});

it.each([
  ['variável de shell e template', 'echo "$1" $2 ${total} s/(a)/$1/'],
  ['variável colada a outra', 'mv $dir$1 $BUS$2'],
  ['texto colado a um grupo', "'header$1' 'Year$2' 'status$3'"],
  ['palavra comum', 'os dados reais de 2026 e os 3 casos reais'],
])('não confunde %s com preço', (_, texto) => {
  expect(tipos(texto)).toEqual([]);
});

it('R-01: acusa imagem embutida em texto', () => {
  expect(tipos(['data:image/png', 'base64,AAAA'].join(';'))).toEqual(['mídia embutida em texto']);
});

it.each([
  ['numa linha só', 'A'.repeat(120)],
  ['em linhas de 64', `${'A'.repeat(60)}\n${'A'.repeat(64)}\n${'A'.repeat(64)}`],
  ['em linhas de 76 com recuo', `${'A'.repeat(72)}\r\n    ${'A'.repeat(76)}`],
  ['com \\n escrito em código', `${'A'.repeat(72)}\\n${'A'.repeat(76)}`],
])('R-01: acusa foto em base64 sem o prefixo data:, %s', (_, resto) => {
  expect(tipos(['/9j', resto].join('/'))).toEqual(['mídia embutida em texto']);
});

it('R-01: não aceita um domínio só porque termina em .com', () => {
  expect(tipos(['pessoa@nao', 'example.com'].join('-'))).toEqual(['e-mail']);
});

it.each(['package-lock.json', 'processo/textos.md'])('não acusa nada em %s', (arquivo) => {
  expect(acharNoTexto(readFileSync(arquivo, 'utf8'), [], [], arquivo)).toEqual([]);
});

it('conta as linhas de milhares de achados sem travar', () => {
  const email = ['pessoa', 'provedor.internal'].join('@');
  const inicio = performance.now();
  const achados = acharNoTexto(`${email}\n`.repeat(40_000), []);
  expect(achados.at(-1)).toEqual({ tipo: 'e-mail', linha: 40_000 });
  expect(performance.now() - inicio).toBeLessThan(2000);
});

it('não trava num viewBox longo e sem fim', () => {
  const inicio = performance.now();
  expect(tipos(`<svg viewBox="${'1'.repeat(400)}`)).toEqual([]);
  expect(performance.now() - inicio).toBeLessThan(2000);
});

it('R-01: acusa telefone num atributo d que não é um traço', () => {
  expect(tipos(`<p d="ligar (11) ${NUMERO.join('')}">`)).toEqual(['telefone']);
});

it.each([
  ['linhas comuns', 'um\ndois\n', 3],
  ['uma quebra escrita como \\u000a', 'um\\u000adois\n', 2],
  ['uma quebra escrita como &#10;', 'um&#10;dois\n', 2],
  ['uma quebra escrita como %0A', 'um%0Adois\n', 2],
  ['um traço de SVG em várias linhas', '<path d="M1 2\n  3 4\n  5 6"/>\n', 4],
])('R-01: diz a linha do achado depois de %s, sem devolver o dado', (_, antes, linha) => {
  const email = ['pessoa', 'provedor.internal'].join('@');
  expect(acharNoTexto(`${antes}${email}\n`, [])).toEqual([{ tipo: 'e-mail', linha }]);
});

const TERMO = 'termo da lista privada';

it.each([
  ['com outra caixa e sem acento', 'sobre a PALAVRA FICTICIA aqui'],
  ['com o acento decomposto', 'palavra ficti\u0301cia'],
  ['com hífen', 'palavra-ficticia.html'],
  ['junto', 'palavraFicticia'],
  ['com o acento escrito em HTML', 'palavra fict&iacute;cia'],
  ['com espaço escrito em código', 'palavra\\u00a0ficticia'],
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

it('R-01: recusa o binário da lista em outro caminho', () => {
  const lista = `${createHash('sha256').update(PNG).digest('hex')}  logo.png\n`;
  expect(conferirBinario('logo.png', PNG, lista)).toEqual([]);
  expect(conferirBinario('foto.png', PNG, lista)).toEqual(['binário fora da lista']);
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
