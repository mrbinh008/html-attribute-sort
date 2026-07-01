#!/usr/bin/env node

/**
 * @file CLI entry point for html-attribute-sorter.
 * Parses command line arguments, scans files, formats them, and reports diffs/check status.
 */

'use strict';

const fs = require('fs');
const { scanFiles } = require('./scanner');
const { formatContent } = require('./utils');
const { loadConfig } = require('./config');

function printHelp() {
	console.log(`
Usage: html-attr-sort [options] <files/directories...>

Options:
  --write            Write formatting changes back to the files.
  --check            Check if files are formatted. Exits with code 1 if any unformatted files are found.
  --diff             Print a colorized diff of the formatting changes.
  --verbose          Print detailed logs of files processed.
  --config <path>    Specify path to configuration file (html-attr-sort.config.js).
  --ignore <pat,...> Comma-separated list of ignore patterns (default: node_modules,vendor,.git).
  --ext <exts,...>   Comma-separated list of file extensions to format (default: html,htm,php,phtml,blade.php,twig,vue).
  --help, -h         Display this help message.
`);
}

/**
 * Prints a colorized diff between two strings.
 *
 * @param {string} filePath File path being compared.
 * @param {string} original Original content.
 * @param {string} formatted Formatted content.
 */
function printUnifiedDiff(filePath, original, formatted) {
	const origLines = original.split(/\r?\n/);
	const formLines = formatted.split(/\r?\n/);

	console.log(`\x1b[36mDiff in: ${filePath}\x1b[0m`);

	let i = 0;
	let j = 0;

	while (i < origLines.length || j < formLines.length) {
		if (i < origLines.length && j < formLines.length && origLines[i] === formLines[j]) {
			i++;
			j++;
		} else {
			const deleted = [];
			const added = [];

			// Consume differences
			while (i < origLines.length && j < formLines.length && origLines[i] !== formLines[j]) {
				deleted.push(origLines[i]);
				added.push(formLines[j]);
				i++;
				j++;
			}

			if (i < origLines.length && j >= formLines.length) {
				while (i < origLines.length) {
					deleted.push(origLines[i]);
					i++;
				}
			} else if (j < formLines.length && i >= origLines.length) {
				while (j < formLines.length) {
					added.push(formLines[j]);
					j++;
				}
			}

			for (const line of deleted) {
				console.log(`\x1b[31m- ${line}\x1b[0m`);
			}
			for (const line of added) {
				console.log(`\x1b[32m+ ${line}\x1b[0m`);
			}
		}
	}
	console.log('');
}

function main() {
	const args = process.argv.slice(2);

	if (args.includes('--help') || args.includes('-h')) {
		printHelp();
		process.exit(0);
	}

	let write = false;
	let check = false;
	let diff = false;
	let verbose = false;
	let configPath = null;
	let customIgnore = null;
	let customExt = null;
	const targets = [];

	for (let i = 0; i < args.length; i++) {
		const arg = args[i];

		if (arg === '--write') {
			write = true;
		} else if (arg === '--check') {
			check = true;
		} else if (arg === '--diff') {
			diff = true;
		} else if (arg === '--verbose') {
			verbose = true;
		} else if (arg === '--config') {
			configPath = args[++i];
		} else if (arg === '--ignore') {
			const val = args[++i];
			if (val) {
				customIgnore = val.split(',').map(s => s.trim());
			}
		} else if (arg === '--ext') {
			const val = args[++i];
			if (val) {
				customExt = val.split(',').map(s => s.trim());
			}
		} else if (arg.startsWith('-')) {
			console.error(`Error: Unrecognized option ${arg}`);
			printHelp();
			process.exit(1);
		} else {
			targets.push(arg);
		}
	}

	// Default to current directory if no targets specified
	if (targets.length === 0) {
		targets.push('.');
	}

	// Load configuration
	let config = null;
	try {
		config = loadConfig(configPath);
	} catch (err) {
		console.error(err.message);
		process.exit(1);
	}

	const order = config ? config.order : null;

	const scanOptions = {};
	if (customIgnore) {
		scanOptions.ignore = customIgnore;
	}
	if (customExt) {
		scanOptions.ext = customExt;
	}

	let totalFiles = 0;
	let unformattedFiles = 0;

	scanFiles(targets, scanOptions, filePath => {
		totalFiles++;
		try {
			const originalContent = fs.readFileSync(filePath, 'utf8');
			const formattedContent = formatContent(originalContent, order);

			if (originalContent !== formattedContent) {
				unformattedFiles++;

				if (diff) {
					printUnifiedDiff(filePath, originalContent, formattedContent);
				}

				if (write) {
					fs.writeFileSync(filePath, formattedContent, 'utf8');
					if (verbose) {
						console.log(`Formatted: ${filePath}`);
					}
				} else {
					if (verbose || check) {
						console.log(`Needs formatting: ${filePath}`);
					}
				}
			} else {
				if (verbose) {
					console.log(`Already formatted: ${filePath}`);
				}
			}
		} catch (err) {
			console.error(`Error processing ${filePath}: ${err.message}`);
		}
	});

	if (verbose) {
		console.log(`\nProcessed ${totalFiles} file(s).`);
	}

	if (check && unformattedFiles > 0) {
		console.log(`\nCheck failed: ${unformattedFiles} file(s) need formatting.`);
		process.exit(1);
	} else if (check) {
		console.log('\nCheck passed: All files are correctly formatted.');
		process.exit(0);
	}

	if (!write && unformattedFiles > 0) {
		console.log(`\nDry run: ${unformattedFiles} file(s) need formatting. Run with --write to format in-place.`);
	} else if (write && unformattedFiles > 0) {
		console.log(`\nSuccessfully formatted ${unformattedFiles} file(s).`);
	}
}

if (require.main === module) {
	main();
}

module.exports = {
	printUnifiedDiff,
	main
};
