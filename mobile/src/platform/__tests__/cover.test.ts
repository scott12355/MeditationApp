import { Asset } from 'expo-asset';

import { coverFor } from '../cover';

jest.mock('expo-asset', () => ({ Asset: { fromModule: jest.fn() } }));
const fromModule = Asset.fromModule as jest.Mock;
const found = (localUri: string | null) => fromModule.mockReturnValue({ downloadAsync: async () => ({ localUri, uri: 'https://web/cover.jpg' }) });

test('gives the lock screen a picture on the phone', async () => {
  found('file:///cover.jpg');
  await expect(coverFor(2)).resolves.toBe('file:///cover.jpg');
});

test('a day with no mood uses the same sky as the player', async () => {
  found('file:///cover.jpg');
  await coverFor(4);
  await coverFor(null);
  expect(fromModule.mock.calls.at(-1)).toEqual(fromModule.mock.calls.at(-2));
});

test('a picture that will not load does not stop the meditation', async () => {
  fromModule.mockReturnValue({ downloadAsync: async () => Promise.reject(new Error('gone')) });
  await expect(coverFor(1)).resolves.toBeUndefined();
});
