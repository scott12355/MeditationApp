import { openStore } from '../store';
import { nodeDb } from './nodeDb';

test('permission for the AI is kept for each person, and can be taken back', async () => {
  const store = await openStore(nodeDb());
  expect(await store.agreedWriter('u1')).toBeNull();
  await store.setAgreedWriter('u1', 'claude-bedrock');
  expect(await store.agreedWriter('u1')).toBe('claude-bedrock');
  expect(await store.agreedWriter('u2')).toBeNull();
  await store.setAgreedWriter('u1', null);
  expect(await store.agreedWriter('u1')).toBeNull();
});

test('deleting an account forgets its permission and nobody else’s', async () => {
  const store = await openStore(nodeDb());
  await store.setAgreedWriter('u1', 'claude-bedrock');
  await store.setAgreedWriter('u2', 'claude-bedrock');
  await store.setSetting('sound', 'rain');
  await store.forget('u1');
  expect(await store.agreedWriter('u1')).toBeNull();
  expect(await store.agreedWriter('u2')).toBe('claude-bedrock');
  expect(await store.getSetting('sound')).toBe('rain');
});
