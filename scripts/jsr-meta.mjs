// Package settings on JSR that `deno publish` does not take from deno.json: the description (from package.json,
// at most 250 characters), the readme source (README.md instead of the module JSDoc), runtime compatibility and,
// with --github, the linked GitHub repository (needed for publishing from GitHub Actions without a token).
// Needs a JSR access token of a scope member: jsr.io → account settings → Tokens.
//   JSR_TOKEN=… node scripts/jsr-meta.mjs [--github] [--dry-run] [--only core,vtmb]
// The management API accepts one field per PATCH request, so a package gets several requests.
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const args = process.argv.slice(2);
const dry = args.includes('--dry-run');
const github = args.includes('--github');
const onlyIdx = args.indexOf('--only');
const only = onlyIdx < 0 ? null : new Set(args[onlyIdx + 1].split(','));
const token = process.env.JSR_TOKEN;
const API = 'https://api.jsr.io';
const SCOPE = 'gsrjs';
const REPO = { owner: 'shibisty', name: 'gsr' };
// the library runs in browsers, workers, Deno, Node ≥ 20 and Bun; Cloudflare Workers are not checked
const RUNTIMES = { browser: true, deno: true, node: true, bun: true };

if (!token && !dry) {
  console.error('JSR_TOKEN is not set: create a token at https://jsr.io/account/tokens (or pass --dry-run)');
  process.exit(1);
}

const pkgs = [];
for (const dir of readdirSync(join(root, 'packages')).sort()) {
  const file = join(root, 'packages', dir, 'package.json');
  if (!existsSync(file)) continue;
  const p = JSON.parse(readFileSync(file, 'utf8'));
  if (p.private || !p.name.startsWith(`@${SCOPE}/`)) continue;
  const name = p.name.slice(SCOPE.length + 2);
  if (only && !only.has(name)) continue;
  // "gsr: …" in package.json → without the prefix on JSR (the scope already says it)
  let description = String(p.description ?? '').replace(/^gsr:\s*/, '');
  if (description.length > 250) description = description.slice(0, 249).replace(/\s+\S*$/, '') + '…';
  pkgs.push({ name, description });
}

async function patch(pkg, body) {
  const url = `${API}/scopes/${SCOPE}/packages/${pkg}`;
  if (dry) { console.log(`  PATCH ${url} ${JSON.stringify(body)}`); return true; }
  const res = await fetch(url, {
    method: 'PATCH',
    headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' },
    body: JSON.stringify(body),
  });
  if (res.ok) return true;
  console.error(`  ${Object.keys(body)[0]}: HTTP ${res.status} ${await res.text()}`);
  return false;
}

let failed = 0;
for (const p of pkgs) {
  console.log(`@${SCOPE}/${p.name}`);
  const bodies = [{ description: p.description }, { readmeSource: 'readme' }, { runtimeCompat: RUNTIMES }];
  if (github) bodies.push({ githubRepository: REPO });
  for (const b of bodies) if (!(await patch(p.name, b))) failed++;
}
console.log(failed ? `\nfailed requests: ${failed}` : `\ndone: ${pkgs.length} packages${dry ? ' (dry run)' : ''}`);
process.exit(failed ? 1 : 0);
