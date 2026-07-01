# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [1.0.0] - 2026-06-30

### Added

- Character-by-character finite state machine tokenizer and tag parser.
- Stable sorting function for HTML tag attributes based on configurable priorities.
- Formatting preservation logic supporting indentation, line endings, PHP, Blade, Twig, and Vue.
- Scanner supporting recursive directory traversal with ignore lists and custom extensions.
- Zero-dependency CLI supporting `--write`, `--check`, `--diff`, `--verbose`, `--config`, `--ignore`, and `--ext`.
- Example configuration file `html-attr-sort.config.js`.
- Testing suite using Node.js built-in test runner.
- Standard project files (MIT LICENSE, Prettier, ESLint configuration).
