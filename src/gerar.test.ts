// @vitest-environment jsdom
// O HTML de cada página (R-03).
import { expect, it, vi } from 'vitest';
import { errosDosLugares, lugaresDe } from '../tests/tela/apoio/acoes';
import { textosDasTelas } from '../tests/textos/das-telas';
import { folhas } from '../tests/textos/folhas';
import { gerarPaginas } from './gerar';
import { emLinha, textosEscritos, versao } from './ler-pagina';
import { LISTA } from './secoes/trabalhos/lista.textos';
import { en } from './textos/en';
import { pt } from './textos/pt';
import type { Textos } from './textos/tipos';

// O jsdom faz o Vitest trocar SSR por falso, e uma Ilha do lado do navegador espera para sempre.
vi.stubEnv('SSR', true);

const ARQUIVOS = {
  pt: '/assets/navegador.pt.js',
  en: '/assets/navegador.en.js',
  abertura: '/assets/abertura.js',
  estilo: '/assets/style.css',
};

async function gerar(arquivo: string): Promise<string> {
  const html = (await gerarPaginas(ARQUIVOS)).get(arquivo);
  if (html === undefined) throw new Error(`o gerador não devolveu ${arquivo}`);
  return html;
}

async function lerPagina(arquivo: string): Promise<Document> {
  return new DOMParser().parseFromString(await gerar(arquivo), 'text/html');
}

const descricao = (pagina: Document) =>
  pagina.querySelector('meta[name="description"]')?.getAttribute('content');

it('R-03: a página em / declara português', async () => {
  expect((await lerPagina('index.html')).documentElement.lang).toBe('pt-BR');
});

it('R-03: a página em /en/ declara inglês', async () => {
  expect((await lerPagina('en/index.html')).documentElement.lang).toBe('en');
});

it('R-03: a página em português aponta para a versão em inglês', async () => {
  expect(versao(await lerPagina('index.html'), 'en')).toBe('/en/');
});

it('R-03: a página em inglês aponta para a versão em português', async () => {
  expect(versao(await lerPagina('en/index.html'), 'pt-BR')).toBe('/');
});

it('R-03: título, descrição e frase de / estão em português', async () => {
  const pagina = await lerPagina('index.html');
  expect(pagina.title).toBe('Ivy Gabriel · IA, automações, sistemas e sites para empresas');
  expect(descricao(pagina)).toBe(
    'Sou Engenheiro de Software. Construo IA, automações, sistemas e sites para a sua empresa. Comece com uma conversa de 30 minutos pelo WhatsApp.',
  );
  expect(pagina.querySelector('h1 > .so-leitor')?.textContent).toBe(
    'A tecnologia certa para a sua empresa começa aqui.',
  );
});

it('R-03: título, descrição e frase de /en/ estão em inglês', async () => {
  const pagina = await lerPagina('en/index.html');
  expect(pagina.title).toBe('Ivy Gabriel · AI, automation, systems and websites for companies');
  expect(descricao(pagina)).toBe(
    'I’m a Software Engineer. I build AI, automation, systems and websites for your company. Start with a 30-minute conversation on WhatsApp.',
  );
  expect(pagina.querySelector('h1 > .so-leitor')?.textContent).toBe(
    'The right technology for your company starts here.',
  );
});

it('a página em português não traz nada em linha', async () => {
  expect(emLinha(await lerPagina('index.html'))).toEqual([]);
});

it('a página em inglês não traz nada em linha', async () => {
  expect(emLinha(await lerPagina('en/index.html'))).toEqual([]);
});

it('cada página carrega só o script da abertura e o do seu idioma, nesta ordem', async () => {
  const scripts = (pagina: Document) =>
    [...pagina.querySelectorAll('script')].map((script) => script.getAttribute('src'));
  expect(scripts(await lerPagina('index.html'))).toEqual([ARQUIVOS.abertura, ARQUIVOS.pt]);
  expect(scripts(await lerPagina('en/index.html'))).toEqual([ARQUIVOS.abertura, ARQUIVOS.en]);
});

it('R-19: o script da abertura roda antes da primeira pintura: no <head>, sem async nem módulo', async () => {
  const script = (await lerPagina('index.html')).head.querySelector('script');
  expect(script?.getAttributeNames()).toEqual(['src']);
});

