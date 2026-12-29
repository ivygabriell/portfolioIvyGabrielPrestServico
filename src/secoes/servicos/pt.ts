export const servicos = {
  apoio: 'Qual destas frases se ouve na sua empresa?',
  itens: [
    {
      frase: '“A equipe anota no papel.”',
      resumo: 'Um aplicativo para registrar na hora, pelo celular.',
      exemplos: ['Agenda', 'Visitas', 'Pedidos'],
    },
    {
      frase: '“Cada um tem uma planilha.”',
      resumo: 'Um sistema com as informações da empresa em um lugar só.',
      exemplos: ['Pedidos', 'Clientes', 'Estoque'],
    },
    {
      frase: '“O cliente não acha a gente.”',
      resumo: 'Um site que mostra o que a empresa vende e recebe contatos.',
      exemplos: ['Página da empresa', 'Catálogo', 'Contato'],
    },
    {
      frase: '“Todo dia o mesmo copia e cola.”',
      resumo: 'Uma automação que passa a informação adiante, sem digitar de novo.',
      exemplos: ['Avisos', 'Cadastros', 'Relatórios'],
    },
    {
      frase: '“Ninguém acha o documento.”',
      resumo: 'Uma IA que responde com base nos documentos da empresa.',
      exemplos: ['Contratos', 'Manuais', 'Propostas'],
    },
  ],
  marca: 'Cenas de exemplo',
  cenas: {
    aplicativo: ['Visita', 'Entrega', 'Retirada'],
    sistema: ['vendas-2', 'vendas-final', 'vendas'],
    site: ['sua empresa', 'Produtos, endereço e contato'],
    automacao: ['Venda', 'Estoque', 'Aviso ao cliente', 'Pedido 101'],
    ia: 'Vence no dia 12.',
  },
} as const;
