/**
 * @file Sorter for html-attribute-sorter.
 * Sorts parsed tag attributes according to standard or custom priorities.
 */

'use strict';

const DEFAULT_ORDER = [
	'id',
	'class',
	'style',
	'href',
	'target',
	'src',
	'alt',
	'width',
	'height',
	'loading',
	'action',
	'method',
	'type',
	'name',
	'value',
	'for',
	'form',
	'checked',
	'disabled',
	'multiple',
	'pattern',
	'placeholder',
	'readonly',
	'required',
	'title',
	'role',
	/^aria-/,
	/^data-/,
	/^item/
];

/**
 * Returns the priority index of an attribute name based on the sorting rules.
 *
 * @param {string} name Attribute name.
 * @param {Array<string|RegExp>} order Sorting rules.
 * @returns {number} The 0-based priority index, or -1 if not matched.
 */
function getPriority(name, order) {
	const normalized = name.toLowerCase();
	for (let i = 0; i < order.length; i++) {
		const rule = order[i];
		if (rule instanceof RegExp) {
			if (rule.test(normalized)) {
				return i;
			}
		} else if (typeof rule === 'string') {
			if (rule.toLowerCase() === normalized) {
				return i;
			}
		}
	}
	return -1;
}

/**
 * Performs a stable sort on a tag's attributes list according to custom or default sorting rules.
 *
 * @param {Array<object>} attributes Array of attribute objects.
 * @param {Array<string|RegExp>} [customOrder] Custom sorting order list.
 * @returns {Array<object>} Sorted attributes.
 */
function sortAttributes(attributes, customOrder) {
	const order = customOrder || DEFAULT_ORDER;

	// Map attributes with their original index to guarantee a stable sort
	const mapped = attributes.map((attr, index) => ({ attr, index }));

	mapped.sort((a, b) => {
		const pA = getPriority(a.attr.name, order);
		const pB = getPriority(b.attr.name, order);

		// Both attributes are matched in priority list
		if (pA !== -1 && pB !== -1) {
			if (pA !== pB) {
				return pA - pB;
			}
			// Same priority bucket (e.g. both are data-*). Sort alphabetically.
			const nameA = a.attr.name.toLowerCase();
			const nameB = b.attr.name.toLowerCase();
			if (nameA < nameB) {
				return -1;
			}
			if (nameA > nameB) {
				return 1;
			}
			// Guarantee stability
			return a.index - b.index;
		}

		// Only one is matched
		if (pA !== -1) {
			return -1;
		}
		if (pB !== -1) {
			return 1;
		}

		// Both are unknown, sort alphabetically
		const nameA = a.attr.name.toLowerCase();
		const nameB = b.attr.name.toLowerCase();
		if (nameA < nameB) {
			return -1;
		}
		if (nameA > nameB) {
			return 1;
		}

		// Guarantee stability
		return a.index - b.index;
	});

	return mapped.map(item => item.attr);
}

module.exports = {
	sortAttributes,
	DEFAULT_ORDER
};
