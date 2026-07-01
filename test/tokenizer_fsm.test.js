/**
 * @file Test suite to cover all edge cases and FSM states of tokenizer and parser.
 */

'use strict';

const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const { tokenize, parseTag } = require('../src/tokenizer');
const { parseTagContent } = require('../src/parser');
const { printTag } = require('../src/printer');
const { sortAttributes, DEFAULT_ORDER } = require('../src/sorter');
const { loadConfig } = require('../src/config');
const { shouldIgnore, scanFiles } = require('../src/scanner');

test('FSM: Top-level template expressions outside tags', () => {
	const content = `
		{!! $bladeRaw !!}
		{{ $doubleCurly }}
		{% twig_block %}
		{# twig_comment #}
		<!DOCTYPE html>
	`;
	const tokens = tokenize(content);
	assert.ok(tokens.length > 0);
	assert.ok(tokens.every(t => t.type === 'TEXT'));
});

test('FSM: Standalone blocks inside tag', () => {
	const content = '<div <?php foo(); ?> {!! $blade !!} {{ $curly }} {% twig %} {# comment #}>';
	const parsed = parseTagContent(content);
	assert.strictEqual(parsed.attributes.length, 5);
	assert.ok(parsed.attributes[0].isDynamic);
	assert.strictEqual(parsed.attributes[0].name, '<?php foo(); ?>');
	assert.ok(parsed.attributes[1].isDynamic);
	assert.strictEqual(parsed.attributes[1].name, '{!! $blade !!}');
	assert.ok(parsed.attributes[2].isDynamic);
	assert.strictEqual(parsed.attributes[2].name, '{{ $curly }}');
	assert.ok(parsed.attributes[3].isDynamic);
	assert.strictEqual(parsed.attributes[3].name, '{% twig %}');
	assert.ok(parsed.attributes[4].isDynamic);
	assert.strictEqual(parsed.attributes[4].name, '{# comment #}');
});

test('FSM: Double quote escapes and nesting inside tag', () => {
	const content = '<div class="\\\\ \\" <?= $php ?> {!! $blade !!} {{ $curly }}"> ';
	const parsed = parseTagContent(content);
	assert.strictEqual(parsed.attributes.length, 1);
	assert.strictEqual(parsed.attributes[0].name, 'class');
	assert.ok(parsed.attributes[0].value.includes('<?= $php ?>'));
});

test('FSM: Single quote escapes and nesting inside tag', () => {
	const content = '<div class=\'\\\\ \\\' <?= $php ?> {!! $blade !!} {{ $curly }}\'>';
	const parsed = parseTagContent(content);
	assert.strictEqual(parsed.attributes.length, 1);
	assert.strictEqual(parsed.attributes[0].name, 'class');
	assert.ok(parsed.attributes[0].value.includes('<?= $php ?>'));
});

test('FSM: Backtick escapes and nesting inside tag', () => {
	const content = '<div class=`\\\\ \\` <?= $php ?> {!! $blade !!} {{ $curly }}`>';
	const parsed = parseTagContent(content);
	assert.strictEqual(parsed.attributes.length, 1);
	assert.strictEqual(parsed.attributes[0].name, 'class');
	assert.ok(parsed.attributes[0].value.includes('<?= $php ?>'));
});

test('FSM: Quotes and comments inside PHP block inside tag', () => {
	const content = '<div class="<?= $x ? "a" : \'b\' ?>">';
	const parsed = parseTagContent(content);
	assert.strictEqual(parsed.attributes.length, 1);
	assert.strictEqual(parsed.attributes[0].name, 'class');
});

test('FSM: Quotes inside Blade raw block inside tag', () => {
	const content = '<div class="{!! $x ? "a" : \'b\' !!}">';
	const parsed = parseTagContent(content);
	assert.strictEqual(parsed.attributes.length, 1);
	assert.strictEqual(parsed.attributes[0].name, 'class');
});

test('FSM: Quotes inside Double Curly block inside tag', () => {
	const content = '<div class="{{ $x ? "a" : \'b\' }}">';
	const parsed = parseTagContent(content);
	assert.strictEqual(parsed.attributes.length, 1);
	assert.strictEqual(parsed.attributes[0].name, 'class');
});

test('FSM: Unquoted values containing template blocks', () => {
	const content = '<div class=<?= $class ?> data-val={{ $val }} data-raw={!! $raw !!} data-twig={% twig %} data-com={# com #} id="test">';
	const parsed = parseTagContent(content);
	assert.strictEqual(parsed.attributes.length, 6);
	assert.strictEqual(parsed.attributes[0].name, 'class');
	assert.strictEqual(parsed.attributes[0].value, '<?= $class ?>');
	assert.strictEqual(parsed.attributes[1].name, 'data-val');
	assert.strictEqual(parsed.attributes[1].value, '{{ $val }}');
	assert.strictEqual(parsed.attributes[2].name, 'data-raw');
	assert.strictEqual(parsed.attributes[2].value, '{!! $raw !!}');
	assert.strictEqual(parsed.attributes[3].name, 'data-twig');
	assert.strictEqual(parsed.attributes[3].value, '{% twig %}');
	assert.strictEqual(parsed.attributes[4].name, 'data-com');
	assert.strictEqual(parsed.attributes[4].value, '{# com #}');
});

