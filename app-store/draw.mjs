/** Draws everything for the App Store product page. Run it with `npm run draw`. */
import { mkdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const read = (path, encoding) => readFileSync(new URL(path, import.meta.url), encoding);

const artwork = read('../mobile/src/ui/artwork.ts', 'utf8');
const pathOf = (name) => artwork.match(new RegExp(`${name} =\\s*'([^']+)'`))[1];
const FIGURE_BODY = pathOf('FIGURE_BODY');
const FIGURE_LINES = pathOf('FIGURE_LINES');
const fonts = `
  @font-face { font-family: Quicksand; src: url(data:font/ttf;base64,${read('./node_modules/@expo-google-fonts/quicksand/700Bold/Quicksand_700Bold.ttf', 'base64')}) }
  ${[400, 600].map((w) => `@font-face { font-family: Inter; font-weight: ${w}; src: url(data:font/woff2;base64,${read(`./node_modules/@fontsource/inter/files/inter-latin-${w}-normal.woff2`, 'base64')}) }`).join('')}`;

// From mobile/src/ui/theme.ts. The skies run from "Great" to "Very low".
const color = { ink: '#1F3B52', line: '#30587C', sun: '#F79F45', hill: '#7FA861', land: '#2A6A35', skin: '#FFF6E4', paper: '#FBF9EC', cream: '#EFEBD3', mute: '#566052', night: '#1F3B52', nightHill: '#3C6A8C', nightGround: '#16304A' };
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

/** An iPhone with a 402 by 874 screen. */
const phone = (left, top, width, screen, frame = color.ink) => `
  <g transform="translate(${left} ${top}) scale(${width / 402})">
    <rect x="-11" y="-11" width="424" height="896" rx="69" fill="${frame}"/>
    <clipPath id="screen"><rect width="402" height="874" rx="58"/></clipPath>
    <g clip-path="url(#screen)">
      ${screen}
      <rect x="138" y="13" width="126" height="37" rx="18.5" fill="#000"/>
    </g>
  </g>`;

const statusBar = (tint) => `
  <g fill="${tint}">
    <text x="69" y="38" text-anchor="middle" font-family="Inter" font-weight="600" font-size="17">9:41</text>
    ${[4, 6.5, 9, 12].map((h, i) => `<rect x="${299 + i * 5}" y="${38 - h}" width="3.4" height="${h}" rx="1"/>`).join('')}
    <g fill="none" stroke="${tint}" stroke-width="2.4"><path d="M324.5 30.500a11.5 11.5 0 0 1 15 0M327.5 33.700a7 7 0 0 1 9 0"/></g>
    <path d="M329.6 36.200a3.6 3.6 0 0 1 4.8 0L332 38.700z"/>
    <rect x="347" y="26" width="24" height="12" rx="3.8" fill="none" stroke="${tint}" stroke-opacity=".4"/>
    <rect x="349" y="28" width="20" height="8" rx="2.2"/>
    <path d="M372.8 30v4a2.2 2.2 0 0 0 0-4z" fill-opacity=".45"/>
  </g>`;

/** A simulator screenshot from captures/, with its status bar swapped for a tidy one. `top` is the colour behind it. */
const capture = (name, top, tint = '#000') => `
  <image href="data:image/png;base64,${read(`./captures/${name}.png`, 'base64')}" width="402" height="874"/>
  <rect width="402" height="54" fill="${top}"/>
  ${statusBar(tint)}`;

/** The player from mobile/src/app/player.tsx, a quarter of the way through a meditation. `chrome` adds everything around it. */
function player(chrome) {
  const height = 874;
  const ground = height * 0.576;
  const horizon = ground + 34;
  const progress = 0.25;
  const angle = Math.PI * (1 - progress);
  const sunX = 201 + 160 * Math.cos(angle);
  const sunY = horizon - 330 * Math.sin(angle);
  const arc = `M41 ${horizon}A160 330 0 0 1`;
  const skip = (cx, forward) => `
    <g transform="translate(${cx - 22} 764)" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round">
      <g ${forward ? 'transform="translate(44 0) scale(-1 1)"' : ''}><path d="M10 13.5A15.5 15.5 0 1 0 22 7.5h-3"/><path d="M23.5 2.5L18 7.5l5.5 5"/></g>
      <text x="22" y="27.5" text-anchor="middle" font-family="Inter" font-weight="600" font-size="13" fill="#fff" stroke="none">15</text>
    </g>`;
  return `
        <rect width="402" height="${height}" fill="${skies[1]}"/>
        <path d="${arc} 361 ${horizon}" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" stroke-dasharray=".1 11"/>
        <path d="${arc} ${sunX} ${sunY}" fill="none" stroke="${color.sun}" stroke-width="5" stroke-linecap="round"/>
        <circle cx="${sunX}" cy="${sunY}" r="46" fill="${color.sun}"/>
        <path d="M0 ${horizon}Q201 ${ground - 34} 402 ${horizon}V${height}H0Z" fill="${color.land}"/>
        ${figure(201, ground - 170 + (196 * 562) / 567, 196)}
        ${chrome ? `${statusBar('#000')}
          <circle cx="42" cy="90" r="22" fill="#FDFCF4" fill-opacity=".75"/>
          <path transform="translate(31 79) scale(.9167)" d="M5 9l7 7 7-7" fill="none" stroke="${color.ink}" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>
          <text x="201" y="707" text-anchor="middle" font-family="Inter" font-size="15" fill="#fff">Thursday 24 December</text>` : ''}
        <g transform="translate(0 ${ground + 78})">
          <rect x="20" width="362" height="6" rx="3" fill="#fff" opacity=".35"/>
          <rect x="20" width="90" height="6" rx="3" fill="${color.sun}"/>
          <circle cx="116.5" cy="3" r="12" fill="${color.sun}"/>
          <text x="20" y="39" font-family="Inter" font-size="15" fill="#fff">2:05</text>
          <text x="382" y="39" font-family="Inter" font-size="15" fill="#fff" text-anchor="end">8:20</text>
        </g>
        <text x="201" y="685" text-anchor="middle" font-size="26" fill="#fff">Today’s meditation</text>
        ${skip(105)}
        <circle cx="201" cy="786" r="40" fill="${color.paper}"/>
        <path transform="translate(184 769) scale(1.4167)" d="M6 4h4v16H6zM14 4h4v16h-4z" fill="${color.land}"/>
        ${skip(297, true)}`;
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
      ${phone(2080, 190, 900, player(false))}
      <g font-size="218" fill="${color.ink}" letter-spacing="-5">
        <text x="838" y="1112">Meditation</text>
        <text x="838" y="1350">made for</text>
        <text x="838" y="1588">your day</text>
      </g>`,
  },
];

/** A 1206 by 2622 screenshot: a caption over a phone, standing in front of its own sky and hills. */
const screenshot = ({ caption, note, screen, backdrop, tint = color.ink, frame }) => `
  ${backdrop}
  <g text-anchor="middle" fill="${tint}">
    <g font-size="122" letter-spacing="-3">${caption.map((line, i) => `<text x="603" y="${236 + i * 134}">${line}</text>`).join('')}</g>
    ${note ? `<text x="603" y="462" font-size="54">${note}</text>` : ''}
  </g>
  ${phone(153, 566, 900, screen, frame)}`;

const hills = (back, front) => `
  <path d="M0 2010Q603 1770 1206 2010V2622H0Z" fill="${back}"/>
  <path d="M0 2330C300 2290 800 2400 1206 2300V2622H0Z" fill="${front}"/>`;
const day = hills(color.hill, color.land);
const night = hills(color.nightHill, color.nightGround);
const plain = (fill) => `<rect width="100%" height="100%" fill="${fill}"/>`;

const screenshots = {
  '1-player': screenshot({
    caption: ['Meditation made', 'for your day'],
    note: 'With Lucen+',
    screen: player(true),
    backdrop: sky(603, 1400, [660, 1010, 1330, 1700]) + day,
  }),
  '2-today': screenshot({
    caption: ['Start with how', 'you feel'],
    screen: capture('today', skies[2]),
    backdrop: plain(skies[3]) + day,
  }),
  '3-breathing': screenshot({
    caption: ['Breathe with', 'the sun'],
    screen: capture('breathing', color.nightHill, '#fff'),
    backdrop: plain(color.night) + night,
    tint: color.skin,
    frame: '#0C1C2C',
  }),
  '4-breathe': screenshot({
    caption: ['A breath for', 'any moment'],
    screen: capture('breathe', color.night, '#fff'),
    backdrop: plain(skies[4]) + night,
  }),
  // The calendar fills the width here, cut from the History screen.
  '5-history': `
    ${plain(color.cream)}
    <g text-anchor="middle" fill="${color.ink}" font-size="122" letter-spacing="-3"><text x="603" y="236">See your month</text><text x="603" y="370">in suns</text></g>
    <svg y="500" width="1206" height="1115" viewBox="0 205 1206 1115"><image href="data:image/png;base64,${read('./captures/history.png', 'base64')}" width="1206" height="2622"/></svg>
    <circle cx="603" cy="1985" r="290" fill="${color.sun}"/>
    <path d="M0 2290Q603 2070 1206 2290V2622H0Z" fill="${color.hill}"/>
    ${figure(603, 2330, 580)}`,
  '6-practice': screenshot({
    caption: ['Keep your', 'practice going'],
    screen: capture('practice', color.cream),
    backdrop: plain(skies[0]) + day,
  }),
};

// The two iPhone sizes App Store Connect asks for. The drawing is scaled to each.
const sizes = { 'iphone-6.3': [1206, 2622], 'iphone-6.9': [1320, 2868] };
for (const [folder, [width, height]] of Object.entries(sizes)) {
  mkdirSync(new URL(`screenshots/${folder}/`, import.meta.url), { recursive: true });
  for (const [name, drawing] of Object.entries(screenshots)) {
    images.push({
      file: `screenshots/${folder}/${name}.png`,
      width,
      height,
      drawing: `<svg width="${width}" height="${height}" viewBox="0 0 1206 2622" preserveAspectRatio="xMidYMid slice">${drawing}</svg>`,
    });
  }
}

const browser = await chromium.launch();
for (const { file, width, height, drawing } of images) {
  const page = await browser.newPage({ viewport: { width, height } });
  await page.setContent(`
    <style>
      ${fonts}
      body { margin: 0 }
      svg { display: block; font-family: Quicksand }
    </style>
    <svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}">${drawing}</svg>`);
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: fileURLToPath(new URL(file, import.meta.url)) });
  await page.close();
}
await browser.close();
