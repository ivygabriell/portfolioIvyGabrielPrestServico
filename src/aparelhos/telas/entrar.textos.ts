import type { Forma, Idioma } from '../../textos/tipos';

const pt = {
  entrar: 'Entrar',
  criarConta: 'Criar conta',
  bemVindo: 'Bem-vindo',
  entre: 'Entre para ver o seu painel.',
  email: 'E-mail',
  enderecoDeEmail: 'ivy.techh@gmail.com',
  senha: 'Senha',
  esqueci: 'Esqueci a senha',
} as const;

export const TEXTOS: Record<Idioma, Forma<typeof pt>> = {
  'pt-BR': pt,
  en: {
    entrar: 'Sign in',
    criarConta: 'Create account',
    bemVindo: 'Welcome',
    entre: 'Sign in to see your dashboard.',
    email: 'Email',
    enderecoDeEmail: 'ivy.techh@gmail.com',
    senha: 'Password',
    esqueci: 'Forgot password',
  },
};
