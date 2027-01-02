#!/usr/bin/env node
// Zero-dependency sanity checks for the workspace:
// 1) JS syntax via `node --check`
// 2) relative ES module imports resolve to real files
// 3) HTML src/href, import maps and scene-page references resolve to real files
import { readdirSync, statSync, readFileSync, existsSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { discoverApps } from './hub.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const SKIP = new Set(['node_modules', '.git', '.workbuddy', 'docs', 'dist']);
const JS_EXT = /\.(?:js|mjs)$/;
const jsFiles = [];
const htmlFiles = [];

function walk(dir) {
  for (const entry of readdirSync(dir).sort()) {
    if (SKIP.has(entry)) continue;
    const full = join(dir, entry);
    if (statSync(full).isDirectory()) walk(full);
    else if (JS_EXT.test(entry)) jsFiles.push(full);
    else if (entry.endsWith('.html')) htmlFiles.push(full);
  }
}

for (const base of ['apps', 'packages', 'scripts', 'hub']) walk(join(root, base));

const errors = [];
const report = (file, message) => errors.push(`${relative(root, file)}: ${message}`);

function stripQuery(target) {
  return target.split(/[?#]/)[0];
}

function isExternal(target) {
  return /^(?:[a-z]+:|\/\/|#)/i.test(target);
}

function checkRelativeFile(fromFile, target, label) {
  const full = join(dirname(fromFile), stripQuery(target));
  if (!existsSync(full) || !statSync(full).isFile()) {
    report(fromFile, `${label} "${target}" does not exist`);
  }
}

// --- JS: syntax + relative imports ------------------------------------------
const IMPORT_RE = /(?:import\s+(?:[\w*{}\s,$]+\s+from\s+)?|export\s+[\w*{}\s,$]+\s+from\s+)['"](\.{1,2}\/[^'"]+)['"]/g;

for (const file of jsFiles) {
  const res = spawnSync(process.execPath, ['--check', file], { encoding: 'utf8' });
  if (res.status !== 0) {
    errors.push(`${relative(root, file)}: syntax error\n${res.stderr.trim()}`);
    continue;
  }
  const source = readFileSync(file, 'utf8');
  for (const match of source.matchAll(IMPORT_RE)) {
    checkRelativeFile(file, match[1], 'import');
  }
}

// --- HTML: local assets, import maps, scene-page table ----------------------
const REF_RE = /\b(?:src|href)\s*=\s*["']([^"']+)["']/g;
const IMPORTMAP_RE = /<script[^>]*type=["']importmap["'][^>]*>([\s\S]*?)<\/script>/g;
const SCENE_REF_RE = /\bsrc:\s*["'](\.\/[^"']+\.html)["']/g;

for (const file of htmlFiles) {
  const source = readFileSync(file, 'utf8');

  for (const match of source.matchAll(REF_RE)) {
    const target = match[1];
    if (isExternal(target)) continue;
    checkRelativeFile(file, target, 'asset');
  }

  for (const match of source.matchAll(IMPORTMAP_RE)) {
    let map;
    try {
      map = JSON.parse(match[1]);
    } catch (err) {
      report(file, `importmap is not valid JSON (${err.message})`);
      continue;
    }
    for (const [name, target] of Object.entries(map.imports || {})) {
      if (isExternal(target)) continue;
      const full = join(dirname(file), target);
      if (!existsSync(full)) {
        report(file, `importmap entry "${name}" -> "${target}" does not exist`);
      } else if (name.endsWith('/') && !statSync(full).isDirectory()) {
        report(file, `importmap prefix "${name}" must point to a directory`);
      } else if (!name.endsWith('/') && !statSync(full).isFile()) {
        report(file, `importmap entry "${name}" must point to a file`);
      }
    }
  }

  for (const match of source.matchAll(SCENE_REF_RE)) {
    checkRelativeFile(file, match[1], 'scene page');
  }
}

// --- apps: every app folder must be reachable from the workspace hub --------
const discovered = discoverApps(root);
for (const app of discovered) {
  if (!app.exists) {
    report(join(root, 'apps', app.key, 'package.json'), `preview entry "${app.entry}" does not resolve to a file`);
  }
}
const appDirs = readdirSync(join(root, 'apps'), { withFileTypes: true })
  .filter(d => d.isDirectory() && !d.name.startsWith('.'))
  .map(d => d.name)
  .sort();
const reachable = new Set(discovered.map(app => app.key));
for (const dir of appDirs) {
  if (!reachable.has(dir)) {
    report(join(root, 'apps', dir), 'not reachable from the workspace hub (add package.json preview.entry, index.html or pages/index.html)');
  }
}

if (errors.length) {
  for (const line of errors) console.error(`✗ ${line}`);
  console.error(`\n${errors.length} problem${errors.length === 1 ? '' : 's'} found`);
  process.exit(1);
}

console.log(`Checks OK · ${jsFiles.length} JS modules · ${htmlFiles.length} HTML pages`);
