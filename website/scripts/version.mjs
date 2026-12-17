
// Writes the current Jitar version (major.minor) into the version badge of the built page.
// The badge is the element marked with the data-jitar-version attribute.

import { readFileSync, writeFileSync } from 'node:fs';

const PACKAGE_FILE = new URL('../../packages/jitar/package.json', import.meta.url);
const PAGE_FILE = new URL('../dist/index.html', import.meta.url);
const BADGE_PATTERN = /(data-jitar-version[^>]*>)[^<]*/;

const { version } = JSON.parse(readFileSync(PACKAGE_FILE, 'utf8'));
const [major, minor] = version.split('.');
const label = `v${major}.${minor}`;

const page = readFileSync(PAGE_FILE, 'utf8');

if (BADGE_PATTERN.test(page) === false)
{
    console.error('Version badge (data-jitar-version) not found in dist/index.html');
    process.exit(1);
}

writeFileSync(PAGE_FILE, page.replace(BADGE_PATTERN, `$1${label}`));

console.log(`Jitar version set to ${label}`);
