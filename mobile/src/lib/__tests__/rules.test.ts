import { creationBlock, sessionForDay } from '../today';
import { emailProblem, passwordRules } from '../validation';
import { clock, minutesLabel, spokenDuration } from '../format';

const m = (id: string, status: 'REQUESTED' | 'COMPLETED' | 'FAILED', at: number) => ({ id, status, createdAt: at });
const nine = new Date(2026, 11, 24, 9).getTime();

test('a finished session wins over a newer request or failure', () => {
  const list = [m('a', 'COMPLETED', nine), m('b', 'REQUESTED', nine + 5), m('c', 'FAILED', nine + 9)];
  expect(sessionForDay(list, '2026-12-24')?.id).toBe('a');
});
test('a pending request wins over a failure', () => {
  expect(sessionForDay([m('b', 'REQUESTED', nine), m('c', 'FAILED', nine + 9)], '2026-12-24')?.id).toBe('b');
});
test('the newest of equals is used, and other days are ignored', () => {
  expect(sessionForDay([m('a', 'COMPLETED', nine), m('b', 'COMPLETED', nine + 1)], '2026-12-24')?.id).toBe('b');
  expect(sessionForDay([m('a', 'COMPLETED', nine)], '2026-12-23')).toBeNull();
});

const ok = { online: true, open: true, notes: 'Long day', aiAllowed: true, session: null };
test('says what stops a meditation being created', () => {
  expect(creationBlock(ok)).toBeNull();
  expect(creationBlock({ ...ok, notes: '  ' })).toBe('notes');
  expect(creationBlock({ ...ok, open: false })).toBe('plus');
  expect(creationBlock({ ...ok, open: false, notes: '', online: false })).toBe('plus');
  expect(creationBlock({ ...ok, online: false })).toBe('offline');
  expect(creationBlock({ ...ok, aiAllowed: false })).toBe('permission');
  expect(creationBlock({ ...ok, aiAllowed: false, open: false })).toBe('plus');
  expect(creationBlock({ ...ok, session: m('a', 'COMPLETED', 1) })).toBe('exists');
  expect(creationBlock({ ...ok, session: m('a', 'REQUESTED', 1) })).toBe('exists');
  expect(creationBlock({ ...ok, session: m('a', 'FAILED', 1) })).toBeNull();
});

test('password rules match the sign-in service', () => {
  const unmet = (p: string) => passwordRules(p).filter((r) => !r.met).map((r) => r.id);
  expect(unmet('Abcdef1!')).toEqual([]);
  expect(unmet('abc')).toEqual(['length', 'upper', 'digit', 'symbol']);
  expect(unmet('ABCDEFG1 ')).toEqual(['lower', 'symbol']);
});
test('email check catches the obvious mistakes only', () => {
  expect(emailProblem('a@b.co')).toBeNull();
  expect(emailProblem('')).toBe('Enter your email address.');
  expect(emailProblem('ab.co')).toBe('That doesn’t look like an email address.');
});

test('durations', () => {
  expect(clock(65)).toBe('1:05');
  expect(clock(-1)).toBe('0:00');
  expect(minutesLabel(152)).toBe('3 min');
  expect(minutesLabel(20)).toBe('1 min');
  expect(spokenDuration(5400)).toBe('1 h 30 min');
  expect(spokenDuration(0)).toBe('0 min');
});
