import { AuthError, NetworkError } from '../cognito';
import { ApiError, createLucenApi } from '../lucen';

const reply = (json: any, status = 200) => new Response(JSON.stringify(json), { status });
function setup(replies: (Response | Error)[], refresh = async () => 'new-token') {
  const seen: { auth: string; body: any }[] = [];
  let token = 'old-token';
  const refreshes: string[] = [];
  const api = createLucenApi({
    url: 'https://api.test/graphql',
    token: async () => token,
    refresh: async (stale) => { refreshes.push(stale); return (token = await refresh()); },
    fetch: (async (_u: any, i: any) => {
      seen.push({ auth: i.headers.Authorization, body: JSON.parse(i.body) });
      const r = replies.shift()!;
      if (r instanceof Error) throw r;
      return r;
    }) as any,
  });
  return { api, seen, refreshes };
}
const failure = async (p: Promise<unknown>) => p.then(() => null, (e) => e);
const empty = () => reply({ data: { listUserMeditationSessions: [] } });

test('sends the access token as a bearer', async () => {
  const { api, seen } = setup([empty()]);
  await api.meditations('u1');
  expect(seen[0].auth).toBe('Bearer old-token');
  expect(seen[0].body.variables).toEqual({ userID: 'u1' });
});

test('refreshes once on 401 and tries again', async () => {
  const { api, seen } = setup([reply({}, 401), empty()]);
  expect(await api.meditations('u1')).toEqual([]);
  expect(seen.map((s) => s.auth)).toEqual(['Bearer old-token', 'Bearer new-token']);
});

test('gives up after a second 401', async () => {
  expect(await failure(setup([reply({}, 401), reply({}, 401)]).api.meditations('u1'))).toBeInstanceOf(AuthError);
});

test('treats an Unauthorized GraphQL error type with HTTP 401 body the same way', async () => {
  const { api } = setup([reply({ errors: [{ errorType: 'UnauthorizedException', message: 'Token has expired.' }] }, 401), empty()]);
  expect(await api.meditations('u1')).toEqual([]);
});

test('GraphQL errors and lost connections are told apart', async () => {
  expect(await failure(setup([reply({ data: null, errors: [{ message: 'boom' }] })]).api.meditations('u1'))).toBeInstanceOf(ApiError);
  expect(await failure(setup([new TypeError('Network request failed')]).api.meditations('u1'))).toBeInstanceOf(NetworkError);
  expect(await failure(setup([reply({}, 500)]).api.meditations('u1'))).toBeInstanceOf(NetworkError);
});

test('meditations are mapped, skipping empty rows', async () => {
  const { api } = setup([reply({ data: { listUserMeditationSessions: [null, { sessionID: 's', userID: 'u1', timestamp: 1700000000000, audioPath: null, status: 'COMPLETED' }] } })]);
  expect(await api.meditations('u1')).toEqual([{ id: 's', createdAt: 1700000000000, status: 'COMPLETED' }]);
});

test('check-ins keep the backend’s argument name and shape', async () => {
  const { api, seen } = setup([reply({ data: { addUserDailyInsights: { userID: 'u1' } } })]);
  await api.saveCheckIn('u1', { day: '2026-12-24', notes: 'Hi', mood: 4 });
  expect(seen[0].body.variables).toEqual({ UserDailyInsightsInput: { userID: 'u1', date: '2026-12-24', notes: 'Hi', mood: 4 } });
});

test('breathing uploads use the sync mutation with ISO times', async () => {
  const { api, seen } = setup([reply({ data: { syncBreathingSessions: [{ id: 'b' }] } })]);
  await api.syncBreathing('u1', [{ id: 'b', techniqueId: 1, techniqueName: 'Box', startedAt: 0, endedAt: 1000, completedCycles: 1, totalCycles: 8, seconds: 19, completed: false, updatedAt: 1000 }]);
  expect(seen[0].body.query).toContain('$sessions: [SyncBreathingSessionInput!]!');
  expect(seen[0].body.variables.sessions[0]).toEqual({
    id: 'b', userID: 'u1', startTime: '1970-01-01T00:00:00.000Z', endTime: '1970-01-01T00:00:01.000Z', techniqueId: 1, techniqueName: 'Box',
    completedCycles: 1, totalCycles: 8, duration: 19, isCompleted: false, wasInterrupted: true, createdAt: '1970-01-01T00:00:00.000Z', updatedAt: '1970-01-01T00:00:01.000Z',
  });
});

test('reads every page of breathing sessions', async () => {
  const row = (id: string) => ({ id, techniqueId: 1, techniqueName: 'Box', startTime: '2026-12-24T09:00:00Z', endTime: null, completedCycles: 1, totalCycles: 8, duration: 19, isCompleted: true, updatedAt: '2026-12-24T09:01:00Z' });
  const page = (id: string, nextToken: string | null) => reply({ data: { listUserBreathingSessions: { items: [row(id)], nextToken } } });
  const { api } = setup([page('a', 't'), page('b', null)]);
  expect((await api.breathing('u1')).map((b) => b.id)).toEqual(['a', 'b']);
});

test('asks for a meditation with the phone’s date and the proof of purchase', async () => {
  const { api, seen } = setup([reply({ data: { createMeditationSession: { sessionID: 's', userID: 'u1', timestamp: 5, status: 'REQUESTED' } } })]);
  expect(await api.createMeditation('u1', '2026-12-24', 'proof')).toEqual({ id: 's', createdAt: 5, status: 'REQUESTED' });
  expect(seen[0].body.variables).toEqual({ userID: 'u1', day: '2026-12-24', purchase: 'proof' });
});

test('a refusal keeps the backend’s code for the screen', async () => {
  const { api } = setup([reply({ data: { createMeditationSession: null }, errors: [{ errorType: 'NoFreeMeditation', message: 'Next week.' }] })]);
  expect(await failure(api.createMeditation('u1', '2026-12-24', null))).toMatchObject({ code: 'NoFreeMeditation', message: 'Next week.' });
});

test('reads how many free meditations are left, and the AI they agreed to', async () => {
  const { api } = setup([reply({ data: { getMeditationAllowance: { freeLeft: 4, nextFreeDay: null, agreedWriter: 'claude-bedrock' } } })]);
  expect(await api.allowance('u1')).toEqual({ freeLeft: 4, nextFreeDay: null, agreedWriter: 'claude-bedrock' });
});

test('saves the AI they agreed to, and takes it back', async () => {
  const { api, seen } = setup([reply({ data: { setAgreedWriter: 'claude-bedrock' } }), reply({ data: { setAgreedWriter: null } })]);
  await api.setAgreedWriter('u1', 'claude-bedrock');
  await api.setAgreedWriter('u1', null);
  expect(seen.map((s) => s.body.variables)).toEqual([{ userID: 'u1', writer: 'claude-bedrock' }, { userID: 'u1', writer: null }]);
});
