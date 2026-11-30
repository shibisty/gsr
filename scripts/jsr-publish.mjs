// Publishing to JSR in batches. JSR lets a scope create at most 20 new packages a week; gsr has fewer,
// but the script keeps the batching (and the dependency order) for when it grows. A run publishes only what can go now:
//   - asks jsr.io which @gsrjs/* packages exist and which versions are published;
//   - takes the packages whose current version is not published yet, in dependency order, so that every dependency is
//     either already on JSR or in the same batch, and no more than --max of them are new (default 20);
// Each package is published by its own `deno publish` in its folder (from the root Deno would take every package of
// the npm workspaces). Afterwards jsr.io is asked again: a package counts as published only when its version is there.
// Run it again a week later for the rest. Arguments after `--` go to `deno publish` (--dry-run, --token …).
//   node scripts/jsr-publish.mjs [--max 20] [--offline] [--existing a,b] [-- <deno publish args>]
//   --offline  do not ask jsr.io, treat every package as new (to check the batch with --dry-run)
//   --existing a,b  packages already created on JSR (if api.jsr.io cannot be reached)
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';

const root = fileURLToPath(new URL('..', import.meta.url));
const argv = process.argv.slice(2);
const dash = argv.indexOf('--');
const own = dash < 0 ? argv : argv.slice(0, dash);
const denoArgs = dash < 0 ? [] : argv.slice(dash + 1);
const maxIdx = own.indexOf('--max');
const LIMIT = 20;
let max = maxIdx < 0 ? LIMIT : Number(own[maxIdx + 1]);
const offline = own.includes('--offline');
const SCOPE = '@gsrjs/';

// Packages and their @gsrjs dependencies.
const pkgs = new Map();
for (const dir of readdirSync(join(root, 'packages')).sort()) {
  const file = join(root, 'packages', dir, 'package.json');
  if (!existsSync(file)) continue;
  const p = JSON.parse(readFileSync(file, 'utf8'));
  if (p.private) continue;
  const deps = Object.keys({ ...p.dependencies, ...p.optionalDependencies, ...p.peerDependencies }).filter((d) => d.startsWith(SCOPE));
  pkgs.set(p.name, { name: p.name, short: p.name.slice(SCOPE.length), dir, version: p.version, deps });
}

// Dependency order.
const order = [];
const seen = new Set();
const visit = (n) => {
  if (seen.has(n)) return;
  seen.add(n);
  for (const d of pkgs.get(n).deps) if (pkgs.has(d)) visit(d);
  order.push(n);
};
// Foundation first; @gsrjs/all (depends on everything) comes last by itself.
const FIRST = ['core', 'codecs', 'esp', 'fallout3', 'stalker-soc'].map((s) => SCOPE + s);
for (const n of [...FIRST.filter((n) => pkgs.has(n)), ...pkgs.keys()]) visit(n);

// Packages created on JSR, including empty ones (deno publish creates every missing package before uploading,
// so a run stopped by the limit leaves created packages without versions; meta.json does not show those).
const info = new Map(); // name → { createdAt, latestVersion, versionCount } из api.jsr.io
async function createdPackages() {
  const names = new Set();
  const manual = own.indexOf('--existing');
  if (manual >= 0) for (const s of own[manual + 1].split(',')) names.add(SCOPE + s.trim());
  if (offline) return names;
  try {
    for (let page = 1; ; page++) {
      const res = await fetch(`https://api.jsr.io/scopes/${SCOPE.slice(1, -1)}/packages?limit=100&page=${page}`);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const { items = [], total = 0 } = await res.json();
      for (const it of items) {
        names.add(SCOPE + it.name);
        info.set(SCOPE + it.name, { createdAt: it.createdAt ? Date.parse(it.createdAt) : NaN, latestVersion: it.latestVersion ?? null, versionCount: it.versionCount ?? 0 });
      }
      if (!items.length || page * 100 >= total) break;
    }
  } catch (e) {
    console.warn(`api.jsr.io: ${e.message}; empty packages are not seen, list them with --existing a,b,c`);
  }
  return names;
}
const created = await createdPackages();
console.log(`created on JSR: ${created.size}${created.size ? ' (' + [...created].map((n) => n.slice(SCOPE.length)).sort().join(', ') + ')' : ''}`);
// Weekly limit: packages created in the last 7 days already count, so fewer new ones fit now.
const weekAgo = Date.now() - 7 * 24 * 3600 * 1000;
const thisWeek = [...info].filter(([, v]) => v.createdAt > weekAgo).map(([n]) => n.slice(SCOPE.length));
if (maxIdx < 0 && info.size) {
  max = Math.max(0, LIMIT - thisWeek.length);
  console.log(`created in the last 7 days: ${thisWeek.length}${thisWeek.length ? ' (' + thisWeek.sort().join(', ') + ')' : ''}; new packages allowed now: ${max}`);
  const oldest = Math.min(...[...info.values()].map((v) => v.createdAt).filter((t) => t > weekAgo));
  if (!max && Number.isFinite(oldest)) console.log(`the limit frees up from ${new Date(oldest + 7 * 24 * 3600 * 1000).toLocaleString()}`);
}

