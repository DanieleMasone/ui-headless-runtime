import { execFileSync } from 'node:child_process';
import { readFile } from 'node:fs/promises';
import { basename, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const lockfileNames = new Set(['package-lock.json', 'npm-shrinkwrap.json']);
const lockfiles = execFileSync('git', ['ls-files', '-z'], { cwd: root, encoding: 'utf8' })
  .split('\0')
  .filter((path) => lockfileNames.has(basename(path)));
if (!lockfiles.includes('package-lock.json')) {
  throw new Error('The root package-lock.json must be tracked.');
}
const rootWorkspaces = new Set(['apps/demo', 'packages/ui-headless-runtime']);
for (const file of lockfiles) {
  const lock = JSON.parse(await readFile(resolve(root, file), 'utf8'));
  if (lock.lockfileVersion !== 3 || !lock.packages || !Object.hasOwn(lock.packages, '')) {
    throw new Error(`${file} must be an npm v3 lockfile with a packages table.`);
  }
  const rootLockfile = !file.includes('/');
  for (const [path, entry] of Object.entries(lock.packages)) {
    const localPackage = path === '' || (rootLockfile && rootWorkspaces.has(path));
    if (localPackage && entry.resolved === undefined && entry.link === undefined) continue;
    if (
      rootLockfile &&
      !localPackage &&
      entry.link === true &&
      rootWorkspaces.has(entry.resolved) &&
      Object.hasOwn(lock.packages, entry.resolved)
    ) {
      continue;
    }
    if (
      !localPackage &&
      entry.link !== true &&
      typeof entry.resolved === 'string' &&
      /^https:\/\/registry\.npmjs\.org\/[a-z0-9@_.%/+-]+\.tgz$/iu.test(entry.resolved) &&
      typeof entry.integrity === 'string' &&
      entry.integrity.trim() !== ''
    ) {
      continue;
    }
    throw new Error(
      `${file}: ${path || 'root package'} must resolve to a public npm tarball with integrity or an allowed workspace link.`,
    );
  }
}
console.log(`Public npm resolutions verified in ${lockfiles.length} tracked lockfiles.`);
