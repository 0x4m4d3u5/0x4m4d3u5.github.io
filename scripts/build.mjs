import { cpSync, existsSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
const root = fileURLToPath(new URL('../', import.meta.url));
const lattice = process.env.LATTICE_RELEASE && resolve(process.env.LATTICE_RELEASE);
if (!lattice) throw new Error('Set LATTICE_RELEASE to the verified Lattice release directory.');
const native = process.platform === 'linux' && process.arch === 'x64';
const executable = native ? join(lattice, 'lattice-linux-x64') : process.execPath;
const cliArgs = native ? [] : [join(lattice, 'lattice.mjs')];
const output = resolve(process.argv[2] ?? join(root, 'dist'));
if (existsSync(output)) throw new Error('Choose a new output directory; this script never deletes an existing publication.');
const stage = mkdtempSync(join(tmpdir(), 'code-fieldnotes-'));
for (const path of ['content', 'templates', 'data', 'collections.cfg']) cpSync(join(root, path), join(stage, path), { recursive: true });
function run(args) {
  const r = spawnSync(executable, [...cliArgs, ...args], { cwd: stage, stdio: 'inherit' });
  if (r.error) throw r.error;
  if (r.status !== 0) process.exit(r.status ?? 1);
}
cpSync(join(lattice, 'search'), join(stage, 'content/static/search'), { recursive: true });
run(['check']);
run(['build', '--strict-wikilinks', '--fresh-output', '-o', output]);
console.log(`Built code fieldnotes at ${output}`);
