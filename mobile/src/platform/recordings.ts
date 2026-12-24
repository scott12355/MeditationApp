import { Directory, File, Paths } from 'expo-file-system';

import { NetworkError } from '../api/cognito';
import type { Recordings } from '../state/maker';

const folder = () => new Directory(Paths.document, 'meditations');

export const recordingUri = (name: string) => new File(folder(), name).uri;

/** Meditations are kept on the phone so they play without a connection. */
export const recordings: Recordings & { removeAll(): void } = {
  has: (name) => new File(folder(), name).exists,
  async download(url, name) {
    if (!folder().exists) folder().create({ intermediates: true });
    // Finish under another name first, so half a file is never mistaken for a whole one.
    const part = new File(folder(), `${name}.part`);
    if (part.exists) part.delete();
    try {
      await File.downloadFileAsync(url, part);
    } catch {
      if (part.exists) part.delete();
      throw new NetworkError('The recording didn’t download. Check your connection and try again.');
    }
    const done = new File(folder(), name);
    if (done.exists) done.delete();
    await part.move(done);
  },
  removeAll() {
    if (folder().exists) folder().delete();
  },
};
