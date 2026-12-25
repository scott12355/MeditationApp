/**
 * Walks through the browser build of Lucen at iPad and iPhone Duo sizes and saves the screens in captures/.
 * Uses the stand-in backend, so nothing real is touched. See README.md for how to run it.
 */
import { spawn } from 'node:child_process';
import { mkdirSync, readFileSync } from 'node:fs';
import http from 'node:http';
import { extname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const here = (path) => fileURLToPath(new URL(path, import.meta.url));
const dist = here('../mobile/dist');

// Points, scale and safe areas. iPhone Duo keeps its controls down the right-hand side.
const devices = {
  ipad: { width: 1376, height: 1032, scale: 2, insets: { top: 32, bottom: 20, left: 0, right: 0 } },
  'duo-open': { width: 951, height: 669, scale: 3, insets: { top: 0, bottom: 21, left: 0, right: 84 } },
  'duo-closed': { width: 466, height: 678, scale: 3, insets: { top: 0, bottom: 21, left: 0, right: 84 } },
};

const types = { '.html': 'text/html', '.js': 'text/javascript', '.wasm': 'application/wasm', '.ttf': 'font/ttf', '.png': 'image/png', '.jpg': 'image/jpeg', '.m4a': 'audio/mp4' };
const site = http.createServer((req, res) => {
  const path = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  const file = extname(path) && !path.includes('..') ? path : '/index.html';
  try {
    const body = readFileSync(dist + file);
    res.writeHead(200, { 'Content-Type': types[extname(file)] ?? 'application/octet-stream', 'Cross-Origin-Opener-Policy': 'same-origin', 'Cross-Origin-Embedder-Policy': 'credentialless' }).end(body);
  } catch {
    res.writeHead(404).end();
  }
});
await new Promise((done) => site.listen(8088, done));

/** Eight minutes and twenty seconds of silence, about as long as a real meditation. */
function quiet() {
  const rate = 8000;
  const size = rate * 500;
  const wav = Buffer.alloc(44 + size, 128);
  wav.write('RIFF', 0);
  wav.writeUInt32LE(36 + size, 4);
  wav.write('WAVEfmt ', 8);
  wav.writeUInt32LE(16, 16);
  wav.writeUInt16LE(1, 20);
  wav.writeUInt16LE(1, 22);
  wav.writeUInt32LE(rate, 24);
  wav.writeUInt32LE(rate, 28);
  wav.writeUInt16LE(1, 32);
  wav.writeUInt16LE(8, 34);
  wav.write('data', 36);
  wav.writeUInt32LE(size, 40);
  return wav;
}

const recording = quiet();
const browser = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });

async function walk(name, { width, height, scale, insets }) {
  // A fresh backend each time, so one device's check-in doesn't show up on the next.
  const backend = spawn('node', [here('../mobile/e2e/server.mjs')], { stdio: ['ignore', 'pipe', 'inherit'] });
  await new Promise((ready) => backend.stdout.once('data', ready));
  backend.stdout.resume();
  const folder = here(`captures/${name}`);
  mkdirSync(folder, { recursive: true });
  const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: scale, locale: 'en-GB', timezoneId: 'Europe/London' });
  const page = await context.newPage();
  page.setDefaultTimeout(30000);
  const cdp = await context.newCDPSession(page);
  await cdp.send('Emulation.setSafeAreaInsetsOverride', { insets });
  // Browsers only skip ahead in a recording that can be fetched in parts.
  await page.route('**/audio/*', (route) => {
    const from = Number(route.request().headers().range?.match(/bytes=(\d+)/)?.[1] ?? 0);
    const headers = { 'Accept-Ranges': 'bytes', 'Content-Range': `bytes ${from}-${recording.length - 1}/${recording.length}`, 'Access-Control-Allow-Origin': '*', 'Cross-Origin-Resource-Policy': 'cross-origin' };
    return route.fulfill({ status: 206, contentType: 'audio/wav', body: recording.subarray(from), headers });
  });
  const shot = (file) => page.screenshot({ path: `${folder}/${file}.png` });
  /** Without the browser's stand-in tab bar, which doesn't look like Apple's. */
  const tabShot = async (file) => {
    const hidden = await page.addStyleTag({ content: 'div:has(> [role=tab]) { display: none !important }' });
    await page.waitForTimeout(700);
    await shot(file);
    await hidden.evaluate((style) => style.remove());
  };
  const press = (label) => page.getByRole('button', { name: label, exact: true }).last().click();
  const tab = (label) => page.getByRole('tab', { name: label }).click();
  const settle = () => page.waitForTimeout(1500);

  try {
    await page.goto('http://localhost:8088/');
    await press('Next');
    await press('Next');
    await press('Not now');
    await page.getByLabel('Email').last().fill('alex@example.com');
    await page.getByLabel('Password').last().fill('Abcdef1!');
    await press('Sign in');
    await page.getByText('How are you feeling?').waitFor();
    await settle();
    await tabShot('today');

    await tab('Breathe');
    await settle();
    await tabShot('breathe');
    await press('Start 4-7-8 Technique');
    await settle();
    await press('Start');
    await page.getByText('Hold', { exact: true }).last().waitFor();
    await page.waitForTimeout(1200);
    await shot('breathing');
    await press('End session');
    await page.getByText('5 days in a row').last().click();
    await settle();
    await shot('practice');
    await page.goBack();

    await tab('History');
    await page.getByRole('button', { name: /, great$/ }).first().click();
    await settle();
    await tabShot('history');

    await tab('Settings');
    await press('See plans');
    await press('Start free trial');
    await settle();
    await tab('Today');
    await page.getByRole('radio', { name: 'Good' }).click();
    await page.getByLabel('What’s been happening?').last().fill('A walk at lunch helped.');
    await page.getByRole('checkbox', { name: /AI can use my moods/ }).last().click();
    await press('Create my meditation');
    await page.getByText('Your meditation is ready').waitFor();
    await press('Play');
    await page.getByRole('button', { name: 'Pause' }).last().waitFor();
    for (let i = 0; i < 8; i++) {
      await press('Forward 15 seconds');
      await page.waitForTimeout(300);
    }
    await settle();
    await shot('player');
    console.log(`${name}: done`);
  } catch (error) {
    await shot('stopped-here');
    throw new Error(`${name}: ${error.message}`);
  } finally {
    await context.close();
    backend.kill();
    await new Promise((gone) => backend.once('exit', gone));
  }
}

// One at a time, because the stand-in backend has one address.
const wanted = process.argv.slice(2);
try {
  for (const [name, device] of Object.entries(devices)) if (!wanted.length || wanted.includes(name)) await walk(name, device);
} finally {
  await browser.close();
  site.close();
}
