import fs from 'node:fs/promises';
import path from 'node:path';

export class TestReporter {
  constructor({ tier, target, url, smoke, serve }) {
    this.startedAt = new Date().toISOString();
    this.meta = { tier, target, url, smoke, serve };
    this.results = [];
  }

  async runTest({ id, tier, area, name }, fn) {
    const t0 = Date.now();
    try {
      const outcome = await fn();
      const durationMs = Date.now() - t0;
      if (outcome && outcome.skipped) {
        const entry = {
          id,
          tier,
          area,
          name,
          status: 'SKIP',
          durationMs,
          details: outcome.reason || 'Skipped',
          error: null,
        };
        this.results.push(entry);
        console.log(`  [SKIP] ${id} (${area}) - ${name}: ${entry.details}`);
        return entry;
      }

      const entry = {
        id,
        tier,
        area,
        name,
        status: 'PASS',
        durationMs,
        details: outcome?.details || null,
        error: null,
      };
      this.results.push(entry);
      console.log(`  [PASS] ${id} (${area}) - ${name} (${durationMs}ms)`);
      return entry;
    } catch (err) {
      const durationMs = Date.now() - t0;
      const message = err?.message || String(err);
      const entry = {
        id,
        tier,
        area,
        name,
        status: 'FAIL',
        durationMs,
        details: null,
        error: message,
      };
      this.results.push(entry);
      console.error(`  [FAIL] ${id} (${area}) - ${name} (${durationMs}ms)\n         ${message}`);
      return entry;
    }
  }

  getSummary() {
    const counts = { total: this.results.length, passed: 0, failed: 0, skipped: 0, executed: 0 };
    const byTier = {};

    for (const r of this.results) {
      if (!byTier[r.tier]) {
        byTier[r.tier] = { total: 0, passed: 0, failed: 0, skipped: 0, executed: 0 };
      }
      byTier[r.tier].total += 1;
      if (r.status === 'PASS') {
        counts.passed += 1;
        counts.executed += 1;
        byTier[r.tier].passed += 1;
        byTier[r.tier].executed += 1;
      } else if (r.status === 'FAIL') {
        counts.failed += 1;
        counts.executed += 1;
        byTier[r.tier].failed += 1;
        byTier[r.tier].executed += 1;
      } else {
        counts.skipped += 1;
        byTier[r.tier].skipped += 1;
      }
    }

    return {
      startedAt: this.startedAt,
      finishedAt: new Date().toISOString(),
      meta: this.meta,
      counts,
      byTier,
      allPassed: counts.failed === 0 && counts.executed > 0,
      results: this.results,
    };
  }

  async writeReports(reportPath) {
    const summary = this.getSummary();
    const dir = path.dirname(reportPath);
    await fs.mkdir(dir, { recursive: true });
    const json = JSON.stringify(summary, null, 2);
    await fs.writeFile(reportPath, json, 'utf8');

    const stamp = new Date().toISOString().replace(/[:.]/g, '-');
    const archivePath = path.join(dir, `e2e-report-${stamp}.json`);
    await fs.writeFile(archivePath, json, 'utf8');
    return { reportPath, archivePath, summary };
  }

  printSummary(reportPaths) {
    const s = this.getSummary();
    console.log('\n============================================================');
    console.log('E2E Verification Summary');
    console.log('------------------------------------------------------------');
    for (const [tier, tc] of Object.entries(s.byTier)) {
      console.log(
        `  Tier ${tier}: total=${tc.total}, pass=${tc.passed}, fail=${tc.failed}, skip=${tc.skipped}`,
      );
    }
    console.log('------------------------------------------------------------');
    console.log(
      `  OVERALL: total=${s.counts.total}, executed=${s.counts.executed}, pass=${s.counts.passed}, fail=${s.counts.failed}, skip=${s.counts.skipped}`,
    );
    if (reportPaths) {
      console.log(`  Report : ${reportPaths.reportPath}`);
      console.log(`  Archive: ${reportPaths.archivePath}`);
    }
    console.log('============================================================\n');
  }
}
