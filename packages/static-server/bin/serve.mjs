#!/usr/bin/env node
import { startStaticServer } from '../src/server.mjs';

const HELP = `Usage: fireworks-serve [root] [options]

Options:
  --root <dir>    Directory to serve (default: current working directory)
  --entry <path>  Redirect / and /index.html to this path (e.g. /apps/christmas-tree/)
  --port <n>      Port to listen on (default: PORT env or 4173)
  --host <addr>   Host to bind (default: 127.0.0.1)
  -h, --help      Show this help
`;

function parseArgs(argv) {
  const options = { root: undefined, entry: null, port: undefined, host: undefined };
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '-h' || arg === '--help') return { help: true };
    if (arg === '--root' || arg === '--entry' || arg === '--port' || arg === '--host') {
      const value = argv[i + 1];
      if (value === undefined || value.startsWith('--')) {
        throw new Error(`Missing value for ${arg}`);
      }
      options[arg.slice(2)] = value;
      i += 1;
    } else if (arg.startsWith('--')) {
      throw new Error(`Unknown option: ${arg}`);
    } else if (options.root === undefined) {
      options.root = arg;
    } else {
      throw new Error(`Unexpected argument: ${arg}`);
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

  const root = options.root || process.cwd();
  const port = Number(options.port ?? process.env.PORT) || 4173;
  const host = options.host || '127.0.0.1';

  try {
    await startStaticServer({
      root,
      entry: options.entry,
      host,
      port,
      onListen: () => console.log(`Fireworks-Galaxies running at http://${host}:${port}/`),
    });
  } catch (err) {
    console.error(`Failed to start static server: ${err.message}`);
    process.exitCode = 1;
  }
}

main();
