#!/usr/bin/env node
/**
 * @file build-bookmarklet.js
 * @description Reads the bookmarklet source, strips comments, minifies,
 *              and writes a copy-pasteable one-liner to bookmarklet/bookmarklet.min.js
 *
 * Usage:  node scripts/build-bookmarklet.js
 */

const fs   = require('fs');
const path = require('path');

const src  = path.resolve(__dirname, '../bookmarklet/bookmarklet.js');
const dest = path.resolve(__dirname, '../bookmarklet/bookmarklet.min.js');

let code = fs.readFileSync(src, 'utf8');

// Strip block comments (not JSDoc metadata)
code = code.replace(/\/\*[\s\S]*?\*\//g, '');
// Strip line comments
code = code.replace(/\/\/.*$/gm, '');
// Collapse whitespace
code = code.replace(/\s+/g, ' ').trim();

// Wrap in javascript: protocol
const bookmarklet = `javascript:${encodeURIComponent(code)}`;

fs.writeFileSync(dest, bookmarklet, 'utf8');
console.log(`✓ Bookmarklet written to ${path.relative(process.cwd(), dest)}`);
console.log(`  Length: ${bookmarklet.length} chars`);
