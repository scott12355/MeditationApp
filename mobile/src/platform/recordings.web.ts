import type { Recordings } from '../state/maker';

/** The browser preview streams instead of saving. */
const urls = new Map<string, string>();

export const recordingUri = (name: string) => urls.get(name)!;
export const recordings: Recordings & { removeAll(): void } = {
  has: (name) => urls.has(name),
  download: async (url, name) => void urls.set(name, url),
  removeAll: () => urls.clear(),
};
