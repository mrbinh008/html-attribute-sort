/**
 * @file Tag parser for html-attribute-sorter.
 * Parses a tag token into tag name, list of attributes, separators, and closing suffix.
 */

'use strict';

/**
 * Consumes a quoted string starting from quoteChar, handling escapes and nested blocks.
 *
 * @param {string} str The tag content.
 * @param {number} startIndex The index of the opening quote.
 * @param {string} quoteChar The quote character ('"', "'", or '`').
 * @returns {number} The index immediately after the closing quote.
 */
function consumeQuotedString(str, startIndex, quoteChar) {
	let index = startIndex;
	const stack = [quoteChar === '"' ? 'DOUBLE_QUOTE' : quoteChar === "'" ? 'SINGLE_QUOTE' : 'BACKTICK'];
	index++; // Skip opening quote

	while (index < str.length && stack.length > 0) {
		const char = str[index];
		const top = stack[stack.length - 1];

		if (top === 'DOUBLE_QUOTE') {
			if (str.startsWith('\\\\', index) || str.startsWith('\\"', index)) {
				index += 2;
				continue;
			}
			if (str.startsWith('<?php', index) || str.startsWith('<?=', index) || str.startsWith('<?', index)) {
				const isPhpLong = str.startsWith('<?php', index);
				const isPhpVal = str.startsWith('<?=', index);
				stack.push('PHP');
				index += isPhpLong ? 5 : isPhpVal ? 3 : 2;
				continue;
			}
			if (str.startsWith('{!!', index)) {
				stack.push('BLADE_RAW');
				index += 3;
				continue;
			}
			if (str.startsWith('{{', index)) {
				stack.push('DOUBLE_CURLY');
				index += 2;
				continue;
			}
			if (char === '"') {
				stack.pop();
				index++;
				continue;
			}
			index++;
		} else if (top === 'SINGLE_QUOTE') {
			if (str.startsWith('\\\\', index) || str.startsWith("\\'", index)) {
				index += 2;
				continue;
			}
			if (str.startsWith('<?php', index) || str.startsWith('<?=', index) || str.startsWith('<?', index)) {
				const isPhpLong = str.startsWith('<?php', index);
				const isPhpVal = str.startsWith('<?=', index);
				stack.push('PHP');
				index += isPhpLong ? 5 : isPhpVal ? 3 : 2;
				continue;
			}
			if (str.startsWith('{!!', index)) {
				stack.push('BLADE_RAW');
				index += 3;
				continue;
			}
			if (str.startsWith('{{', index)) {
				stack.push('DOUBLE_CURLY');
				index += 2;
				continue;
			}
			if (char === "'") {
				stack.pop();
				index++;
				continue;
			}
			index++;
		} else if (top === 'BACKTICK') {
			if (str.startsWith('\\\\', index) || str.startsWith('\\`', index)) {
				index += 2;
				continue;
			}
			if (str.startsWith('<?php', index) || str.startsWith('<?=', index) || str.startsWith('<?', index)) {
				const isPhpLong = str.startsWith('<?php', index);
				const isPhpVal = str.startsWith('<?=', index);
				stack.push('PHP');
				index += isPhpLong ? 5 : isPhpVal ? 3 : 2;
				continue;
			}
			if (str.startsWith('{!!', index)) {
				stack.push('BLADE_RAW');
				index += 3;
				continue;
			}
			if (str.startsWith('{{', index)) {
				stack.push('DOUBLE_CURLY');
				index += 2;
				continue;
			}
			if (char === '`') {
				stack.pop();
				index++;
				continue;
			}
			index++;
		} else if (top === 'PHP') {
			if (str.startsWith('?>', index)) {
				stack.pop();
				index += 2;
				continue;
			}
			if (char === '"') {
				stack.push('DOUBLE_QUOTE');
				index++;
				continue;
			}
			if (char === "'") {
				stack.push('SINGLE_QUOTE');
				index++;
				continue;
			}
			if (char === '`') {
				stack.push('BACKTICK');
				index++;
				continue;
			}
			index++;
		} else if (top === 'BLADE_RAW') {
			if (str.startsWith('!!}', index)) {
				stack.pop();
				index += 3;
				continue;
			}
			if (char === '"') {
				stack.push('DOUBLE_QUOTE');
				index++;
				continue;
			}
			if (char === "'") {
				stack.push('SINGLE_QUOTE');
				index++;
				continue;
			}
			index++;
		} else if (top === 'DOUBLE_CURLY') {
			if (str.startsWith('}}', index)) {
				stack.pop();
				index += 2;
				continue;
			}
			if (char === '"') {
				stack.push('DOUBLE_QUOTE');
				index++;
				continue;
			}
			if (char === "'") {
				stack.push('SINGLE_QUOTE');
				index++;
				continue;
			}
			index++;
		}
	}
	return index;
}

