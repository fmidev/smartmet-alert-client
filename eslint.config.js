import js from '@eslint/js'
import tsPlugin from '@typescript-eslint/eslint-plugin'
import tsParser from '@typescript-eslint/parser'
import sonarjs from 'eslint-plugin-sonarjs'
import pluginVue from 'eslint-plugin-vue'
import globals from 'globals'
import vueParser from 'vue-eslint-parser'

export default [
  {
    ignores: ['node_modules', 'dist', 'src/assets', 'src/mixins/geojsonsvg.js'],
  },
  js.configs.recommended,
  ...pluginVue.configs['flat/recommended'],
  ...tsPlugin.configs['flat/recommended'],
  sonarjs.configs.recommended,
  {
    files: ['**/*.vue'],
    languageOptions: {
      parser: vueParser,
      parserOptions: {
        parser: tsParser,
        ecmaVersion: 2020,
        sourceType: 'module',
      },
    },
  },
  {
    // TypeScript checks undefined identifiers (incl. browser globals) itself
    files: ['**/*.{ts,vue}'],
    rules: {
      'no-undef': 'off',
    },
  },
  {
    files: ['**/*.{js,ts,vue}'],
    languageOptions: {
      globals: globals.node,
    },
    rules: {
      '@typescript-eslint/no-unused-vars': [
        'error',
        {
          argsIgnorePattern: '^_',
        },
      ],
      '@typescript-eslint/no-explicit-any': 'warn',
      // A lookbehind is a syntax error in Safari before 16.4, and the build
      // does not transpile regular expressions: the whole bundle would fail.
      // A pattern given to RegExp as a string fails when it is created.
      'no-restricted-syntax': [
        'error',
        {
          selector: 'Literal[regex.pattern=/\\(\\?<[=!]/]',
          message:
            'Lookbehind assertions break the bundle in Safari before 16.4.',
        },
        {
          selector: [
            ':matches(NewExpression, CallExpression)[callee.name="RegExp"] > Literal[value=/\\(\\?<[=!]/]',
            ':matches(NewExpression, CallExpression)[callee.name="RegExp"] > TemplateLiteral > TemplateElement[value.raw=/\\(\\?<[=!]/]',
          ].join(', '),
          message:
            'Lookbehind assertions throw in Safari before 16.4 when the RegExp is created.',
        },
      ],
      'vue/html-self-closing': 'off',
      'vue/require-explicit-emits': 'off',
      'vue/singleline-html-element-content-newline': 'off',
      'vue/no-v-for-template-key': 'off',
      'vue/multi-word-component-names': 'off',
      'vue/no-reserved-component-names': 'off',
      'vue/require-default-prop': 'off',
      'vue/require-prop-types': 'off',
      'vue/no-v-html': 'off',
      'vue/v-on-event-hyphenation': 'off',
      'vue/html-closing-bracket-newline': 'off',
      'vue/max-attributes-per-line': 'off',
      'vue/html-indent': 'off',
      'vue/order-in-components': 'off',
      'sonarjs/cognitive-complexity': 'off',
      'sonarjs/no-duplicate-string': 'off',
      'sonarjs/no-nested-switch': 'off',
      'sonarjs/no-nested-conditional': 'off',
      'sonarjs/no-nested-functions': 'off',
    },
  },
]