it('R-19: o script da abertura vem logo depois do estilo, para a página não rolar até a seção sem ele', async () => {
  const script = (await lerPagina('index.html')).head.querySelector('script');
  expect(script?.previousElementSibling?.getAttribute('href')).toBe(ARQUIVOS.estilo);
});

it('R-19: o nome da abertura está no HTML, escondido e fora do leitor de tela', async () => {
  const abertura = (await lerPagina('index.html')).querySelector('.abertura');
  expect(abertura?.textContent).toBe('IVYGABRIEL');
  expect(abertura?.hasAttribute('hidden')).toBe(true);
  expect(abertura?.getAttribute('aria-hidden')).toBe('true');
});

it('R-16, R-19: a página não encontrada não tem abertura', async () => {
  expect(await gerar('404.html')).not.toMatch(/abertura/);
});

const robots = (html: string) =>
  new DOMParser()
    .parseFromString(html, 'text/html')
    .head.querySelector('meta[name="robots"]')
    ?.getAttribute('content');

const PRODUCAO = { producao: true, site: 'https://example.com' };

it('R-02: toda página de prévia pede aos buscadores para não aparecer', async () => {
  const paginas = [...(await gerarPaginas(ARQUIVOS, { producao: false }))];
  expect(paginas.filter(([, html]) => robots(html) !== 'noindex')).toEqual([]);
});

it('R-02: sem dizer a versão, a página sai com noindex', async () => {
  expect(robots(await gerar('index.html'))).toBe('noindex');
});

it('R-02, R-16: na produção, só as duas de endereço errado pedem para não aparecer', async () => {
  const paginas = [...(await gerarPaginas(ARQUIVOS, PRODUCAO))];
  expect(paginas.map(([arquivo, html]) => [arquivo, robots(html)])).toEqual([
    ['index.html', undefined],
    ['en/index.html', undefined],
    ['404.html', 'noindex'],
    ['en/404.html', 'noindex'],
  ]);
});

it.each([
  { arquivo: 'index.html', lang: 'pt-BR' },
  { arquivo: 'en/index.html', lang: 'en' },
] as const)(
  'R-17: na produção, $arquivo traz os doze trabalhos, também o que não tem endereço',
  async ({ arquivo, lang }) => {
    const html = (await gerarPaginas(ARQUIVOS, PRODUCAO)).get(arquivo) ?? '';
    const pagina = new DOMParser().parseFromString(html, 'text/html');
    const nomes = [...pagina.querySelectorAll('#trabalhos h4')].map((nome) => nome.textContent);
    expect(nomes).toHaveLength(12);
    expect(nomes).toEqual(
      LISTA.flatMap(({ trabalhos }) => trabalhos.map(({ textos }) => textos[lang].nome)),
    );
    expect(pagina.querySelectorAll('.trabalhos-abas button')).toHaveLength(5);
  },
);

it('R-17: a prévia e a produção mostram a mesma seção Trabalhos', async () => {
  const secao = (html = '') =>
    new DOMParser().parseFromString(html, 'text/html').querySelector('#trabalhos')?.outerHTML;
  const [previa, producao] = await Promise.all([
    gerarPaginas(ARQUIVOS, { producao: false }),
    gerarPaginas(ARQUIVOS, PRODUCAO),
  ]);
  expect(secao(producao.get('index.html'))).toBe(secao(previa.get('index.html')));
});

it.each(['index.html', 'en/index.html'])(
  'R-07, R-08, R-10: %s não marca as telas nem as cenas como exemplo',
  async (arquivo) => {
    expect((await lerPagina(arquivo)).body.textContent).not.toMatch(
      /(telas|cenas) de exemplo|(sample|example) (screens|scenes)/i,
    );
  },
);

it('R-03: com o endereço do site, a página em português aponta para as versões com ele', async () => {
  const html = (await gerarPaginas(ARQUIVOS, PRODUCAO)).get('index.html') ?? '';
  const pagina = new DOMParser().parseFromString(html, 'text/html');
  expect([versao(pagina, 'pt-BR'), versao(pagina, 'en')]).toEqual([
    'https://example.com/',
    'https://example.com/en/',
  ]);
});

