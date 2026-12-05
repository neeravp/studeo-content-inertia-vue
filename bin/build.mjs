import { spawnSync } from 'node:child_process';
import path from 'node:path';

const outDir = process.argv[2];

if (outDir === undefined) {
    console.error('usage: node bin/build.mjs <output folder>');
    process.exit(2);
}

const root = path.resolve(import.meta.dirname, '..');

function run(binary, args) {
    const environment = { ...process.env, NODE_ENV: 'production' };
    const result = spawnSync(path.join(root, 'node_modules', '.bin', binary), args, {
        cwd: root,
        stdio: 'inherit',
        env: environment,
    });

    if (result.status !== 0) {
        process.exit(result.status ?? 1);
    }
}

run('vite', ['build', '--outDir', outDir]);
run('vue-tsc', ['-p', 'tsconfig.build.json', '--outDir', outDir]);