test('FSM: Unquoted values with plain text and block-internal quotes', () => {
	const content = '<div data-val=normal data-php=<?= "a" . \'b\' ?> data-blade={{ "c" . \'d\' }} data-raw={!! "e" . \'f\' !!} data-twig={% "g" . \'h\' %}>';
	const parsed = parseTagContent(content);
	assert.strictEqual(parsed.attributes.length, 5);
	assert.strictEqual(parsed.attributes[0].name, 'data-val');
	assert.strictEqual(parsed.attributes[0].value, 'normal');
	assert.strictEqual(parsed.attributes[1].value, '<?= "a" . \'b\' ?>');
	assert.strictEqual(parsed.attributes[2].value, '{{ "c" . \'d\' }}');
	assert.strictEqual(parsed.attributes[3].value, '{!! "e" . \'f\' !!}');
	assert.strictEqual(parsed.attributes[4].value, '{% "g" . \'h\' %}');
});

test('FSM: script and style tag EOF cases', () => {
	const tokensScript = tokenize('<script type="text/javascript"> console.log(1);');
	assert.strictEqual(tokensScript.length, 2);
	assert.strictEqual(tokensScript[0].type, 'TAG');
	assert.strictEqual(tokensScript[1].type, 'TEXT');

	const tokensStyle = tokenize('<style media="all"> body { color: blue; }');
	assert.strictEqual(tokensStyle.length, 2);
	assert.strictEqual(tokensStyle[0].type, 'TAG');
	assert.strictEqual(tokensStyle[1].type, 'TEXT');
});

test('FSM: closing tag check in parser', () => {
	const parsed = parseTagContent('</div>');
	assert.ok(parsed.isClosing);
});

test('FSM: tag parsing loop fallback on invalid attribute name', () => {
	const parsed = parseTagContent('<div "class"="foo">');
	assert.ok(parsed.attributes.length > 0);
});

test('FSM: parseTag direct execution for closing tag', () => {
	const endIdx = parseTag('</div>', 0);
	assert.strictEqual(endIdx, 6);
});

test('Printer: fallback space when spacer is undefined', () => {
	const parsed = {
		name: 'div',
		spacers: [],
		closing: '>',
		isClosing: false
	};
	const sorted = [{ raw: 'class="foo"' }];
	const result = printTag(parsed, sorted);
	assert.strictEqual(result, '<div class="foo">');
});

test('Sorter: same priority bucket sorting', () => {
	const attributes = [
		{ name: 'data-b', value: '2', raw: 'data-b="2"' },
		{ name: 'data-a', value: '1', raw: 'data-a="1"' }
	];
	const sorted = sortAttributes(attributes);
	assert.strictEqual(sorted[0].name, 'data-a');
	assert.strictEqual(sorted[1].name, 'data-b');
});

test('Sorter: stability with duplicate attributes', () => {
	const attributes = [
		{ name: 'class', value: 'b', raw: 'class="b"' },
		{ name: 'class', value: 'a', raw: 'class="a"' },
		{ name: 'custom', value: 'b', raw: 'custom="b"' },
		{ name: 'custom', value: 'a', raw: 'custom="a"' }
	];
	const sorted = sortAttributes(attributes);
	assert.strictEqual(sorted[0].value, 'b');
	assert.strictEqual(sorted[1].value, 'a');
	assert.strictEqual(sorted[2].value, 'b');
	assert.strictEqual(sorted[3].value, 'a');
});

test('Sorter: export coverage check', () => {
	assert.ok(Array.isArray(DEFAULT_ORDER));
});

test('Scanner: shouldIgnore RegExp check', () => {
	assert.ok(shouldIgnore('some/path/to/log.txt', [/\.txt$/]));
});

test('Scanner: handle permission or read errors', () => {
	const originalReaddir = fs.readdirSync;
	const originalStat = fs.statSync;

	fs.readdirSync = () => {
		throw new Error('Read dir error');
	};
	fs.statSync = () => {
		throw new Error('Stat error');
	};

	try {
		// Should execute without crashing
		scanFiles(['some-path'], {}, () => {});
	} finally {
		fs.readdirSync = originalReaddir;
		fs.statSync = originalStat;
	}
});

test('Config: loadConfig syntax error handling', () => {
	const badConfig = path.join(__dirname, 'bad.config.js');
	fs.writeFileSync(badConfig, 'module.exports = { order: ', 'utf8');

	try {
		assert.throws(() => {
			loadConfig(badConfig);
		}, /Failed to parse config file/);
	} finally {
		if (fs.existsSync(badConfig)) {
			fs.unlinkSync(badConfig);
		}
	}
});

test('Config: loadConfig handles configuration with no order list', () => {
	const emptyConfig = path.join(__dirname, 'empty.config.js');
	fs.writeFileSync(emptyConfig, 'module.exports = {};', 'utf8');

	try {
		const config = loadConfig(emptyConfig);
		assert.deepStrictEqual(config, {});
	} finally {
		if (fs.existsSync(emptyConfig)) {
			fs.unlinkSync(emptyConfig);
		}
	}
});
