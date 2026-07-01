/**
 * @file Scanner for html-attribute-sorter.
 * Performs recursive directory traversal with ignore patterns and extension filtering.
 */

'use strict';

const fs = require('fs');
const path = require('path');

/**
 * Checks if a file path matches any ignore patterns.
 *
 * @param {string} filePath The absolute or relative file path.
 * @param {Array<string|RegExp>} ignorePatterns The array of ignore patterns.
 * @returns {boolean} True if the path should be ignored.
 */
function shouldIgnore(filePath, ignorePatterns) {
	const normalized = filePath.replace(/\\/g, '/');
	for (const pattern of ignorePatterns) {
		if (pattern instanceof RegExp) {
			if (pattern.test(normalized)) {
				return true;
			}
		} else if (typeof pattern === 'string') {
			// Match exact folder segment or substring
			if (normalized.split('/').includes(pattern) || normalized.includes(pattern)) {
				return true;
			}
		}
	}
	return false;
}

/**
 * Checks if a file path ends with any of the allowed extensions.
 *
 * @param {string} filePath The file path.
 * @param {Array<string>} extensions The array of allowed extensions.
 * @returns {boolean} True if the extension matches.
 */
function matchesExtension(filePath, extensions) {
	const lower = filePath.toLowerCase();
	for (const ext of extensions) {
		if (lower.endsWith(ext)) {
			return true;
		}
	}
	return false;
}

/**
 * Recursively scans files in target paths and triggers callback on matching files.
 *
 * @param {Array<string>} targets Array of file or directory paths to scan.
 * @param {object} options Options including extensions and ignore patterns.
 * @param {Array<string>} [options.ext] List of extensions.
 * @param {Array<string>} [options.ignore] List of ignore patterns.
 * @param {function(string): void} onFile Callback invoked with the path of each found file.
 */
function scanFiles(targets, options, onFile) {
	const rawExtensions = options.ext || ['blade.php', 'html', 'htm', 'php', 'phtml', 'twig', 'vue'];
	// Normalize extensions to have a leading dot
	const extensions = rawExtensions.map(ext => (ext.startsWith('.') ? ext.toLowerCase() : `.${ext.toLowerCase()}`));

	const ignore = options.ignore || ['node_modules', 'vendor', '.git'];

	const queue = [...targets];

	while (queue.length > 0) {
		const target = queue.shift();
		if (!fs.existsSync(target)) {
			continue;
		}

		try {
			const stat = fs.statSync(target);
			if (stat.isDirectory()) {
				const dirName = path.basename(target);
				if (shouldIgnore(target, ignore) || ignore.includes(dirName)) {
					continue;
				}

				const files = fs.readdirSync(target);
				for (const file of files) {
					queue.push(path.join(target, file));
				}
			} else if (stat.isFile()) {
				if (shouldIgnore(target, ignore)) {
					continue;
				}

				if (matchesExtension(target, extensions)) {
					onFile(target);
				}
			}
		} catch {
			// Fail silently or handle permission errors gracefully
		}
	}
}

module.exports = {
	scanFiles,
	shouldIgnore,
	matchesExtension
};
