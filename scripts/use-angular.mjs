// Switches the workspace's Angular packages to another major, to run the tests against every supported version.
// Used by CI only: `node scripts/use-angular.mjs 20 && npm install && npm test`. Never commit the result.
/* global process, console */
import { readFileSync, rmSync, writeFileSync } from 'node:fs';

const major = Number(process.argv[2]);
if (!Number.isInteger(major)) {
  throw new Error('Usage: node scripts/use-angular.mjs <major>');
}

const manifest = JSON.parse(readFileSync('package.json', 'utf8'));
const dev = manifest.devDependencies;
// The packaging tools only support the current major; the tests don't need them.
const buildOnly = new Set([
  '@angular/build',
  '@angular/cli',
  '@angular/compiler-cli',
  '@arethetypeswrong/cli',
  'publint',
  '@microsoft/api-extractor',
]);
manifest.devDependencies = Object.fromEntries(
  Object.entries(dev)
    .filter(([name]) => !buildOnly.has(name))
    .map(([name, version]) => [name, name.startsWith('@angular/') ? `^${major}.0.0` : version]),
);
writeFileSync('package.json', `${JSON.stringify(manifest, null, 2)}\n`);
rmSync('package-lock.json', { force: true });
// Signal Forms (@angular/forms/signals) arrived in Angular 21.
if (major < 21) {
  rmSync('lib/src/signal-forms.spec.ts');
}
console.log(`Angular devDependencies set to ^${major}.0.0`);
