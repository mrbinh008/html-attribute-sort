/**
 * @file Printer for html-attribute-sorter.
 * Reconstructs the HTML tag from its parsed name, sorted attributes, spacers, and closing suffix.
 */

'use strict';

/**
 * Rebuilds the HTML tag string from the parsed tag object and its sorted attributes.
 *
 * @param {object} parsedTag The parsed tag object returned from parseTagContent.
 * @param {Array<object>} sortedAttributes The sorted list of attributes.
 * @returns {string} The reconstructed HTML tag.
 */
function printTag(parsedTag, sortedAttributes) {
	if (parsedTag.isClosing) {
		return parsedTag.closing;
	}

	let result = '<' + parsedTag.name;

	for (let i = 0; i < sortedAttributes.length; i++) {
		const spacer = parsedTag.spacers[i] !== undefined ? parsedTag.spacers[i] : ' ';
		result += spacer + sortedAttributes[i].raw;
	}

	result += parsedTag.closing;
	return result;
}

module.exports = {
	printTag
};
