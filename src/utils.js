/**
 * @file Utility helpers for html-attribute-sorter.
 * Orchestrates the tokenization, parsing, sorting, and printing of template files.
 */

'use strict';

const { tokenize } = require('./tokenizer');
const { parseTagContent } = require('./parser');
const { sortAttributes } = require('./sorter');
const { printTag } = require('./printer');

/**
 * Formats the content of a file by reordering HTML attributes while preserving all other elements.
 *
 * @param {string} content The original file content.
 * @param {Array<string|RegExp>} [order] Sorting order configuration.
 * @returns {string} The formatted file content.
 */
function formatContent(content, order) {
	const tokens = tokenize(content);
	let output = '';

	for (const token of tokens) {
		if (token.type === 'TAG') {
			const parsed = parseTagContent(token.content);
			if (parsed.isClosing) {
				output += token.content;
			} else {
				const sorted = sortAttributes(parsed.attributes, order);
				const printed = printTag(parsed, sorted);
				output += printed;
			}
		} else {
			output += token.content;
		}
	}

	return output;
}

module.exports = {
	formatContent
};