it('R-03: com o endereço do site, a página em inglês aponta para as versões com ele', async () => {
  const html = (await gerarPaginas(ARQUIVOS, PRODUCAO)).get('en/index.html') ?? '';
  const pagina = new DOMParser().parseFromString(html, 'text/html');
  expect([versao(pagina, 'pt-BR'), versao(pagina, 'en')]).toEqual([
    'https://example.com/',
    'https://example.com/en/',
  ]);
});

it('R-15: cada página já pede o que os dois scripts importam', async () => {
  const paginas = await gerarPaginas({ ...ARQUIVOS, comuns: ['/assets/comum.js'] });
  const link = 'rel="modulepreload" href="/assets/comum.js"/>';
  expect([...paginas.values()].filter((html) => html.includes(link))).toHaveLength(4);
});

it('o que os dois scripts importam não disputa a rede com a foto do topo', async () => {
  const html = (await gerarPaginas({ ...ARQUIVOS, comuns: ['/assets/comum.js'] })).get(
    'index.html',
  );
  const pagina = new DOMParser().parseFromString(html ?? '', 'text/html');
  const prioridade = (seletor: string) =>
    pagina.querySelector(seletor)?.getAttribute('fetchpriority');
  expect(prioridade('link[rel="preload"][as="image"]')).toBe('high');
  expect(prioridade('link[rel="modulepreload"][href="/assets/comum.js"]')).toBe('low');
});

// No <head>, antes do conteúdo: a página não pisca sem estilo nem espera o CSS para pedir a fonte.
// Sem o crossorigin, o navegador pede a fonte duas vezes.
const noTopo = (pagina: Document) =>
  ['[rel="stylesheet"]', '[rel="preload"][crossorigin=""]', '[rel="icon"]'].map((tipo) =>
    pagina.head.querySelector(`link${tipo}`)?.getAttribute('href'),
  );

it('R-15: a página em português pede o estilo, a fonte e o ícone no topo', async () => {
  expect(noTopo(await lerPagina('index.html'))).toEqual([
    '/assets/style.css',
    '/figtree.woff2',
    '/icone.svg',
  ]);
});

it('R-15: a página em inglês pede o estilo, a fonte e o ícone no topo', async () => {
  expect(noTopo(await lerPagina('en/index.html'))).toEqual([
    '/assets/style.css',
    '/figtree.woff2',
    '/icone.svg',
  ]);
});

// O título e o apoio de cada uma são do teste na pasta dela. A do topo não tem id.
const SECOES = [
  '',
  'servicos',
  'ia',
  'como',
  'medida',
  'trabalhos',
  'quem',
  'duvidas',
  'orcamento',
];

const secoes = (pagina: Document) =>
  [...pagina.querySelectorAll('main > section')].map((secao) => secao.id);

it('R-03: a página em português tem as nove seções, na ordem aprovada', async () => {
  expect(secoes(await lerPagina('index.html'))).toEqual(SECOES);
});

it('R-03: a página em inglês tem as mesmas seções, na mesma ordem', async () => {
  expect(secoes(await lerPagina('en/index.html'))).toEqual(SECOES);
});

/** O espaço entre as partes de uma frase, e a inicial de Marina, na figura de "Como funciona". */
const SEM_LISTA = [' ', 'M'];

function semAprovacao(pagina: Document, textos: Textos): string[] {
  const { curto, nome } = textos.outroIdioma;
  const { um, varios } = textos.trabalhos.contagem;
  const montados = [
    // O espaço separa as linhas da frase do topo.
    ' ',
    textos.topo.frase.join(' '),
    `${curto}, ${nome}`,
    'IVY',
    `${textos.secoes.trabalhos} / `,
    um,
    ...LISTA.map(({ trabalhos }) => varios.replace('{n}', `${trabalhos.length}`)),
  ];
  const aprovados = new Set([...folhas([textos, textosDasTelas(textos.lang)]), ...montados]);
  // O nome da abertura sai em letras soltas: quem o confere é o teste dela.
  pagina.querySelector('.abertura')?.remove();
  return textosEscritos(pagina.body).filter(
    (texto) => !aprovados.has(texto) && !SEM_LISTA.includes(texto),
  );
}

it('R-03: nenhum texto fora dos aprovados sai na página em português', async () => {
  expect(semAprovacao(await lerPagina('index.html'), pt)).toEqual([]);
});

