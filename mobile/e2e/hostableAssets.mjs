/** Cloudflare Pages never uploads a folder called node_modules, which is where Expo puts the fonts and the SQLite build. */
import { existsSync, readdirSync, readFileSync, renameSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const dist = 'dist';
if (existsSync(join(dist, 'assets/node_modules'))) renameSync(join(dist, 'assets/node_modules'), join(dist, 'assets/packages'));

for (const name of readdirSync(dist, { recursive: true })) {
  const file = join(dist, name);
  if (!/\.(js|html|css|json)$/.test(file) || !statSync(file).isFile()) continue;
  const text = readFileSync(file, 'utf8');
  if (text.includes('assets/node_modules')) writeFileSync(file, text.replaceAll('assets/node_modules', 'assets/packages'));
}