/**
 * Consumes an unquoted attribute value, ending on space, '>' or '/' outside of blocks.
 *
 * @param {string} str The tag content.
 * @param {number} startIndex The index to start.
 * @returns {number} The index immediately after the value.
 */
function consumeUnquotedValue(str, startIndex) {
	let index = startIndex;
	const stack = [];
	while (index < str.length) {
		const char = str[index];
		const top = stack[stack.length - 1];

		if (!top) {
			if (str.startsWith('<?php', index) || str.startsWith('<?=', index) || str.startsWith('<?', index)) {
				const isPhpLong = str.startsWith('<?php', index);
				const isPhpVal = str.startsWith('<?=', index);
				stack.push('PHP');
				index += isPhpLong ? 5 : isPhpVal ? 3 : 2;
				continue;
			}
			if (str.startsWith('{!!', index)) {
				stack.push('BLADE_RAW');
				index += 3;
				continue;
			}
			if (str.startsWith('{{', index)) {
				stack.push('DOUBLE_CURLY');
				index += 2;
				continue;
			}
			if (str.startsWith('{%', index)) {
				stack.push('TWIG_BLOCK');
				index += 2;
				continue;
			}
			if (str.startsWith('{#', index)) {
				stack.push('TWIG_COMMENT');
				index += 2;
				continue;
			}

			if (/\s/.test(char) || char === '>' || char === '/') {
				break;
			}
			index++;
		} else {
			if (top === 'PHP') {
				if (str.startsWith('?>', index)) {
					stack.pop();
					index += 2;
					continue;
				}
				if (char === '"') {
					stack.push('DOUBLE_QUOTE');
					index++;
					continue;
				}
				if (char === "'") {
					stack.push('SINGLE_QUOTE');
					index++;
					continue;
				}
				index++;
			} else if (top === 'DOUBLE_QUOTE') {
				if (str.startsWith('\\\\', index) || str.startsWith('\\"', index)) {
					index += 2;
					continue;
				}
				if (char === '"') {
					stack.pop();
					index++;
					continue;
				}
				index++;
			} else if (top === 'SINGLE_QUOTE') {
				if (str.startsWith('\\\\', index) || str.startsWith("\\'", index)) {
					index += 2;
					continue;
				}
				if (char === "'") {
					stack.pop();
					index++;
					continue;
				}
				index++;
			} else if (top === 'BLADE_RAW') {
				if (str.startsWith('!!}', index)) {
					stack.pop();
					index += 3;
					continue;
				}
				index++;
			} else if (top === 'DOUBLE_CURLY') {
				if (str.startsWith('}}', index)) {
					stack.pop();
					index += 2;
					continue;
				}
				index++;
			} else if (top === 'TWIG_BLOCK') {
				if (str.startsWith('%}', index)) {
					stack.pop();
					index += 2;
					continue;
				}
				index++;
			} else if (top === 'TWIG_COMMENT') {
				if (str.startsWith('#}', index)) {
					stack.pop();
					index += 2;
					continue;
				}
				index++;
			}
		}
	}
	return index;
}

/**
 * Consumes a dynamic block (PHP, Blade, Twig) at the top-level of a tag.
 *
 * @param {string} str The tag content.
 * @param {number} startIndex The index to start.
 * @returns {number} The index immediately after the block.
 */
function consumeDynamicBlock(str, startIndex) {
	let index = startIndex;
	const stack = [];

	if (str.startsWith('<?php', index)) {
		stack.push('PHP');
		index += 5;
	} else if (str.startsWith('<?=', index)) {
		stack.push('PHP');
		index += 3;
	} else if (str.startsWith('<?', index)) {
		stack.push('PHP');
		index += 2;
	} else if (str.startsWith('{!!', index)) {
		stack.push('BLADE_RAW');
		index += 3;
	} else if (str.startsWith('{{', index)) {
		stack.push('DOUBLE_CURLY');
		index += 2;
	} else if (str.startsWith('{%', index)) {
		stack.push('TWIG_BLOCK');
		index += 2;
	} else if (str.startsWith('{#', index)) {
		stack.push('TWIG_COMMENT');
		index += 2;
	} else {
		return startIndex;
	}

	while (index < str.length && stack.length > 0) {
		const char = str[index];
		const top = stack[stack.length - 1];

		if (top === 'PHP') {
			if (str.startsWith('?>', index)) {
				stack.pop();
				index += 2;
				continue;
			}
			if (char === '"') {
				stack.push('DOUBLE_QUOTE');
				index++;
				continue;
			}
			if (char === "'") {
				stack.push('SINGLE_QUOTE');
				index++;
				continue;
			}
			index++;
		} else if (top === 'DOUBLE_QUOTE') {
			if (str.startsWith('\\\\', index) || str.startsWith('\\"', index)) {
				index += 2;
				continue;
			}
			if (char === '"') {
				stack.pop();
				index++;
				continue;
			}
			index++;
		} else if (top === 'SINGLE_QUOTE') {
			if (str.startsWith('\\\\', index) || str.startsWith("\\'", index)) {
				index += 2;
				continue;
			}
			if (char === "'") {
				stack.pop();
				index++;
				continue;
			}
			index++;
		} else if (top === 'BLADE_RAW') {
			if (str.startsWith('!!}', index)) {
				stack.pop();
				index += 3;
				continue;
			}
			index++;
		} else if (top === 'DOUBLE_CURLY') {
			if (str.startsWith('}}', index)) {
				stack.pop();
				index += 2;
				continue;
			}
			index++;
		} else if (top === 'TWIG_BLOCK') {
			if (str.startsWith('%}', index)) {
				stack.pop();
				index += 2;
				continue;
			}
			index++;
		} else if (top === 'TWIG_COMMENT') {
			if (str.startsWith('#}', index)) {
				stack.pop();
				index += 2;
				continue;
			}
			index++;
		}
	}
	return index;
}

