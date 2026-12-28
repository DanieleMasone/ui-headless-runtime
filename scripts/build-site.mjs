import { access, cp, mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { relative, resolve, sep } from 'node:path';
import { improveApi, improveCoverage } from './generated-reports.mjs';
import { requiredPublicSitePaths } from './public-site-paths.mjs';
import { assertInsideWorkspace, basePath, root } from './shared.mjs';

const site = await assertInsideWorkspace(resolve(root, 'site-dist'));
await rm(site, { recursive: true, force: true });
await mkdir(site, { recursive: true });

const sources = [
  ['apps/demo/dist', '.'],
  ['docs-dist/api', 'api'],
  ['coverage', 'coverage'],
  ['docs-dist/site', 'docs'],
];

for (const [source, destination] of sources) {
  const sourcePath = await assertInsideWorkspace(resolve(root, source));
  await access(sourcePath);
  await cp(sourcePath, resolve(site, destination), { recursive: true });
}

const summaryPath = resolve(site, 'coverage', 'coverage-summary.json');
const summary = JSON.parse(await readFile(summaryPath, 'utf8'));
const publicSummary = { total: summary.total };
for (const [path, metrics] of Object.entries(summary)) {
  if (path === 'total') continue;
  const source = relative(root, resolve(root, path)).split(sep).join('/');
  if (!source.startsWith('packages/ui-headless-runtime/src/')) {
    throw new Error('Coverage summary contains a source outside the runtime package.');
  }
  publicSummary[source] = metrics;
}
await writeFile(summaryPath, `${JSON.stringify(publicSummary, null, 2)}\n`);

const walkHtml = async (directory, files = []) => {
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const path = resolve(directory, entry.name);
    if (entry.isDirectory()) await walkHtml(path, files);
    else if (entry.name.endsWith('.html')) files.push(path);
  }
  return files;
};

for (const [directory, improve] of [
  ['api', improveApi],
  ['coverage', improveCoverage],
]) {
  for (const file of await walkHtml(resolve(site, directory))) {
    await writeFile(file, improve(await readFile(file, 'utf8')));
  }
}

// Istanbul installs its sorting handlers on load. Reflect their resulting state on the column.
for (const directory of ['coverage', 'coverage/lcov-report']) {
  const sorter = resolve(site, directory, 'sorter.js');
  await writeFile(
    sorter,
    (await readFile(sorter, 'utf8')) +
      `
window.addEventListener('load', () => {
  const table = document.querySelector('.coverage-summary');
  if (!table) return;
  const updateSort = () => {
    for (const heading of table.querySelectorAll('th')) {
      if (heading.classList.contains('sorted')) heading.setAttribute('aria-sort', 'ascending');
      else if (heading.classList.contains('sorted-desc')) heading.setAttribute('aria-sort', 'descending');
      else heading.removeAttribute('aria-sort');
    }
  };
  table.addEventListener('click', updateSort);
  updateSort();
});
`,
  );
  const shortcuts = resolve(site, directory, 'block-navigation.js');
  const navigation = await readFile(shortcuts, 'utf8');
  await writeFile(
    shortcuts,
    navigation.replace(
      "window.addEventListener('keydown', jumpToCode);",
      "document.querySelector('table').parentElement.addEventListener('keydown', jumpToCode);",
    ),
  );
}

await cp(resolve(site, 'index.html'), resolve(site, '404.html'));
await writeFile(resolve(site, '.nojekyll'), '');

for (const required of requiredPublicSitePaths) {
  await access(resolve(site, required));
}

console.log(`Composed verified Pages artifact at ${site} with base ${basePath}`);
