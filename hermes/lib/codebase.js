'use strict';

/**
 * Lightweight, dependency-free read-only view of the repository.
 *
 * The Validation Engine reasons about a proposed change partly from what the
 * proposal *declares* and partly from what already exists on disk. This module
 * builds that "what already exists" snapshot. It only READS files — it never
 * writes, deletes, or executes anything.
 */

const fs = require('fs');
const path = require('path');

const DEFAULT_IGNORE = new Set(['.git', 'node_modules', '.DS_Store']);

/**
 * Recursively list repository files (relative POSIX paths), skipping ignored dirs.
 * @param {string} repoRoot absolute path to the repository root
 * @param {Set<string>} [ignore]
 * @returns {string[]}
 */
function listFiles(repoRoot, ignore = DEFAULT_IGNORE) {
  const out = [];
  function walk(dir) {
    let entries;
    try {
      entries = fs.readdirSync(dir, { withFileTypes: true });
    } catch (_) {
      return; // unreadable dir — treat as empty rather than crash
    }
    for (const entry of entries) {
      if (ignore.has(entry.name)) continue;
      const abs = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        walk(abs);
      } else if (entry.isFile()) {
        out.push(path.relative(repoRoot, abs).split(path.sep).join('/'));
      }
    }
  }
  walk(repoRoot);
  return out.sort();
}

/**
 * Build the read-only codebase context handed to every check.
 * @param {string} repoRoot
 */
function buildContext(repoRoot) {
  const root = path.resolve(repoRoot);
  const files = listFiles(root);

  return {
    repoRoot: root,
    files,

    /** True if a repo-relative path already exists on disk. */
    exists(relPath) {
      const norm = String(relPath).split(path.sep).join('/');
      return files.includes(norm);
    },

    /** Read a repo file's text, or null if it cannot be read. */
    read(relPath) {
      try {
        return fs.readFileSync(path.join(root, relPath), 'utf8');
      } catch (_) {
        return null;
      }
    },

    /**
     * Grep every file for a pattern. Returns [{ file, line, text }].
     * Binary/large files are read as utf8; unreadable files are skipped.
     */
    grep(pattern, { flags = 'i', maxMatches = 100 } = {}) {
      const re = pattern instanceof RegExp ? pattern : new RegExp(pattern, flags);
      const matches = [];
      for (const file of files) {
        const content = this.read(file);
        if (content == null) continue;
        const lines = content.split(/\r?\n/);
        for (let i = 0; i < lines.length; i++) {
          if (re.test(lines[i])) {
            matches.push({ file, line: i + 1, text: lines[i].trim().slice(0, 200) });
            if (matches.length >= maxMatches) return matches;
          }
        }
      }
      return matches;
    },
  };
}

module.exports = { buildContext, listFiles };
