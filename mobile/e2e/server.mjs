/**
 * A stand-in for Cognito and AppSync, so the app can be driven end to end without touching anyone's real account.
 * Run it with `node e2e/server.mjs`, then build with EXPO_PUBLIC_LUCEN_MOCK_URL=http://localhost:9099.
 */
import { createReadStream, statSync } from 'node:fs';
import http from 'node:http';

import { fakeCognito } from '../src/api/__tests__/fakeCognito.ts';

const PORT = 9099;
const audio = new URL('../assets/audio/ocean.m4a', import.meta.url);
const userID = 'u1';
const cognito = fakeCognito('eu-west-1_FDo9Q79jx', [
  { sub: userID, email: 'alex@example.com', password: 'Abcdef1!', given_name: 'Alex', family_name: 'Morgan', confirmed: true },
]);

const daysAgo = (n) => {
  const d = new Date();
  d.setDate(d.getDate() - n);
  d.setHours(9, 0, 0, 0);
  return d;
};
const key = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

const moods = [null, 4, 3, 2, 3, 4, 3, null, 2, 1, 3, 4, 5, 4, 3, null, 3, 2, 4, 4, 5, 3, 4];
let checkIns = moods.flatMap((mood, i) => (mood ? [{ userID, date: key(daysAgo(i)), notes: 'Quiet day. Finished the book.', mood }] : []));
const meditations = moods.flatMap((mood, i) => (mood ? [{ sessionID: `m${i}`, userID, timestamp: daysAgo(i).getTime(), status: 'COMPLETED' }] : []));
const breathing = [1, 2, 3, 4, 5].map((i) => ({
  id: `b${i}`, techniqueId: 2, techniqueName: 'Box Breathing', startTime: daysAgo(i).toISOString(), endTime: null,
  completedCycles: 10, totalCycles: 10, duration: 160, isCompleted: true, updatedAt: daysAgo(i).toISOString(),
}));
let checks = 0;
let freeLeft = 5;
let agreedWriter = null;

const resolvers = {
  listUserMeditationSessions: () => meditations,
  listUserDailyInsights: () => checkIns,
  listUserBreathingSessions: () => ({ items: breathing, nextToken: null }),
  addUserDailyInsights: ({ UserDailyInsightsInput: entry }) => {
    checkIns = [...checkIns.filter((c) => c.date !== entry.date), entry];
    return entry;
  },
  getMeditationAllowance: () => ({ freeLeft, nextFreeDay: null, agreedWriter }),
  setAgreedWriter: ({ writer }) => (agreedWriter = writer),
  createMeditationSession: ({ purchase }) => {
    if (!purchase) freeLeft--;
    const made = { sessionID: 'new', userID, timestamp: Date.now(), status: 'REQUESTED' };
    meditations.push(made);
    return made;
  },
  getMeditationSessionStatus: ({ sessionID }) => {
    const m = meditations.find((x) => x.sessionID === sessionID);
    // The app asks every 3 seconds. The tour waits up to 15 for the screen to stop moving after a tap, and this one never does.
    if (++checks >= 10) m.status = 'COMPLETED';
    return { status: m.status, errorMessage: null };
  },
  getMeditationSessionPresignedUrl: ({ sessionID }) => ({ presignedUrl: `http://localhost:${PORT}/audio/${sessionID}` }),
  syncBreathingSessions: ({ sessions }) => (breathing.push(...sessions), sessions),
  deleteUserAccount: () => ({ status: 'REQUESTED' }),
};

const headers = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': '*' };

http
  .createServer(async (req, res) => {
    const send = (status, json) => res.writeHead(status, { ...headers, 'Content-Type': 'application/json' }).end(JSON.stringify(json));
    if (req.method === 'OPTIONS') return res.writeHead(204, headers).end();
    if (req.url.startsWith('/audio/')) {
      res.writeHead(200, { ...headers, 'Content-Type': 'audio/mp4', 'Content-Length': statSync(audio).size });
      return createReadStream(audio).pipe(res);
    }
    let text = '';
    for await (const chunk of req) text += chunk;
    const body = JSON.parse(text || '{}');
    if (req.url === '/cognito') {
      const operation = req.headers['x-amz-target'].split('.')[1];
      const { status, json } = cognito.handle(operation, body);
      console.log(operation, status);
      return send(status, json);
    }
    if (!req.headers.authorization?.startsWith(`Bearer access-`)) return send(401, {});
    const name = body.query.match(/\)\s*{\s*(\w+)/)[1];
    console.log(name);
    send(200, { data: { [name]: resolvers[name](body.variables) } });
  })
  .listen(PORT, () => console.log(`Stand-in backend on http://localhost:${PORT}`));
