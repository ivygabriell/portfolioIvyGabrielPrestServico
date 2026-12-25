// Referências: https://eslint.org/docs/v9.x/use/configure/configuration-files
// https://typescript-eslint.io/getting-started/
// https://react.dev/reference/eslint-plugin-react-hooks
// https://github.com/jsx-eslint/eslint-plugin-jsx-a11y#usage---flat-config-eslintconfigjs
import js from '@eslint/js';
import jsxA11y from 'eslint-plugin-jsx-a11y';
import reactHooks from 'eslint-plugin-react-hooks';
import { defineConfig, globalIgnores } from 'eslint/config';
import tseslint from 'typescript-eslint';

const MOTIVO = 'Nada em linha (SPEC.md, "Code Style"): use classe ou arquivo próprio.';
const FORA_DA_GUARDA =
  'Fora da guarda: use o test, o page e o context de tests/tela/apoio/tela.ts.';

export default defineConfig([
  globalIgnores(['dist/', 'dist-ssr/', 'coverage/']),
  js.configs.recommended,
  tseslint.configs.recommended,
  reactHooks.configs.flat.recommended,
  jsxA11y.flatConfigs.recommended,
  {
    rules: {
      // O tsc já acusa nome que não existe, também nos arquivos .js e .mjs (checkJs).
      'no-undef': 'off',
      'no-restricted-syntax': [
        'error',
        {
          selector: 'JSXAttribute[name.name=/^(style|dangerouslySetInnerHTML)$/]',
          message: MOTIVO,
        },
        { selector: 'JSXOpeningElement[name.name="style"]', message: MOTIVO },
      ],
    },
  },
  {
    files: ['tests/tela/**/*.spec.ts'],
    rules: {
      '@typescript-eslint/no-restricted-imports': [
        'error',
        {
          paths: ['@playwright/test', 'playwright/test'].map((name) => ({
            name,
            message: FORA_DA_GUARDA,
            allowTypeImports: true,
          })),
        },
      ],
      'no-restricted-syntax': [
        'error',
        {
          selector: 'MemberExpression[object.name="browser"][property.name=/^new(Context|Page)$/]',
          message: FORA_DA_GUARDA,
        },
      ],
    },
  },
]);
