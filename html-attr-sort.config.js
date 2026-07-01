/**
 * Example configuration file for html-attribute-sorter.
 * Save this as html-attr-sort.config.js in your project root.
 */

'use strict';

module.exports = {
	order: [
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
	]
};
