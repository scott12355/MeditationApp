import { createAnalytics, screenPath } from '../umami';

function setup(respond: () => Promise<any> = async () => ({ json: async () => ({ cache: 'visit-1' }) }), umami: any = { url: 'https://stats.test', websiteId: 'w1' }) {
  const calls: { url: string; headers: any; body: any }[] = [];
  const analytics = createAnalytics({
    umami, userAgent: 'UA', screenSize: '402x874', language: 'en-GB', version: '3.0.0',
    fetch: (async (url: string, init: any) => {
      calls.push({ url, headers: init.headers, body: JSON.parse(init.body) });
      return respond();
    }) as any,
  });
  return { analytics, calls, settle: () => new Promise((r) => setTimeout(r, 20)) };
}

test('sends nothing until allowed, and stops when turned off', async () => {
  const { analytics, calls, settle } = setup();
  analytics.screen('/today');
  await settle();
  expect(calls).toHaveLength(0);
  analytics.allow(true);
  analytics.screen('/today');
  await settle();
  expect(calls).toHaveLength(1);
  analytics.screen('/breathe');
  analytics.allow(false); // turned off with a count still waiting
  analytics.track('sign_in');
  await settle();
  expect(calls).toHaveLength(1);
});

test('a screen and an event carry only what Umami needs, in one visit', async () => {
  const { analytics, calls, settle } = setup();
  analytics.allow(true);
  analytics.screen('/breathing');
  analytics.track('breathing_started', { technique: 'Box Breathing' });
  await settle();
  const base = { website: 'w1', hostname: 'lucen.uk', url: '/breathing', screen: '402x874', language: 'en-GB', tag: '3.0.0' };
  expect(calls.map((c) => c.body)).toEqual([
    { type: 'event', payload: base },
    { type: 'event', payload: { ...base, name: 'breathing_started', data: { technique: 'Box Breathing' } } },
  ]);
  expect(calls[0].url).toBe('https://stats.test/api/send');
  expect(calls[0].headers['x-umami-cache']).toBeUndefined();
  expect(calls[1].headers).toMatchObject({ 'User-Agent': 'UA', 'x-umami-cache': 'visit-1' });
});

test('a failure is dropped and the next count still goes', async () => {
  let fail = true;
  const { analytics, calls, settle } = setup(async () => {
    if (fail) throw new TypeError('Network request failed');
    return { json: async () => ({}) };
  });
  analytics.allow(true);
  analytics.screen('/today');
  await settle();
  fail = false;
  analytics.screen('/history');
  await settle();
  expect(calls.map((c) => c.body.payload.url)).toEqual(['/today', '/history']);
});

test('a build with nowhere to send to stays silent', async () => {
  const { analytics, calls, settle } = setup(undefined, null);
  analytics.allow(true);
  analytics.screen('/today');
  await settle();
  expect(calls).toHaveLength(0);
});

test('screen names leave out groups and anything filled in', () => {
  expect(screenPath(['(tabs)'])).toBe('/today');
  expect(screenPath(['(tabs)', 'history'])).toBe('/history');
  expect(screenPath(['breathing', '[id]'])).toBe('/breathing');
  expect(screenPath(['verify'])).toBe('/verify');
});
