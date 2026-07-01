/**
 * @file Test suite for html-attribute-sorter.
 * Uses the Node.js built-in test runner and assert module.
 */

'use strict';

const test = require('node:test');
const assert = require('node:assert');
const { formatContent } = require('../src/utils');
const { tokenize } = require('../src/tokenizer');
const { parseTagContent } = require('../src/parser');
const { sortAttributes } = require('../src/sorter');

test('Tokenizer should split content correctly', () => {
	const content = '<div class="foo">hello</div><!-- comment -->';
	const tokens = tokenize(content);
	assert.strictEqual(tokens.length, 4);
	assert.strictEqual(tokens[0].type, 'TAG');
	assert.strictEqual(tokens[0].content, '<div class="foo">');
	assert.strictEqual(tokens[1].type, 'TEXT');
	assert.strictEqual(tokens[1].content, 'hello');
	assert.strictEqual(tokens[2].type, 'TAG');
	assert.strictEqual(tokens[2].content, '</div>');
	assert.strictEqual(tokens[3].type, 'TEXT');
	assert.strictEqual(tokens[3].content, '<!-- comment -->');
});

test('Parser should parse standard attributes', () => {
	const parsed = parseTagContent('<input type="text" id="username" required>');
	assert.strictEqual(parsed.name, 'input');
	assert.strictEqual(parsed.attributes.length, 3);
	assert.strictEqual(parsed.attributes[0].name, 'type');
	assert.strictEqual(parsed.attributes[0].value, '"text"');
	assert.strictEqual(parsed.attributes[1].name, 'id');
	assert.strictEqual(parsed.attributes[1].value, '"username"');
	assert.strictEqual(parsed.attributes[2].name, 'required');
	assert.strictEqual(parsed.attributes[2].value, null);
	assert.strictEqual(parsed.closing, '>');
});

test('Sorter should sort standard attributes correctly', () => {
	const attributes = [
		{ name: 'required', value: null, raw: 'required' },
		{ name: 'class', value: '"form"', raw: 'class="form"' },
		{ name: 'id', value: '"username"', raw: 'id="username"' }
	];
	const sorted = sortAttributes(attributes);
	assert.strictEqual(sorted[0].name, 'id');
	assert.strictEqual(sorted[1].name, 'class');
	assert.strictEqual(sorted[2].name, 'required');
});

test('Formatter should sort standard HTML attributes', () => {
	const input = '<input required data-id="1" class="form" id="username" type="text" aria-label="User">';
	const expected = '<input id="username" class="form" type="text" required aria-label="User" data-id="1">';
	assert.strictEqual(formatContent(input), expected);
});

test('Formatter should preserve multiline layout and indentation', () => {
	const input = `<input
        data-id="1"
        class="a"
        id="b"
>`;
	const expected = `<input
        id="b"
        class="a"
        data-id="1"
>`;
	assert.strictEqual(formatContent(input), expected);
});

test('Formatter should preserve single-line layout', () => {
	const input = '<input data-id="1" class="a" id="b">';
	const expected = '<input id="b" class="a" data-id="1">';
	assert.strictEqual(formatContent(input), expected);
});

test('Formatter should preserve boolean attributes as-is', () => {
	const input = '<input type="checkbox" checked disabled id="check">';
	const expected = '<input id="check" type="checkbox" checked disabled>';
	assert.strictEqual(formatContent(input), expected);
});

test('Formatter should parse PHP inside attributes and tags correctly', () => {
	const input = '<div class="<?= $class ?>" data-test="<?= $x ?>" id="main">';
	const expected = '<div id="main" class="<?= $class ?>" data-test="<?= $x ?>">';
	assert.strictEqual(formatContent(input), expected);
});

test('Formatter should handle PHP block as standalone attribute without modifications', () => {
	const input = '<div class="bar" <?= $attrs ?> id="foo">';
	const expected = '<div id="foo" class="bar" <?= $attrs ?>>';
	assert.strictEqual(formatContent(input), expected);
});

test('Formatter should handle Twig or Blade expression with internal > operator', () => {
	const input = '<div class="{{ a > b ? \'yes\' : \'no\' }}" id="my-id">';
	const expected = '<div id="my-id" class="{{ a > b ? \'yes\' : \'no\' }}">';
	assert.strictEqual(formatContent(input), expected);
});

test('Formatter should handle nested quotes and escaped quotes in values', () => {
	const input = '<div class="foo" data-text="hello \\"world\\"" id="id">';
	const expected = '<div id="id" class="foo" data-text="hello \\"world\\"\">';
	assert.strictEqual(formatContent(input), expected);
});

test('Formatter should preserve script and style tag contents and sort opening attributes', () => {
	const input = `<style media="screen" type="text/css">
body { color: red; }
</style>
<script async type="text/javascript" src="app.js">
console.log("hello > world");
</script>`;

	const expected = `<style type="text/css" media="screen">
body { color: red; }
</style>
<script src="app.js" type="text/javascript" async>
console.log("hello > world");
</script>`;

	assert.strictEqual(formatContent(input), expected);
});

test('Formatter should handle Vue template binding syntax', () => {
	const input = '<div @click="handler" :class="activeClass" id="vue-app">';
	const expected = '<div id="vue-app" :class="activeClass" @click="handler">';
	assert.strictEqual(formatContent(input), expected);
});

test('Formatter should not crash on malformed tags', () => {
	const input = '<div class="foo" id="bar"';
	// Should remain as-is since tag did not close
	assert.strictEqual(formatContent(input), input);
});

test('Formatter should correctly sort unknown attributes alphabetically at the end', () => {
	const input = '<div custom-b="2" custom-a="1" id="test">';
	const expected = '<div id="test" custom-a="1" custom-b="2">';
	assert.strictEqual(formatContent(input), expected);
});

test('Formatter should ignore HTML comments', () => {
	const input = '<!-- <div class="foo" id="bar"> -->';
	assert.strictEqual(formatContent(input), input);
});
