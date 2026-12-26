import js from '@eslint/js';
import hooks from 'eslint-plugin-react-hooks';
import globals from 'globals';
import ts from 'typescript-eslint';

export default ts.config(
  { ignores: ['**/dist/', '**/.dev/', '**/.test/', '**/.next/', '**/generated/', '**/next-env.d.ts', '**/.expo/', '**/expo-env.d.ts', 'frontend/src/components/ui/'] },
  js.configs.recommended, ...ts.configs.recommended,
  { languageOptions: { globals: { ...globals.node, ...globals.browser } }, rules: { '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_' }] } },
  { files: ['frontend/**/*.{ts,tsx}', 'mobile/**/*.{ts,tsx}'], plugins: { 'react-hooks': hooks }, rules: { 'react-hooks/rules-of-hooks': 'error', 'react-hooks/exhaustive-deps': 'error' } },
  { files: ['backend/tests/**'], rules: { '@typescript-eslint/no-explicit-any': 'off' } },
);
