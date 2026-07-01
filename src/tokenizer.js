/**
 * @file Tokenizer for html-attribute-sorter.
 * Splits a template file into top-level tokens (TAG, TEXT) using a state machine.
 */

'use strict';

/**
 * Parses a single HTML tag from the starting index, tracking nested states
 * (quotes, PHP, Blade, Twig blocks) to avoid stopping at internal '>' characters.
 *
 * @param {string} str The full content string.
 * @param {number} startIndex The index where the tag starts (pointing to '<').
 * @returns {number} The index immediately after the closing '>' of the tag.
 */
function parseTag(str, startIndex) {
	let index = startIndex;
	const stack = [];

	// Skip the opening '<' and the tag name characters
	index++; // skip '<'
	if (str[index] === '/') {
		index++; // skip '/' for closing tag
	}

	while (index < str.length && /[a-zA-Z0-9:-]/.test(str[index])) {
		index++;
	}

	// Consume characters until the tag closes
	while (index < str.length) {
		const char = str[index];
		const top = stack[stack.length - 1];

		if (!top) {
			// Top-level within the tag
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
			if (char === '>') {
				index++;
				break; // End of tag found
			}
			index++;
		} else if (top === 'DOUBLE_QUOTE') {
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
		} else if (top === 'TWIG_BLOCK') {
			if (str.startsWith('%}', index)) {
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
 * Tokenizes the input string into HTML tags and raw text blocks.
 *
 * @param {string} content The HTML/template content to tokenize.
 * @returns {Array<{type: 'TEXT' | 'TAG', content: string}>} Array of tokens.
 */
function tokenize(content) {
	const tokens = [];
	let index = 0;
	let currentTextStart = 0;

	const pushTextToken = endIndex => {
		if (endIndex > currentTextStart) {
			tokens.push({
				type: 'TEXT',
				content: content.slice(currentTextStart, endIndex)
			});
		}
	};

	while (index < content.length) {
		// Let's do it cleanly:
		// If we match comments, DOCTYPEs, PHP blocks, etc., we consume them and push them as TEXT.
		if (content.startsWith('<!--', index)) {
			pushTextToken(index);
			let end = content.indexOf('-->', index + 4);
			if (end === -1) {
				end = content.length;
			} else {
				end += 3;
			}
			tokens.push({
				type: 'TEXT',
				content: content.slice(index, end)
			});
			index = end;
			currentTextStart = index;
			continue;
		}

		if (content.startsWith('<?php', index) || content.startsWith('<?=', index) || content.startsWith('<?', index)) {
			pushTextToken(index);
			let end = content.indexOf('?>', index + 2);
			if (end === -1) {
				end = content.length;
			} else {
				end += 2;
			}
			tokens.push({
				type: 'TEXT',
				content: content.slice(index, end)
			});
			index = end;
			currentTextStart = index;
			continue;
		}

		if (content.startsWith('{!!', index)) {
			pushTextToken(index);
			let end = content.indexOf('!!}', index + 3);
			if (end === -1) {
				end = content.length;
			} else {
				end += 3;
			}
			tokens.push({
				type: 'TEXT',
				content: content.slice(index, end)
			});
			index = end;
			currentTextStart = index;
			continue;
		}

		if (content.startsWith('{{', index)) {
			pushTextToken(index);
			let end = content.indexOf('}}', index + 2);
			if (end === -1) {
				end = content.length;
			} else {
				end += 2;
			}
			tokens.push({
				type: 'TEXT',
				content: content.slice(index, end)
			});
			index = end;
			currentTextStart = index;
			continue;
		}

		if (content.startsWith('{%', index)) {
			pushTextToken(index);
			let end = content.indexOf('%}', index + 2);
			if (end === -1) {
				end = content.length;
			} else {
				end += 2;
			}
			tokens.push({
				type: 'TEXT',
				content: content.slice(index, end)
			});
			index = end;
			currentTextStart = index;
			continue;
		}

		if (content.startsWith('{#', index)) {
			pushTextToken(index);
			let end = content.indexOf('#}', index + 2);
			if (end === -1) {
				end = content.length;
			} else {
				end += 2;
			}
			tokens.push({
				type: 'TEXT',
				content: content.slice(index, end)
			});
			index = end;
			currentTextStart = index;
			continue;
		}

		if (content.startsWith('<!', index)) {
			pushTextToken(index);
			let end = content.indexOf('>', index + 2);
			if (end === -1) {
				end = content.length;
			} else {
				end += 1;
			}
			tokens.push({
				type: 'TEXT',
				content: content.slice(index, end)
			});
			index = end;
			currentTextStart = index;
			continue;
		}

		// Tag closing
		if (content.startsWith('</', index)) {
			pushTextToken(index);
			let end = content.indexOf('>', index + 2);
			if (end === -1) {
				end = content.length;
			} else {
				end += 1;
			}
			tokens.push({
				type: 'TAG',
				content: content.slice(index, end)
			});
			index = end;
			currentTextStart = index;
			continue;
		}

		// Tag opening
		if (content[index] === '<' && /[a-zA-Z]/.test(content[index + 1] || '')) {
			pushTextToken(index);
			const end = parseTag(content, index);
			const tagContent = content.slice(index, end);
			if (tagContent.endsWith('>')) {
				tokens.push({
					type: 'TAG',
					content: tagContent
				});
			} else {
				tokens.push({
					type: 'TEXT',
					content: tagContent
				});
			}

			index = end;
			currentTextStart = index;

			// Handle script or style tags: consume contents raw until closing tag
			const lowerTag = tagContent.toLowerCase();
			if (lowerTag.startsWith('<script') && !lowerTag.endsWith('/>')) {
				// Find closing </script>
				let scriptEndIdx = content.indexOf('</script>', index);
				if (scriptEndIdx === -1) {
					scriptEndIdx = content.indexOf('</SCRIPT>', index);
				}
				// Case insensitive script check
				if (scriptEndIdx === -1) {
					// Fallback to regex or manual search
					const match = content.slice(index).match(/<\/script>/i);
					if (match) {
						scriptEndIdx = index + match.index;
					}
				}

				if (scriptEndIdx !== -1) {
					pushTextToken(scriptEndIdx);
					index = scriptEndIdx;
					currentTextStart = index;
				} else {
					pushTextToken(content.length);
					index = content.length;
					currentTextStart = index;
				}
			} else if (lowerTag.startsWith('<style') && !lowerTag.endsWith('/>')) {
				// Find closing </style>
				let styleEndIdx = content.indexOf('</style>', index);
				if (styleEndIdx === -1) {
					styleEndIdx = content.indexOf('</STYLE>', index);
				}
				if (styleEndIdx === -1) {
					const match = content.slice(index).match(/<\/style>/i);
					if (match) {
						styleEndIdx = index + match.index;
					}
				}

				if (styleEndIdx !== -1) {
					pushTextToken(styleEndIdx);
					index = styleEndIdx;
					currentTextStart = index;
				} else {
					pushTextToken(content.length);
					index = content.length;
					currentTextStart = index;
				}
			}
			continue;
		}

		// Just text
		index++;
	}

	pushTextToken(index);
	return tokens;
}

module.exports = {
	tokenize,
	parseTag
};
