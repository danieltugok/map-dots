/* Bump the site version in version.js, commit that file and tag the commit vX.Y.Z (like `npm version`).
   Usage, from the project root:
     node tools/bump-version.mjs patch     # 1.2.3 -> 1.2.4  fixes
     node tools/bump-version.mjs minor     # 1.2.3 -> 1.3.0  new features (a new game, a new region)
     node tools/bump-version.mjs major     # 1.2.3 -> 2.0.0  big changes
   Then publish it: git push --follow-tags */
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { execFileSync } from 'node:child_process';

const FILE = 'version.js';
const part = process.argv[2];
if (!['patch', 'minor', 'major'].includes(part)) { console.error('usage: node tools/bump-version.mjs patch|minor|major'); process.exit(1); }

const src = readFileSync(FILE, 'utf8');
const m = src.match(/APP_VERSION = '(\d+)\.(\d+)\.(\d+)'/);
if (!m) throw new Error(`no APP_VERSION = 'X.Y.Z' found in ${FILE}`);
let [maj, min, pat] = m.slice(1).map(Number);
if (part === 'major') { maj++; min = 0; pat = 0; } else if (part === 'minor') { min++; pat = 0; } else pat++;
const next = `${maj}.${min}.${pat}`;

const git = (...args) => execFileSync('git', args, { stdio: 'inherit' });
if (execFileSync('git', ['tag', '-l', 'v' + next]).toString().trim()) throw new Error(`tag v${next} already exists`);
writeFileSync(FILE, src.replace(m[0], `APP_VERSION = '${next}'`));
/* the pages load style.css?v=X.Y.Z etc.: a new URL per release, so no cache (browser, CDN) can serve an old file */
const pages = readdirSync('.').filter(f => f.endsWith('.html'));
for (const p of pages) writeFileSync(p, readFileSync(p, 'utf8').replaceAll(`?v=${m.slice(1).join('.')}`, `?v=${next}`));
git('commit', '-m', `Release v${next}`, '--', FILE, ...pages); /* only these files, whatever else is staged */
git('tag', '-a', 'v' + next, '-m', 'v' + next);
console.log(`v${m.slice(1).join('.')} -> v${next}. Publish with: git push --follow-tags`);
