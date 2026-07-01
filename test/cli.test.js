/**
 * @file Test suite for the CLI (src/cli.js).
 */

'use strict';

const test = require('node:test');
const assert = require('node:assert');
const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');
const { printUnifiedDiff, main } = require('../src/cli');

const cliPath = path.join(__dirname, '../src/cli.js');

test('CLI: --help should exit with 0 and show usage', () => {
	const stdout = execSync(`node ${cliPath} --help`, { encoding: 'utf8' });
	assert.ok(stdout.includes('Usage:'));
	assert.ok(stdout.includes('--write'));
	assert.ok(stdout.includes('--check'));
});

test('CLI: unrecognized option should exit with 1', () => {
	assert.throws(
		() => {
			execSync(`node ${cliPath} --invalid-flag`, { stdio: 'pipe' });
		},
		err => {
			assert.strictEqual(err.status, 1);
			assert.ok(err.stderr.toString().includes('Unrecognized option'));
			return true;
		}
	);
});

test('CLI: check and write functionality on temp files', () => {
	const tempDir = path.join(__dirname, 'temp_cli_test');
	if (!fs.existsSync(tempDir)) {
		fs.mkdirSync(tempDir);
	}

	const cleanFile = path.join(tempDir, 'clean.html');
	const dirtyFile = path.join(tempDir, 'dirty.html');

	fs.writeFileSync(cleanFile, '<div id="1" class="foo"></div>', 'utf8');
	fs.writeFileSync(dirtyFile, '<div class="foo" id="1"></div>', 'utf8');

	try {
		// 1. Dry run checks
		const dryRunOut = execSync(`node ${cliPath} ${tempDir}`, { encoding: 'utf8' });
		assert.ok(dryRunOut.toLowerCase().includes('dry run'));
		assert.ok(dryRunOut.toLowerCase().includes('need formatting'));

		// 2. Check mode on clean file -> should pass (exit 0)
		const checkCleanOut = execSync(`node ${cliPath} ${cleanFile} --check`, { encoding: 'utf8' });
		assert.ok(checkCleanOut.includes('Check passed'));

		// 3. Check mode on dirty file -> should fail (exit 1)
		assert.throws(
			() => {
				execSync(`node ${cliPath} ${dirtyFile} --check`, { stdio: 'pipe' });
			},
			err => {
				assert.strictEqual(err.status, 1);
				assert.ok(err.stdout.toString().includes('Check failed'));
				return true;
			}
		);

		// 4. Diff mode on dirty file
		const diffOut = execSync(`node ${cliPath} ${dirtyFile} --diff`, { encoding: 'utf8' });
		assert.ok(diffOut.includes('Diff in:'));
		assert.ok(diffOut.includes('- <div class="foo" id="1">'));
		assert.ok(diffOut.includes('+ <div id="1" class="foo">'));

		// 5. Write mode on dirty file -> should succeed and format the file
		const writeOut = execSync(`node ${cliPath} ${dirtyFile} --write --verbose`, { encoding: 'utf8' });
		assert.ok(writeOut.includes('Formatted:'));

		// File should now be clean
		const updatedContent = fs.readFileSync(dirtyFile, 'utf8');
		assert.strictEqual(updatedContent, '<div id="1" class="foo"></div>');

		// Check mode on the dirty file should now pass
		const checkDirtyAgain = execSync(`node ${cliPath} ${dirtyFile} --check`, { encoding: 'utf8' });
		assert.ok(checkDirtyAgain.includes('Check passed'));
	} finally {
		// Cleanup
		try {
			fs.unlinkSync(cleanFile);
			fs.unlinkSync(dirtyFile);
			fs.rmdirSync(tempDir);
		} catch {}
	}
});

test('CLI: custom config path and order', () => {
	const tempDir = path.join(__dirname, 'temp_cli_config_test');
	if (!fs.existsSync(tempDir)) {
		fs.mkdirSync(tempDir);
	}

	const fileToFormat = path.join(tempDir, 'file.html');
	// In default order, id is prioritized over class. We will define custom config prioritizing class over id.
	fs.writeFileSync(fileToFormat, '<div id="1" class="foo"></div>', 'utf8');

	const customConfig = path.join(tempDir, 'custom.config.js');
	const configContent = `
module.exports = {
	order: ['class', 'id']
};
`;
	fs.writeFileSync(customConfig, configContent, 'utf8');

	try {
		// Run with custom config
		execSync(`node ${cliPath} ${fileToFormat} --config ${customConfig} --write`, { encoding: 'utf8' });

		const updatedContent = fs.readFileSync(fileToFormat, 'utf8');
		// class should come before id due to custom config
		assert.strictEqual(updatedContent, '<div class="foo" id="1"></div>');
	} finally {
		// Cleanup
		try {
			fs.unlinkSync(fileToFormat);
			fs.unlinkSync(customConfig);
			fs.rmdirSync(tempDir);
		} catch {}
	}
});

test('CLI: invalid custom config path should exit with 1', () => {
	assert.throws(
		() => {
			execSync(`node ${cliPath} . --config non-existent-config.js`, { stdio: 'pipe' });
		},
		err => {
			assert.strictEqual(err.status, 1);
			return true;
		}
	);
});

