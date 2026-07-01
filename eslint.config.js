'use strict';

module.exports = [
	{
		files: ['**/*.js'],
		languageOptions: {
			ecmaVersion: 'latest',
			sourceType: 'commonjs',
			globals: {
				process: 'readonly',
				console: 'readonly',
				module: 'readonly',
				require: 'readonly',
				__dirname: 'readonly',
				setTimeout: 'readonly',
				clearTimeout: 'readonly'
			}
		},
		rules: {
			indent: ['error', 'tab', { SwitchCase: 1 }],
			'no-trailing-spaces': 'error',
			'no-unused-vars': ['error', { argsIgnorePattern: '^_' }],
			semi: ['error', 'always'],
			quotes: ['error', 'single', { avoidEscape: true }],
			curly: ['error', 'all'],
			eqeqeq: ['error', 'always'],
			'no-empty': ['error', { allowEmptyCatch: true }]
		}
	}
];
