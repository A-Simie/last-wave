import { spawnSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const mode = process.argv[2];
if (mode === 'context') {
    for (const path of ['.kiro/specs/hospital-coop/tasks.md', 'docs/AGENT_CONTEXT.md']) {
        console.log(`\n${path}\n${readFileSync(new URL(`../${path}`, import.meta.url), 'utf8')}`);
    }
} else if (mode === 'verify') {
    const report = { startedAt: new Date().toISOString(), node: process.version, checks: [] };
    const checks = [
        ['typecheck', ['node_modules/typescript/bin/tsc', '--noEmit']],
        ['lint', ['node_modules/eslint/bin/eslint.js', '.']],
        ['test', ['--test', 'tests/*.test.mjs']]
    ];
    for (const [name, args] of checks) {
        console.log(`\nKiro task check: ${name}`);
        const started = performance.now();
        const result = spawnSync(process.execPath, args, { cwd: root, stdio: 'inherit' });
        report.checks.push({ name, exitCode: result.status, durationMs: Math.round(performance.now() - started) });
        if (result.error) console.error(result.error.message);
        if (result.status !== 0) {
            process.exitCode = result.status ?? 1;
            break;
        }
    }
    const directory = new URL('../verification.local/kiro-workflow/', import.meta.url);
    mkdirSync(directory, { recursive: true });
    writeFileSync(new URL('verification.json', directory), `${JSON.stringify(report, null, 2)}\n`);
} else {
    console.error('Usage: node scripts/kiro-workflow.mjs context|verify');
    process.exitCode = 2;
}
