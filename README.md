# html-attribute-sorter

A production-ready, zero-dependency HTML attribute sorter for PHP projects (PHP 7.x/8.x), HTML, Blade, Twig, and Vue templates.

This formatter **only** reorders HTML tag attributes while preserving everything else exactly as-is (including indentation, line endings, comments, scripting blocks, dynamic expressions, quotes, and attribute values).

## Core Features

- **No HTML/DOM Parser**: Implements a character-by-character state machine tokenizer to robustly parse HTML tags and dynamic blocks.
- **Perfect Preservation**: Everything else is byte-identical: indentation, spaces, tabs, blank lines, line endings, comments, script/style bodies, etc.
- **Dynamic Syntax Support**: Properly handles PHP blocks (`<?php ... ?>`, `<?= ... ?>`), Blade expressions (`{{ ... }}`, `{!! ... !!}`), Twig expressions (`{{ ... }}`, `{% ... %}`), and Vue/custom syntax.
- **Robust Value Parsing**: Does not stop parsing tags if `>` appears inside strings, PHP/Blade/Twig code, or quoted attributes.
- **Preserves Boolean Attributes**: Keeps attributes like `checked`, `disabled`, `required`, `readonly` as-is without adding empty string values.
- **Custom Sort Order**: Supports custom ordering priorities via a `html-attr-sort.config.js` configuration file.
- **Recursive Directory Scan**: Traverses filesystem targets, handles ignored folders (e.g., `node_modules`, `vendor`), and matches multiple extensions.

---

## Installation

To install globally:

```bash
npm install -g .
# Or link it locally during development
npm link
```

---

## CLI Usage

Run the sorter by targeting files or directories:

```bash
# Scan current directory (dry run)
html-attr-sort .

# Format a specific directory and write changes in-place
html-attr-sort src --write

# Format a single file
html-attr-sort index.php --write

# Check if all files in the project are formatted (exits with code 1 if any need formatting)
html-attr-sort . --check

# Print colorized diffs of formatting changes
html-attr-sort src --diff
```

### CLI Options

- `--write`: Write formatting changes back to the files.
- `--check`: Check if files are formatted. Exits with code 1 if any unformatted files are found.
- `--diff`: Print a colorized diff of the formatting changes.
- `--verbose`: Print detailed logs of files processed.
- `--config <path>`: Specify path to configuration file (defaults to `html-attr-sort.config.js` in current working directory).
- `--ignore <pat,...>`: Comma-separated list of ignore patterns (defaults to `node_modules`, `vendor`, `.git`).
- `--ext <exts,...>`: Comma-separated list of file extensions to format (defaults to `html`, `htm`, `php`, `phtml`, `blade.php`, `twig`, `vue`).

---

## Configuration

Support for custom ordering is enabled via `html-attr-sort.config.js` placed in the current directory or specified with `--config`.

Example configuration file:

```javascript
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
```

Any attributes not listed will be sorted alphabetically after the matching list.

---

## Technical Details

### Tokenizer (FSM)

The tokenizer processes the input byte-by-byte tracking nested states using a stack:

1. `NORMAL` - Top-level text stream.
2. `DOUBLE_QUOTE`, `SINGLE_QUOTE`, `BACKTICK` - Inside string literals.
3. `PHP`, `BLADE_RAW`, `DOUBLE_CURLY`, `TWIG_BLOCK`, `TWIG_COMMENT` - Inside templates expressions.

This stack prevents incorrect boundary detection of tags. For example, a `>` character inside:
`<div class="<?= foo("a>b") ?>" data-test="<?= $x ?>">`
will never trigger tag termination because it occurs inside a nested string inside a PHP expression block.

### Sorter

Utilizes a stable sorting algorithm that preserves the original relative position of attributes when they have the same priority level.
Unlisted attributes are sorted alphabetically at the end of the list.

---

## Development and Testing

Run test suite:

```bash
npm test
```

Run linter:

```bash
npm run lint
```

Format code:

```bash
npm run format
```

## License

MIT
