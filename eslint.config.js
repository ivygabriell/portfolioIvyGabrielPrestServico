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

export default defineConfig([
  globalIgnores(['dist/', 'dist-ssr/']),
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
]);