test('CLI: custom ignore and extension filtering', () => {
	const tempDir = path.join(__dirname, 'temp_cli_opts_test');
	if (!fs.existsSync(tempDir)) {
		fs.mkdirSync(tempDir);
	}

	const phpFile = path.join(tempDir, 'test.php');
	const txtFile = path.join(tempDir, 'test.txt');
	const ignoredPhpFile = path.join(tempDir, 'ignored.php');

	fs.writeFileSync(phpFile, '<div class="foo" id="1"></div>', 'utf8');
	fs.writeFileSync(txtFile, '<div class="foo" id="1"></div>', 'utf8');
	fs.writeFileSync(ignoredPhpFile, '<div class="foo" id="1"></div>', 'utf8');

	try {
		// Run formatting specifying ext=php and ignore=ignored.php
		execSync(`node ${cliPath} ${tempDir} --ext php --ignore ignored.php --write --verbose`, {
			encoding: 'utf8'
		});

		// test.php should be formatted
		assert.strictEqual(fs.readFileSync(phpFile, 'utf8'), '<div id="1" class="foo"></div>');
		// test.txt should NOT be formatted (not php)
		assert.strictEqual(fs.readFileSync(txtFile, 'utf8'), '<div class="foo" id="1"></div>');
		// ignored.php should NOT be formatted
		assert.strictEqual(fs.readFileSync(ignoredPhpFile, 'utf8'), '<div class="foo" id="1"></div>');
	} finally {
		try {
			fs.unlinkSync(phpFile);
			fs.unlinkSync(txtFile);
			fs.unlinkSync(ignoredPhpFile);
			fs.rmdirSync(tempDir);
		} catch {}
	}
});

test('CLI: Direct call to printUnifiedDiff to test coverage', () => {
	const logs = [];
	const originalLog = console.log;
	console.log = (...args) => logs.push(args.join(' '));

	try {
		// Test deletions
		printUnifiedDiff('file.html', 'line1\nline2', 'line1');
		// Test additions
		printUnifiedDiff('file.html', 'line1', 'line1\nline2');
		// Test standard
		printUnifiedDiff('file.html', 'line1\nline2\nline3', 'line1\nline4\nline3');

		const result = logs.join('\n');
		assert.ok(result.includes('Diff in:'));
		assert.ok(result.includes('- line2'));
		assert.ok(result.includes('+ line2'));
		assert.ok(result.includes('+ line4'));
	} finally {
		console.log = originalLog;
	}
});

test('CLI: Direct call to main with mock argv and exit', () => {
	const originalArgv = process.argv;
	const originalExit = process.exit;
	const originalLog = console.log;

	let exitCode = null;
	process.exit = code => {
		exitCode = code;
		throw new Error('exit_process');
	};

	process.argv = ['node', 'cli.js', '--help'];
	const helpLogs = [];
	console.log = (...args) => helpLogs.push(args.join(' '));

	try {
		assert.throws(() => {
			main();
		}, /exit_process/);
		assert.strictEqual(exitCode, 0);
		assert.ok(helpLogs.join('\n').includes('Usage:'));
	} finally {
		process.argv = originalArgv;
		process.exit = originalExit;
		console.log = originalLog;
	}
});

test('CLI: Direct call to main with invalid option', () => {
	const originalArgv = process.argv;
	const originalExit = process.exit;
	const originalError = console.error;

	let exitCode = null;
	process.exit = code => {
		exitCode = code;
		throw new Error('exit_process');
	};

	process.argv = ['node', 'cli.js', '--invalid-option'];
	const errLogs = [];
	console.error = (...args) => errLogs.push(args.join(' '));

	try {
		assert.throws(() => {
			main();
		}, /exit_process/);
		assert.strictEqual(exitCode, 1);
		assert.ok(errLogs.join('\n').includes('Unrecognized option'));
	} finally {
		process.argv = originalArgv;
		process.exit = originalExit;
		console.error = originalError;
	}
});

test('CLI: Direct call to main handling fs read file error', () => {
	const originalArgv = process.argv;
	const originalExit = process.exit;
	const originalError = console.error;
	const originalRead = fs.readFileSync;

	process.exit = () => {};

	const dummyFile = path.join(__dirname, 'some-file.html');
	fs.writeFileSync(dummyFile, 'content', 'utf8');

	// Mock readFileSync to throw error
	fs.readFileSync = (pathArg, options) => {
		if (pathArg.includes('some-file.html')) {
			throw new Error('Simulated Read Error');
		}
		return originalRead(pathArg, options);
	};

	process.argv = ['node', 'cli.js', dummyFile, '--check'];
	const errLogs = [];
	console.error = (...args) => errLogs.push(args.join(' '));

	try {
		main();
		const logs = errLogs.join('\n');
		assert.ok(logs.includes('Error processing') || logs.includes('Simulated Read Error'));
	} finally {
		process.argv = originalArgv;
		process.exit = originalExit;
		console.error = originalError;
		fs.readFileSync = originalRead;
		if (fs.existsSync(dummyFile)) {
			fs.unlinkSync(dummyFile);
		}
	}
});

test('CLI: Direct call to main with no target arguments', () => {
	const originalArgv = process.argv;
	const originalExit = process.exit;
	const originalLog = console.log;

	process.exit = () => {};

	// Mock argv without targets
	process.argv = ['node', 'cli.js', '--check'];
	const logs = [];
	console.log = (...args) => logs.push(args.join(' '));

	try {
		main();
		// Should execute and check the current directory (which has no unformatted files)
		assert.ok(logs.join('\n').includes('Check passed'));
	} finally {
		process.argv = originalArgv;
		process.exit = originalExit;
		console.log = originalLog;
	}
});
