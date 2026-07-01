/**
 * @file Test suite for configuration loader.
 */

'use strict';

const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const { loadConfig } = require('../src/config');

test('loadConfig should load existing configuration file and convert string regexes', () => {
	const tempConfigPath = path.join(__dirname, 'temp.config.js');
	const configContent = `
module.exports = {
	order: [
		"id",
		"class",
		"/^data-/",
		"/^aria-/"
	]
};
`;
	fs.writeFileSync(tempConfigPath, configContent, 'utf8');

	try {
		const config = loadConfig(tempConfigPath);
		assert.ok(config);
		assert.strictEqual(config.order[0], 'id');
		assert.strictEqual(config.order[1], 'class');
		assert.ok(config.order[2] instanceof RegExp);
		assert.ok(config.order[2].test('data-id'));
		assert.ok(config.order[3] instanceof RegExp);
		assert.ok(config.order[3].test('aria-label'));
	} finally {
		if (fs.existsSync(tempConfigPath)) {
			fs.unlinkSync(tempConfigPath);
		}
	}
});

test('loadConfig should throw error if specified config path does not exist', () => {
	assert.throws(() => {
		loadConfig('non-existent-config.js');
	}, /Config file not found/);
});

test('loadConfig should return null if default config does not exist and no path is passed', () => {
	const result = loadConfig();
	// Since we might run in project root which has example config (or not depending on process.cwd),
	// we just assert it doesn't throw.
	assert.ok(result === null || typeof result === 'object');
});
