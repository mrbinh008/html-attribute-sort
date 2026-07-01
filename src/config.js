/**
 * @file Configuration loader for html-attribute-sorter.
 * Loads and parses html-attr-sort.config.js.
 */

'use strict';

const path = require('path');
const fs = require('fs');

/**
 * Loads configuration from a given file path or the default location in the current working directory.
 *
 * @param {string} [configPath] Optional custom path to config file.
 * @returns {object|null} The configuration object or null if not found.
 */
function loadConfig(configPath) {
	let resolvedPath = null;

	if (configPath) {
		resolvedPath = path.resolve(configPath);
		if (!fs.existsSync(resolvedPath)) {
			throw new Error(`Config file not found at: ${resolvedPath}`);
		}
	} else {
		const defaultPath = path.join(process.cwd(), 'html-attr-sort.config.js');
		if (fs.existsSync(defaultPath)) {
			resolvedPath = defaultPath;
		}
	}

	if (resolvedPath) {
		try {
			const config = require(resolvedPath);
			if (config && Array.isArray(config.order)) {
				// Convert string-serialized regexes (e.g. "/^data-/") to RegExp objects
				config.order = config.order.map(item => {
					if (typeof item === 'string' && item.startsWith('/') && item.endsWith('/')) {
						try {
							return new RegExp(item.slice(1, -1));
						} catch {
							// Return original string if regex parsing fails
							return item;
						}
					}
					return item;
				});
				return config;
			}
			return config;
		} catch (err) {
			throw new Error(`Failed to parse config file: ${err.message}`);
		}
	}

	return null;
}

module.exports = {
	loadConfig
};