/**
 * Parses tag content into an object representing tag name, attributes, spacers, and closing structure.
 *
 * @param {string} tagContent The raw tag content starting with '<'.
 * @returns {object} The parsed tag metadata.
 */
function parseTagContent(tagContent) {
	if (tagContent.startsWith('</')) {
		return {
			name: '',
			attributes: [],
			spacers: [],
			closing: tagContent,
			isClosing: true
		};
	}

	let index = 0;
	index++; // Skip '<'

	// Extract tag name
	const nameStart = index;
	while (index < tagContent.length && /[a-zA-Z0-9:-]/.test(tagContent[index])) {
		index++;
	}
	const name = tagContent.slice(nameStart, index);

	const attributes = [];
	const spacers = [];
	let closing = '';

	while (index < tagContent.length) {
		const spaceStart = index;
		while (index < tagContent.length && /\s/.test(tagContent[index])) {
			index++;
		}
		const spacer = tagContent.slice(spaceStart, index);

		if (index >= tagContent.length) {
			closing = spacer;
			break;
		}

		if (tagContent.startsWith('/>', index)) {
			closing = spacer + '/>';
			index += 2;
			break;
		}

		if (tagContent[index] === '>') {
			closing = spacer + '>';
			index++;
			break;
		}

		spacers.push(spacer);

		const attrStart = index;

		// Check for dynamic attribute block
		const dynamicEnd = consumeDynamicBlock(tagContent, index);
		if (dynamicEnd > index) {
			const raw = tagContent.slice(attrStart, dynamicEnd);
			attributes.push({
				name: raw,
				value: null,
				raw: raw,
				isDynamic: true
			});
			index = dynamicEnd;
			continue;
		}

		// Standard attribute name
		const nameStartIdx = index;
		while (index < tagContent.length) {
			const char = tagContent[index];
			if (
				/\s/.test(char) ||
				char === '=' ||
				char === '>' ||
				char === '/' ||
				char === '"' ||
				char === "'" ||
				char === '`'
			) {
				break;
			}
			if (
				tagContent.startsWith('<?', index) ||
				tagContent.startsWith('{{', index) ||
				tagContent.startsWith('{%', index) ||
				tagContent.startsWith('{#', index) ||
				tagContent.startsWith('{!!', index)
			) {
				break;
			}
			index++;
		}

		const attrName = tagContent.slice(nameStartIdx, index);

		// Prevent infinite loops on invalid syntax
		if (index === attrStart && attrName === '') {
			index++;
			continue;
		}

		const equalSpaceStart = index;
		while (index < tagContent.length && /\s/.test(tagContent[index])) {
			index++;
		}

		if (tagContent[index] === '=') {
			index++; // Consume '='
			while (index < tagContent.length && /\s/.test(tagContent[index])) {
				index++;
			}

			const valStart = index;
			const nextChar = tagContent[index];
			if (nextChar === '"' || nextChar === "'" || nextChar === '`') {
				index = consumeQuotedString(tagContent, index, nextChar);
			} else {
				index = consumeUnquotedValue(tagContent, index);
			}

			const attrValue = tagContent.slice(valStart, index);
			const raw = tagContent.slice(attrStart, index);

			attributes.push({
				name: attrName,
				value: attrValue,
				raw: raw,
				isDynamic: false
			});
		} else {
			// Boolean or standalone attribute without '='
			index = equalSpaceStart;
			const raw = tagContent.slice(attrStart, index);
			attributes.push({
				name: attrName,
				value: null,
				raw: raw,
				isDynamic: false
			});
		}
	}

	return {
		name,
		attributes,
		spacers,
		closing,
		isClosing: false
	};
}

module.exports = {
	parseTagContent,
	consumeQuotedString,
	consumeUnquotedValue,
	consumeDynamicBlock
};
