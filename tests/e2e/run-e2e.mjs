import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs, printUsage } from './lib/args.mjs';
import { launchSystemChrome } from './lib/browser.mjs';
import { startSmokeServer, startTargetServer } from './lib/process.mjs';
import { TestReporter } from './lib/reporter.mjs';
import { runTier1 } from './tests/tier1-feature-coverage.mjs';
import { runTier2 } from './tests/tier2-boundaries.mjs';
import { runTier3 } from './tests/tier3-cross-feature.mjs';
import { runTier4 } from './tests/tier4-real-world.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SUITE_ROOT = __dirname;

async function main() {
  let opts;
  try {
    opts = parseArgs(process.argv.slice(2), SUITE_ROOT);
  } catch (err) {
    console.error(`CLI Error: ${err.message}\n`);
    printUsage();
    process.exit(2);
  }

  if (opts.help) {
    printUsage();
    process.exit(0);
  }

  const reporter = new TestReporter({
    tier: opts.tier,
    target: opts.smoke ? null : opts.target,
    url: opts.url,
    smoke: opts.smoke,
    serve: opts.serve,
  });

  let server = null;
  let browser = null;

  const cleanup = async () => {
    if (browser) {
      try {
        await browser.close();
      } catch {
        // Ignore close errors during teardown
      }
      browser = null;
    }
    if (server) {
      try {
        await server.stop();
      } catch {
        // Ignore stop errors during teardown
      }
      server = null;
    }
  };

  const handleSignal = async (signal) => {
    console.error(`\nReceived ${signal}, cleaning up server and browser...`);
    await cleanup();
    process.exit(130);
  };

  process.once('SIGINT', handleSignal);
  process.once('SIGTERM', handleSignal);

  let exitCode = 1;

  try {
    let baseUrl = opts.url;
    let spawnLiveServer = null;

    if (opts.smoke) {
      console.log('Starting internal smoke fixture server...');
      server = await startSmokeServer({ suiteRoot: SUITE_ROOT });
      baseUrl = server.url;
      spawnLiveServer = () =>
        startSmokeServer({
          suiteRoot: SUITE_ROOT,
          envOverrides: {
            VITE_OPENWEATHER_API_KEY: 'test-weather-key',
            VITE_SERPAPI_KEY: 'test-serpapi-key',
          },
        });
    } else if (!baseUrl) {
      console.log(`Starting Vite (${opts.serve}) server for ${opts.target}...`);
      server = await startTargetServer({
        targetDir: opts.target,
        serveMode: opts.serve,
      });
      baseUrl = server.url;
      spawnLiveServer = () =>
        startTargetServer({
          targetDir: opts.target,
          serveMode: 'dev',
          envOverrides: {
            VITE_OPENWEATHER_API_KEY: 'test-weather-key',
            VITE_SERPAPI_KEY: 'test-serpapi-key',
          },
        });
    } else {
      console.log(`Attaching to running URL: ${baseUrl}`);
    }

    console.log(`Target URL: ${baseUrl}`);
    console.log('Launching headless system Chrome via playwright-core...');
    browser = await launchSystemChrome();

    const ctx = {
      reporter,
      browser,
      baseUrl,
      targetDir: opts.target,
      smoke: opts.smoke,
      serveMode: opts.serve,
      checkRemote: opts.checkRemote,
      verifyBuild: opts.verifyBuild,
      allowOfflineFonts: opts.allowOfflineFonts,
      spawnLiveServer,
    };

    const runAll = opts.tier === 'all';
    if (runAll || opts.tier === '1') {
      console.log('\n--- Running Tier 1: Feature Coverage ---');
      await runTier1(ctx);
    }
    if (runAll || opts.tier === '2') {
      console.log('\n--- Running Tier 2: Boundaries & Corner Cases ---');
      await runTier2(ctx);
    }
    if (runAll || opts.tier === '3') {
      console.log('\n--- Running Tier 3: Cross-Feature Combinations ---');
      await runTier3(ctx);
    }
    if (runAll || opts.tier === '4') {
      console.log('\n--- Running Tier 4: Real-World Scenarios ---');
      await runTier4(ctx);
    }

    const reportPaths = await reporter.writeReports(opts.report);
    reporter.printSummary(reportPaths);
    exitCode = reportPaths.summary.allPassed ? 0 : 1;
  } catch (err) {
    console.error(`\nFatal E2E Runner Error: ${err?.stack || err?.message || err}`);
    try {
      const reportPaths = await reporter.writeReports(opts.report);
      reporter.printSummary(reportPaths);
    } catch {
      // Ignore report error on fatal failure
    }
    exitCode = 1;
  } finally {
    process.removeListener('SIGINT', handleSignal);
    process.removeListener('SIGTERM', handleSignal);
    await cleanup();
  }

  process.exit(exitCode);
}

await main();
