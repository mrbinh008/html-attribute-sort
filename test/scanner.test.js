/**
 * @file Test suite for directory scanner.
 */

'use strict';

const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const { scanFiles, shouldIgnore, matchesExtension } = require('../src/scanner');

test('shouldIgnore should correctly identify paths to ignore', () => {
	const ignore = ['node_modules', 'vendor', '.git'];
	assert.ok(shouldIgnore('project/node_modules/package/index.js', ignore));
	assert.ok(shouldIgnore('project/vendor/autoload.php', ignore));
	assert.ok(shouldIgnore('project/.git/config', ignore));
	assert.ok(!shouldIgnore('project/src/index.php', ignore));
});

test('matchesExtension should match extensions case-insensitively', () => {
	const extensions = ['.html', '.blade.php', '.vue'];
	assert.ok(matchesExtension('index.html', extensions));
	assert.ok(matchesExtension('index.HTML', extensions));
	assert.ok(matchesExtension('user.blade.php', extensions));
	assert.ok(matchesExtension('App.vue', extensions));
	assert.ok(!matchesExtension('index.js', extensions));
});

test('scanFiles should recursively find valid files', () => {
	const tempDir = path.join(__dirname, 'temp_scanner_test');
	if (!fs.existsSync(tempDir)) {
		fs.mkdirSync(tempDir);
	}

	const subDir = path.join(tempDir, 'src');
	if (!fs.existsSync(subDir)) {
		fs.mkdirSync(subDir);
	}

	const ignoredDir = path.join(tempDir, 'node_modules');
	if (!fs.existsSync(ignoredDir)) {
		fs.mkdirSync(ignoredDir);
	}

	fs.writeFileSync(path.join(tempDir, 'index.html'), 'html', 'utf8');
	fs.writeFileSync(path.join(subDir, 'app.blade.php'), 'blade', 'utf8');
	fs.writeFileSync(path.join(ignoredDir, 'bad.html'), 'bad', 'utf8');
	fs.writeFileSync(path.join(subDir, 'script.js'), 'js', 'utf8'); // Not matching ext

	const foundFiles = [];
	try {
		scanFiles([tempDir], {}, file => {
			foundFiles.push(path.basename(file));
		});

		assert.strictEqual(foundFiles.length, 2);
		assert.ok(foundFiles.includes('index.html'));
		assert.ok(foundFiles.includes('app.blade.php'));
		assert.ok(!foundFiles.includes('bad.html'));
		assert.ok(!foundFiles.includes('script.js'));
	} finally {
		// Cleanup
		try {
			fs.unlinkSync(path.join(tempDir, 'index.html'));
			fs.unlinkSync(path.join(subDir, 'app.blade.php'));
			fs.unlinkSync(path.join(ignoredDir, 'bad.html'));
			fs.unlinkSync(path.join(subDir, 'script.js'));
			fs.rmdirSync(ignoredDir);
			fs.rmdirSync(subDir);
			fs.rmdirSync(tempDir);
		} catch {}
	}
});
