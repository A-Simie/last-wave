import { spawnSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');

const specs = [
    '.kiro/specs/entry-and-episode-01/tasks.md',
    '.kiro/specs/hospital-coop/tasks.md',
    '.kiro/specs/online-accounts-and-backend/tasks.md',
    '.kiro/specs/halloween-dressing-and-ambience/tasks.md',
    '.kiro/specs/hosted-ward-recovery/tasks.md',
    '.kiro/specs/checkpoint-login-hospital-progress-fix/tasks.md',
    '.kiro/specs/live-account-required/tasks.md'
];

/** Current scope line plus every unchecked spec task, for cheap session-start context. */
function brief() {
    const scope = read('docs/AGENT_CONTEXT.md')
        .split('\n')
        .find((line) => line.startsWith('Current scope'));
    if (scope) console.log(`${scope}\n`);
    for (const path of specs) {
        const open = read(path)
            .split('\n')
            .filter((line) => line.startsWith('- [ ]'));
        console.log(`${path}: ${open.length} open task(s)`);
        for (const line of open) console.log(`  ${line.replace('- [ ] ', '')}`);
    }
    console.log('\nRun `node scripts/kiro-workflow.mjs verify` after changes. Steering: .kiro/steering/.');
}

const mode = process.argv[2];
if (mode === 'context') {
    for (const path of [...specs, 'docs/AGENT_CONTEXT.md']) {
        console.log(`\n${path}\n${read(path)}`);
    }
} else if (mode === 'brief') {
    brief();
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
    console.error('Usage: node scripts/kiro-workflow.mjs brief|context|verify');
    process.exitCode = 2;
}
