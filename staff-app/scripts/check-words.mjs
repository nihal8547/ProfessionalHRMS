// Lists every English text of the app that has no Malayalam in src/lib/ml.ts.
import { readdirSync, readFileSync } from 'node:fs';

const files = readdirSync('src', { recursive: true }).map(String).filter((f) => /\.tsx?$/.test(f) && !f.endsWith('ml.ts'));
const words = new Set();
for (const file of files) {
  const text = readFileSync(`src/${file}`, 'utf8');
  // Everything quoted that starts like a sentence, or stands inside t(...)
  for (const [, word] of text.matchAll(/'((?:[^'\\\n]|\\.)*)'/g)) if (/^([A-Z][a-z]|\{\w+\} |IBAN|ID card)/.test(word)) words.add(word);
  for (const [, inside] of text.matchAll(/\bt\(([^()]*?)[,)]/g)) for (const [, word] of inside.matchAll(/'([^']+)'/g)) words.add(word);
}
const known = readFileSync('src/lib/ml.ts', 'utf8');
const missing = [...words].filter((w) => !known.includes(`'${w}':`) && !known.includes(`\n  ${w}:`));
console.log(missing.join('\n'));
console.log(`${words.size} texts, ${missing.length} without Malayalam`);
