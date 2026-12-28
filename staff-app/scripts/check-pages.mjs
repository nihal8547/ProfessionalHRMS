// Fails when a page file is not named in the root layout, because such a page would open without a sign in.
import { readdirSync, readFileSync } from 'node:fs';

const layout = readFileSync('src/app/_layout.tsx', 'utf8');
const pages = readdirSync('src/app', { recursive: true }).map((f) => f.replaceAll('\\', '/'))
  .filter((f) => f.endsWith('.tsx') && !f.endsWith('_layout.tsx') && !f.startsWith('(tabs)/')).map((f) => f.slice(0, -4));
const missing = pages.filter((name) => !layout.includes(`'${name}'`) && !layout.includes(`"${name}"`));
if (missing.length) {
  console.error(`Not guarded in src/app/_layout.tsx: ${missing.join(', ')}`);
  process.exit(1);
}
console.log(`${pages.length} pages are guarded.`);
