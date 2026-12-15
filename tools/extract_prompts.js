#!/usr/bin/env node
/* 从 docs/art/fx15-prompts.md 提取 16 段 PROMPT 到 assets/_gen/_prompts.json（核账用） */
'use strict';
const fs = require('fs');
const path = require('path');
const ROOT = path.dirname(__dirname);
const src = fs.readFileSync(path.join(ROOT, 'docs/art/fx15-prompts.md'), 'utf8');
const out = {};
src.split(/^### /m).slice(1).forEach(block => {
  const id = block.split('\n')[0].trim();
  const m = block.match(/^PROMPT:[ \t]*(.+)$/m);
  if (id && m) out[id] = m[1].trim();
});
fs.writeFileSync(path.join(ROOT, 'assets/_gen/_prompts.json'), JSON.stringify(out, null, 2), 'utf8');
const ids = Object.keys(out);
console.log('extracted', ids.length, 'ids:', ids.join(','));
const anchor = 'Japanese semi-realistic gouache illustration, soft painterly shading, clean linework, warm soft lighting, upper-body portrait, plain warm off-white background';
const missing = ids.filter(k => out[k].indexOf(anchor) !== 0);
console.log('anchorMismatch', missing.length, missing.join(','));
