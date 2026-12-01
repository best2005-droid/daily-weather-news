import path from 'node:path';

const VALID_TIERS = new Set(['1', '2', '3', '4', 'all']);
const VALID_SERVE = new Set(['dev', 'preview']);

export function printUsage() {
  console.log(`Usage: node run-e2e.mjs [options]

Options:
  --tier=1|2|3|4|all     Test tier to execute (default: all)
  --target=<path>        Target project path (default: project root)
  --url=<url>            Attach to an already running server URL (skips server spawn)
  --serve=dev|preview    Vite server mode when spawning target (default: dev)
  --smoke                Run against internal smoke fixture without touching --target
  --check-remote         Verify Git remote origin branches in Tier 1 (E7)
  --verify-build         Run npm.cmd run lint & build in Tier 1 (E1)
  --allow-offline-fonts  Treat blocked Google Fonts CDN network errors as warnings
  --report=<path>        Output JSON report path (default: reports/latest.json)
  -h, --help             Show this help message
`);
}

export function parseArgs(argv, suiteRoot) {
  const opts = {
    tier: 'all',
    target: path.resolve(suiteRoot, '..', '..'),
    url: null,
    serve: 'dev',
    smoke: false,
    checkRemote: false,
    verifyBuild: false,
    allowOfflineFonts: false,
    report: path.resolve(suiteRoot, 'reports', 'latest.json'),
    help: false,
  };

  for (const arg of argv) {
    if (arg === '-h' || arg === '--help') {
      opts.help = true;
    } else if (arg === '--smoke') {
      opts.smoke = true;
    } else if (arg === '--check-remote') {
      opts.checkRemote = true;
    } else if (arg === '--verify-build') {
      opts.verifyBuild = true;
    } else if (arg === '--allow-offline-fonts') {
      opts.allowOfflineFonts = true;
    } else if (arg.startsWith('--tier=')) {
      const value = arg.slice('--tier='.length).trim().toLowerCase();
      if (!VALID_TIERS.has(value)) {
        throw new Error(`Invalid --tier value "${value}". Expected 1, 2, 3, 4, or all.`);
      }
      opts.tier = value;
    } else if (arg.startsWith('--target=')) {
      const value = arg.slice('--target='.length).trim();
      if (!value) {
        throw new Error('--target requires a non-empty path.');
      }
      opts.target = path.resolve(value);
    } else if (arg.startsWith('--url=')) {
      const value = arg.slice('--url='.length).trim().replace(/\/+$/, '');
      if (!/^https?:\/\//i.test(value)) {
        throw new Error(`Invalid --url value "${value}". Must start with http:// or https://.`);
      }
      opts.url = value;
    } else if (arg.startsWith('--serve=')) {
      const value = arg.slice('--serve='.length).trim().toLowerCase();
      if (!VALID_SERVE.has(value)) {
        throw new Error(`Invalid --serve value "${value}". Expected dev or preview.`);
      }
      opts.serve = value;
    } else if (arg.startsWith('--report=')) {
      const value = arg.slice('--report='.length).trim();
      if (!value) {
        throw new Error('--report requires a non-empty file path.');
      }
      opts.report = path.resolve(value);
    } else {
      throw new Error(`Unknown CLI argument: "${arg}". Use --help for usage.`);
    }
  }

  return opts;
}
