import eslint from '@eslint/js';
import tsparser from '@typescript-eslint/parser';
import jitar from 'eslint-plugin-jitar';
import { defineConfig } from 'eslint/config';
import tseslint from 'typescript-eslint';

export default defineConfig(
    eslint.configs.recommended,
    tseslint.configs.recommended,
    tseslint.configs.stylistic,
    {
        ignores: [
            "**/dist/**/*",
            "**/node_modules/**/*",
            "**/coverage/**/*",
            "**/templates/**/*",
            "**/test/**/fixtures/**/*",
            "*config*"
        ]
    },
    {
        languageOptions: {
            parser: tsparser
        },
        plugins: {
            'jitar': jitar
        },
    },
    {
        rules: {
            "@typescript-eslint/no-unsafe-function-type": "off",
            "@typescript-eslint/consistent-type-definitions": "off",
            "@typescript-eslint/consistent-type-imports": "error",
            "semi": ["error", "always"],
            "eol-last": ["error", "always"],
            "brace-style": ["error", "allman", { "allowSingleLine": true }],
            "jitar/empty-first-line": "error"
        }
    }
);