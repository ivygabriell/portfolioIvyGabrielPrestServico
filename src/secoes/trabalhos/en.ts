import type { Forma } from '../../textos/tipos';
import type { trabalhos as pt } from './pt';

export const trabalhos: Forma<typeof pt> = {
  apoio: "Pick a type and open each project's site.",
  categorias: {
    sistemas: 'Systems',
    aplicativos: 'Apps',
    sites: 'Websites',
    paineis: 'Dashboards',
    atendimento: 'Customer service',
  },
  contagem: { um: '1 project', varios: '{n} projects' },
  selo: 'Demo project',
  grupo: 'Choose the type of work',
  aviso: "This project's site opens here: {nome}. It hasn't been built yet.",
};
