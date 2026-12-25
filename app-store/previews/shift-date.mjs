/**
 * Moves the app's idea of today, so a preview never shows the season it was filmed in. Run it from the root of a
 * throwaway checkout, never one you will commit from: it edits the app. `node app-store/previews/shift-date.mjs`
 */
import { readFileSync, writeFileSync } from 'node:fs';

/** Whole weeks, so weekdays stay right. */
const WEEKS = Number(process.env.WEEKS ?? 14);
const by = WEEKS * 7 * 86_400_000;
const shift = `{
  const Real = globalThis.Date;
  class Shifted extends Real {
    constructor(...a: any[]) { if (a.length) super(...(a as [number])); else super(Real.now() - ${by}); }
    static now() { return Real.now() - ${by}; }
  }
  globalThis.Date = Shifted as DateConstructor;
}
`;
const plain = shift.replace('...a: any[]', '...a').replace('(a as [number])', 'a').replace(' as DateConstructor', '');
const swap = (file, from, to) => {
  const text = readFileSync(file, 'utf8');
  if (!text.includes(from)) throw new Error(`${file} has changed: ${from}`);
  writeFileSync(file, text.replace(from, to));
};

writeFileSync('mobile/src/shiftDate.ts', `${shift}export {};\n`);
writeFileSync('mobile/index.js', "require('./src/shiftDate');\nrequire('expo-router/entry');\n");
swap('mobile/package.json', '"main": "expo-router/entry"', '"main": "index.js"');
// The sun in a breathing session keeps time on another thread, which has its own Date. In a browser it doesn't.
swap('mobile/src/app/breathing/[id].tsx', 'const now = Date.now();\n    const x', `const real = Date.now();\n    const now = real - joined > ${by / 2} ? real - ${by} : real;\n    const x`);
writeFileSync('mobile/e2e/shift.mjs', plain);