it('R-03: nenhum texto fora dos aprovados sai na página em inglês', async () => {
  expect(semAprovacao(await lerPagina('en/index.html'), en)).toEqual([]);
});

for (const { arquivo, textos, inicio, outro } of [
  { arquivo: '404.html', textos: pt, inicio: '/', outro: '/en/' },
  { arquivo: 'en/404.html', textos: en, inicio: '/en/', outro: '/' },
]) {
  it(`R-16: ${arquivo} tem o idioma, o título e a frase aprovados`, async () => {
    const pagina = await lerPagina(arquivo);
    const { titulo, frase, apoio } = textos.naoEncontrada;
    expect(pagina.documentElement.lang).toBe(textos.lang);
    expect(pagina.title).toBe(titulo);
    expect(pagina.querySelector('h1')?.textContent).toBe(frase);
    expect(pagina.querySelector('h1 + p')?.textContent).toBe(apoio);
    // Fora dos aprovados, só os dois quatros do desenho: o zero é o bot.
    expect(semAprovacao(pagina, textos)).toEqual(['4', '4']);
  });

  it(`R-16: em ${arquivo}, o cabeçalho leva ao início e às seções dele`, async () => {
    const secoesDoInicio = Object.keys(textos.secoes).map((id) => `${inicio}#${id}`);
    const links = [...(await lerPagina(arquivo)).querySelectorAll('header a')];
    // O link de idioma vem duas vezes: no menu do celular e no computador.
    expect(links.map((link) => link.getAttribute('href'))).toEqual([
      inicio,
      ...secoesDoInicio,
      outro,
      outro,
    ]);
  });

  it(`R-16: ${arquivo} não traz nada em linha nem diz ter outra versão`, async () => {
    const pagina = await lerPagina(arquivo);
    expect(emLinha(pagina)).toEqual([]);
    expect(pagina.querySelectorAll('link[rel="alternate"]')).toHaveLength(0);
  });
}

/** Cada ação principal da página e o "WhatsApp" do rodapé: onde está, o número e a mensagem. */
function conversas(html: string, comecar: string) {
  const pagina = new DOMParser().parseFromString(html, 'text/html');
  const acoes = [...pagina.querySelectorAll('a, button')].filter((controle) =>
    [comecar, 'WhatsApp'].includes(controle.textContent),
  );
  const destinos = acoes
    .map((controle) => new URL(controle.getAttribute('href') ?? 'about:blank'))
    .map(({ origin, pathname, searchParams }) => [
      `${origin}${pathname}`,
      searchParams.get('text'),
    ]);
  return { lugares: lugaresDe(acoes), destinos };
}

const NUMERO = '5500900000000';
const CONVERSA = ['https://wa.me', NUMERO].join('/');
const EM_PORTUGUES = 'Olá, Ivy! Quero marcar uma conversa sobre a minha empresa.';
const EM_INGLES = "Hi, Ivy! I'd like to book a conversation about my company.";

const DA_404 = ['menu', 'cabecalho'];
const DO_INICIO = [...DA_404, 'topo', 'orcamento', 'rodape'];

// O HTML pronto é o que a pessoa recebe sem JavaScript.
it.each([
  ['index.html', 'Vamos começar', EM_PORTUGUES, DO_INICIO],
  ['en/index.html', "Let's get started", EM_INGLES, DO_INICIO],
  ['404.html', 'Vamos começar', EM_PORTUGUES, DA_404],
  ['en/404.html', "Let's get started", EM_INGLES, DA_404],
])('R-05: em %s, toda ação abre a conversa na língua da página', async (...caso) => {
  const [arquivo, comecar, mensagem, obrigatorios] = caso;
  const paginas = await gerarPaginas(ARQUIVOS, { producao: false, whatsapp: NUMERO });
  const { lugares, destinos } = conversas(paginas.get(arquivo) ?? '', comecar);
  expect(errosDosLugares(lugares, obrigatorios)).toEqual([]);
  expect(destinos).toEqual(lugares.map(() => [CONVERSA, mensagem]));
});

it('R-05: sem o número, nenhuma página tem link para o WhatsApp', async () => {
  const paginas = [...(await gerarPaginas(ARQUIVOS)).values()];
  expect(paginas.filter((html) => html.includes('wa.me'))).toEqual([]);
});
