import js from '@eslint/js';
import globals from 'globals';
import tseslint from 'typescript-eslint';
import vue from 'eslint-plugin-vue';
import prettier from 'eslint-config-prettier';

const production = process.env.NODE_ENV === 'production';

export default [
    { ignores: ['dist/', 'public/', 'node_modules/', 'test-results/'] },
    { linterOptions: { reportUnusedDisableDirectives: 'off' } },
    js.configs.recommended,
    ...vue.configs['flat/recommended'],
    prettier,
    {
        files: ['**/*.{js,mjs,ts,vue}'],
        languageOptions: {
            globals: { ...globals.browser, ...globals.node, $: true, jQuery: true, Twitch: true },
        },
        rules: {
            'no-console': production ? 'error' : 'off',
            'no-debugger': production ? 'error' : 'off',
            'vue/require-v-for-key': 'off',
            'vue/attribute-hyphenation': 'off',
            'vue/v-on-event-hyphenation': 'off',
            'vue/multi-word-component-names': 'off',
            'vue/no-mutating-props': 'warn',
            'no-unused-vars': ['error', { caughtErrors: 'none' }],
            'no-useless-assignment': 'off',
            'preserve-caught-error': 'off',
        },
    },
    { files: ['**/*.vue'], languageOptions: { parserOptions: { parser: tseslint.parser } } },
    // TypeScript checks undefined names itself.
    { files: ['**/*.ts'], languageOptions: { parser: tseslint.parser }, rules: { 'no-undef': 'off', 'no-unused-vars': 'off' } },
];