// State on JSR: 'new' (no package), 'exists' (package without this version), 'published'.
async function state(p) {
  if (offline) return created.has(p.name) ? 'exists' : 'new';
  const res = await fetch(`https://jsr.io/${p.name}/meta.json`, { headers: { accept: 'application/json' } });
  if (res.status === 404) return created.has(p.name) ? 'exists' : 'new';
  if (!res.ok) throw new Error(`jsr.io ${p.name}: HTTP ${res.status}`);
  const meta = await res.json();
  return meta.versions && meta.versions[p.version] ? 'published' : 'exists';
}
const st = new Map(await Promise.all(order.map(async (n) => [n, await state(pkgs.get(n))])));
const LABEL = { new: 'not created', exists: 'created, version missing', published: 'published' };
for (const n of order) {
  const p = pkgs.get(n), i = info.get(n);
  console.log(`  ${p.short.padEnd(24)} ${p.version.padEnd(8)} ${LABEL[st.get(n)]}${i && st.get(n) !== 'published' ? ` (on JSR: ${i.latestVersion ?? 'no versions'})` : ''}`);
}

const batch = [];
const waiting = [];
let fresh = 0;
for (const n of order) {
  if (st.get(n) === 'published') continue;
  const p = pkgs.get(n);
  const ready = p.deps.every((d) => st.get(d) === 'published' || batch.includes(d));
  if (ready && (st.get(n) !== 'new' || fresh < max)) {
    batch.push(n);
    if (st.get(n) === 'new') fresh++;
  } else waiting.push(n);
}

const published = order.filter((n) => st.get(n) === 'published');
console.log(`on JSR already: ${published.length}/${order.length}`);
if (!batch.length) {
  console.log(waiting.length ? `nothing can be published now, waiting: ${waiting.join(', ')}` : 'everything is published');
  process.exit(0);
}
console.log(`this batch (${batch.length}, new ${fresh}): ${batch.map((n) => pkgs.get(n).short).join(', ')}`);
if (waiting.length) console.log(`next time (${waiting.length}): ${waiting.map((n) => pkgs.get(n).short).join(', ')}`);

// deno publish refuses a dirty working tree, and the temporary deno.json makes it dirty: check before, then pass --allow-dirty.
if (!denoArgs.includes('--allow-dirty')) {
  const g = spawnSync('git', ['status', '--porcelain'], { cwd: root, encoding: 'utf8' });
  if (g.status === 0 && g.stdout.trim()) {
    console.error('uncommitted changes, commit them first (or pass -- --allow-dirty):\n' + g.stdout);
    process.exit(1);
  }
  denoArgs.push('--allow-dirty');
}

// One `deno publish` per package, from its own folder, in dependency order. Publishing from the root does not work:
// Deno also reads the npm "workspaces" of package.json and publishes every package, not just this batch, so the
// weekly limit stopped it on creating packages and nothing was uploaded.
let code = 0;
for (const n of batch) {
  const p = pkgs.get(n);
  console.log(`\n── ${n}@${p.version}`);
  const r = spawnSync('npx', ['deno', 'publish', ...denoArgs], { cwd: join(root, 'packages', p.dir), stdio: 'inherit', shell: process.platform === 'win32' });
  if ((r.status ?? 1) !== 0) {
    console.error(`deno publish ${n}: exit code ${r.status}; stopped (already published packages stay published, run again later)`);
    code = r.status ?? 1;
    break;
  }
}

// deno publish can end with code 0 without uploading a package (e.g. it skipped it): check what JSR really has.
if (!denoArgs.includes('--dry-run')) {
  const missing = [];
  for (const n of batch) {
    let ok = false;
    for (let t = 0; t < 6 && !ok; t++) {
      if (t) await new Promise((r) => setTimeout(r, 5000));
      ok = (await state(pkgs.get(n))) === 'published';
    }
    if (!ok) missing.push(pkgs.get(n).short);
  }
  if (missing.length) {
    console.error(`\nnot on JSR yet: ${missing.join(', ')}`);
    code ||= 1;
  } else console.log(`\nchecked on jsr.io: all ${batch.length} of this batch are published`);
}
if (code === 0 && waiting.length && !denoArgs.includes('--dry-run'))
  console.log(`\nThe rest (${waiting.length}) — after the JSR weekly limit resets: npm run jsr:publish`);
process.exit(code);
