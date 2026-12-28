const path = require('node:path');
const { spawnSync } = require('node:child_process');
const web = path.resolve(__dirname, '../web');
const renderer = path.join(__dirname, 'renderer');
for (const [cli, args] of [
  ['typescript/bin/tsc', ['--noEmit']],
  ['vite/bin/vite.js', ['build', '--outDir', renderer, '--emptyOutDir']]
]) {
  const script = path.join(web, 'node_modules', cli);
  const run = spawnSync(process.execPath, [script, ...args], { cwd: web, stdio: 'inherit' });
  if (run.error) throw run.error;
  if (run.status !== 0) process.exit(run.status ?? 1);
}
