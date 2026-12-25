// Turns the handbook in docs/ into GitHub wiki pages: node scripts/build-wiki.mjs <output folder>
// The wiki is only a copy. .github/workflows/wiki.yml runs this after a push to main that changes docs/.
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';

const REPO = 'https://github.com/scott12355/MeditationApp';
const out = process.argv[2];
if (!out) throw new Error('Name the output folder: node scripts/build-wiki.mjs <folder>');

const files = readdirSync('docs').filter((file) => file.endsWith('.md'));
const pages = new Map(
  files.map((file) => {
    const text = readFileSync(path.join('docs', file), 'utf8');
    const title = text.match(/^# (.+)$/m)?.[1];
    if (!title) throw new Error(`docs/${file} has no title`);
    // GitHub shows a wiki page's file name as its title, with spaces for hyphens.
    const name = file === 'README.md' ? 'Home' : title.replace(/[^\w -]/g, '').trim().replace(/ +/g, '-');
    return [file, { text, title, name }];
  }),
);

function wikiLink(file, target) {
  if (/^(https?:|mailto:|#)/.test(target)) return target;
  const [link, heading] = target.split('#');
  const inRepo = path.posix.normalize(path.posix.join('docs', link));
  if (!existsSync(inRepo)) throw new Error(`docs/${file} links to ${target}, which doesn't exist`);
  const hash = heading ? `#${heading}` : '';
  const page = path.posix.dirname(inRepo) === 'docs' && pages.get(path.posix.basename(inRepo));
  return page ? `${page.name}${hash}` : `${REPO}/blob/main/${inRepo}${hash}`;
}

mkdirSync(out, { recursive: true });
for (const [file, { text, name }] of pages) {
  const body = text
    .replace(/^# .+\n+/, '')
    .replace(/\]\(([^)\s]+)\)/g, (_, target) => `](${wikiLink(file, target)})`);
  const note = `_This is a copy. [Edit docs/${file}](${REPO}/edit/main/docs/${file}) instead, because changes made here are replaced._`;
  writeFileSync(path.join(out, `${name}.md`), `${body.trimEnd()}\n\n---\n${note}\n`);
}

// The sidebar follows the order of the table on the start page, then lists the rest.
const home = pages.get('README.md').text;
const position = (file) => (home.includes(`(${file})`) ? home.indexOf(`(${file})`) : Infinity);
const listed = files.filter((file) => file !== 'README.md').sort((a, b) => position(a) - position(b) || a.localeCompare(b));
const links = listed.map((file) => `- [${pages.get(file).title}](${pages.get(file).name})`);
writeFileSync(path.join(out, '_Sidebar.md'), ['- [Start here](Home)', ...links].join('\n') + '\n');
