#!/usr/bin/env node
// Workspace hub: one command and one page for every app under apps/.
// Apps are discovered from the filesystem at request time, so adding a new
// project under apps/ only needs a page refresh — no edits to the hub itself.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { startStaticServer } from '../packages/static-server/src/server.mjs';

const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

const HELP = `Usage: node scripts/hub.mjs [options]

Start one static server that serves every app under apps/ and a single hub page
at /hub/ which switches between all discovered projects.

Options:
  --port <n>     Port to listen on (default: PORT env or 4173)
  --host <addr>  Host to bind (default: 127.0.0.1)
  -h, --help     Show this help
`;

function readJson(file) {
  try {
    return JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch {
    return null;
  }
}

function normalizeEntry(entry) {
  let value = String(entry).trim();
  if (!value.startsWith('/')) value = `/${value}`;
  if (!value.endsWith('/') && !/\.html?$/i.test(value)) value += '/';
  return value;
}

function entryToFile(root, entry) {
  const clean = decodeURIComponent(entry.split(/[?#]/)[0]);
  const target = path.join(root, clean.replace(/^\//, ''));
  return entry.endsWith('/') ? path.join(target, 'index.html') : target;
}

/**
 * Discover browsable apps under <root>/apps.
 * Entry resolution order: package.json `preview.entry` → index.html → pages/index.html.
 */
export function discoverApps(root = REPO_ROOT) {
  const appsDir = path.join(root, 'apps');
  let entries;
  try {
    entries = fs.readdirSync(appsDir, { withFileTypes: true });
  } catch {
    return [];
  }

  const apps = [];
  for (const dirent of entries) {
    if (!dirent.isDirectory() || dirent.name.startsWith('.')) continue;
    const key = dirent.name;
    const appRoot = path.join(appsDir, key);
    const pkg = readJson(path.join(appRoot, 'package.json')) || {};
    const preview = pkg.preview && typeof pkg.preview === 'object' ? pkg.preview : {};

    let entry = preview.entry ? normalizeEntry(preview.entry) : null;
    if (!entry) {
      if (fs.existsSync(path.join(appRoot, 'index.html'))) entry = `/apps/${key}/`;
      else if (fs.existsSync(path.join(appRoot, 'pages', 'index.html'))) entry = `/apps/${key}/pages/`;
    }
    if (!entry) continue;

    apps.push({
      key,
      title: preview.title || pkg.displayName || pkg.title || key,
      description: preview.description || pkg.description || '',
      entry,
      exists: fs.existsSync(entryToFile(root, entry)),
      order: Number.isFinite(preview.order) ? preview.order : 100,
    });
  }

  apps.sort((a, b) => a.order - b.order || a.key.localeCompare(b.key));
  return apps;
}

function publicManifest(root) {
  return {
    apps: discoverApps(root).map(({ key, title, description, entry }) => ({ key, title, description, entry })),
  };
}

export async function startHub({ root = REPO_ROOT, port = 4173, host = '127.0.0.1' } = {}) {
  const server = await startStaticServer({
    root,
    host,
    port,
    entry: '/hub/',
    routes: {
      '/__apps.json': (req, res) => {
        const body = JSON.stringify(publicManifest(root));
        res.writeHead(200, {
          'Content-Type': 'application/json; charset=utf-8',
          'Cache-Control': 'no-store',
        });
        res.end(req.method === 'HEAD' ? undefined : body);
      },
    },
  });
  return server;
}

function parseArgs(argv) {
  const options = {};
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '-h' || arg === '--help') return { help: true };
    if (arg === '--port' || arg === '--host') {
      const value = argv[i + 1];
      if (value === undefined || value.startsWith('--')) throw new Error(`Missing value for ${arg}`);
      options[arg.slice(2)] = value;
      i += 1;
    } else {
      throw new Error(`Unknown argument: ${arg}`);
    }
  }
  return options;
}

async function main() {
  let options;
  try {
    options = parseArgs(process.argv.slice(2));
  } catch (err) {
    console.error(`${err.message}\n\n${HELP}`);
    process.exitCode = 1;
    return;
  }
  if (options.help) {
    console.log(HELP);
    return;
  }

  const port = Number(options.port ?? process.env.PORT) || 4173;
  const host = options.host || '127.0.0.1';
  try {
    await startHub({ port, host });
    console.log(`Fireworks-Galaxies hub running at http://${host}:${port}/`);
    for (const app of discoverApps()) {
      console.log(`  • ${app.title}  ${app.entry}${app.exists ? '' : '  (entry missing)'}`);
    }
  } catch (err) {
    console.error(`Failed to start workspace hub: ${err.message}`);
    process.exitCode = 1;
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main();
}
