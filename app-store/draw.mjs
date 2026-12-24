/** Draws the App Store header and search results images. Run it with `npm run draw`. */
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const read = (path, encoding) => readFileSync(new URL(path, import.meta.url), encoding);

const artwork = read('../mobile/src/ui/artwork.ts', 'utf8');
const pathOf = (name) => artwork.match(new RegExp(`${name} =\\s*'([^']+)'`))[1];
const FIGURE_BODY = pathOf('FIGURE_BODY');
const FIGURE_LINES = pathOf('FIGURE_LINES');
const font = read('./node_modules/@expo-google-fonts/quicksand/700Bold/Quicksand_700Bold.ttf', 'base64');

// From mobile/src/ui/theme.ts. The skies run from "Great" to "Very low".
const color = { ink: '#1F3B52', line: '#30587C', sun: '#F79F45', hill: '#7FA861', land: '#2A6A35', skin: '#FFF6E4', paper: '#FBF9EC' };
const skies = ['#FFE08F', '#FBDDA9', '#DCE4CC', '#C3D3D0', '#A9BFCB'];

/** The meditating figure, centred on `cx` and sitting on `base`. */
const figure = (cx, base, width) => `
  <g transform="translate(${cx - width / 2} ${base - (width * 562) / 567}) scale(${width / 567})">
    <path d="${FIGURE_BODY}" fill="${color.skin}"/>
    <path d="${FIGURE_LINES}" fill="${color.line}" fill-rule="evenodd"/>
    <path d="M260 135Q283.5 156 307 135" fill="none" stroke="${color.line}" stroke-width="13" stroke-linecap="round"/>
  </g>`;

/** The five mood skies as rings of light, brightest in the middle. */
const sky = (cx, cy, radii) => `
  <rect width="100%" height="100%" fill="${skies[4]}"/>
  ${[3, 2, 1, 0].map((i) => `<circle cx="${cx}" cy="${cy}" r="${radii[i]}" fill="${skies[i]}"/>`).join('')}`;

/** The player from mobile/src/app/player.tsx on a 402 by 874 screen, a quarter of the way through a meditation. */
function phone(left, top, width) {
  const height = 874;
  const ground = height * 0.576;
  const horizon = ground + 34;
  const progress = 0.25;
  const angle = Math.PI * (1 - progress);
  const sunX = 201 + 160 * Math.cos(angle);
  const sunY = horizon - 330 * Math.sin(angle);
  const arc = `M41 ${horizon}A160 330 0 0 1`;
  const skip = (cx, forward) => `
    <g transform="translate(${cx - 22} 746)" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round">
      <g ${forward ? 'transform="translate(44 0) scale(-1 1)"' : ''}><path d="M10 13.5A15.5 15.5 0 1 0 22 7.5h-3"/><path d="M23.5 2.5L18 7.5l5.5 5"/></g>
      <text x="22" y="27.5" text-anchor="middle" font-size="13" fill="#fff" stroke="none">15</text>
    </g>`;
  return `
    <g transform="translate(${left} ${top}) scale(${width / 402})">
      <rect x="-11" y="-11" width="424" height="${height + 22}" rx="69" fill="${color.ink}"/>
      <clipPath id="screen"><rect width="402" height="${height}" rx="58"/></clipPath>
      <g clip-path="url(#screen)">
        <rect width="402" height="${height}" fill="${skies[1]}"/>
        <path d="${arc} 361 ${horizon}" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" stroke-dasharray=".1 11"/>
        <path d="${arc} ${sunX} ${sunY}" fill="none" stroke="${color.sun}" stroke-width="5" stroke-linecap="round"/>
        <circle cx="${sunX}" cy="${sunY}" r="46" fill="${color.sun}"/>
        <path d="M0 ${horizon}Q201 ${ground - 34} 402 ${horizon}V${height}H0Z" fill="${color.land}"/>
        ${figure(201, ground - 170 + (196 * 562) / 567, 196)}
        <rect x="138" y="13" width="126" height="37" rx="18.5" fill="#000"/>
        <g transform="translate(0 ${ground + 78})">
          <rect x="20" width="362" height="6" rx="3" fill="#fff" opacity=".35"/>
          <rect x="20" width="90" height="6" rx="3" fill="${color.sun}"/>
          <circle cx="116.5" cy="3" r="12" fill="${color.sun}"/>
          <text x="20" y="34" font-size="15" fill="#fff">2:05</text>
          <text x="382" y="34" font-size="15" fill="#fff" text-anchor="end">8:20</text>
        </g>
        <text x="201" y="688" text-anchor="middle" font-size="26" fill="#fff">Today’s meditation</text>
        ${skip(105)}
        <circle cx="201" cy="768" r="40" fill="${color.paper}"/>
        <path transform="translate(184 751) scale(1.4167)" d="M6 4h4v16H6zM14 4h4v16h-4z" fill="${color.land}"/>
        ${skip(297, true)}
      </g>
    </g>`;
}

const images = [
  {
    // Safe area: 1646 by 661 at (1097, 493).
    file: 'lucen-header-3840x1646.png',
    width: 3840,
    height: 1646,
    drawing: `
      ${sky(1920, 800, [500, 860, 1240, 1640])}
      <circle cx="1920" cy="800" r="305" fill="${color.sun}"/>
      <path d="M0 1290Q1920 730 3840 1290V1646H0Z" fill="${color.hill}"/>
      <path d="M0 1330C700 1300 1250 1390 1920 1400S3200 1330 3840 1240V1646H0Z" fill="${color.land}"/>
      ${figure(1920, 1148, 580)}`,
  },
  {
    // Safe area: 2168 by 1030 at (836, 765).
    file: 'lucen-search-results-3840x2560.png',
    width: 3840,
    height: 2560,
    drawing: `
      ${sky(2530, 1180, [830, 1290, 1790, 2330])}
      <path d="M0 2130Q2230 1650 3840 2010V2560H0Z" fill="${color.hill}"/>
      <path d="M0 2230C800 2170 1700 2400 3840 2260V2560H0Z" fill="${color.land}"/>
      ${phone(2080, 190, 900)}
      <g font-size="218" fill="${color.ink}" letter-spacing="-5">
        <text x="838" y="1112">Meditation</text>
        <text x="838" y="1350">made for</text>
        <text x="838" y="1588">your day</text>
      </g>`,
  },
];

const browser = await chromium.launch();
for (const { file, width, height, drawing } of images) {
  const page = await browser.newPage({ viewport: { width, height } });
  await page.setContent(`
    <style>
      @font-face { font-family: Quicksand; src: url(data:font/ttf;base64,${font}) }
      body { margin: 0 }
      svg { display: block; font-family: Quicksand }
    </style>
    <svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}">${drawing}</svg>`);
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: fileURLToPath(new URL(file, import.meta.url)) });
  await page.close();
}
await browser.close();
