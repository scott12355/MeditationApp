import { Asset } from 'expo-asset';

import { moodOf } from '../ui/theme';

const covers = {
  1: require('../../assets/artwork/mood-1.jpg'),
  2: require('../../assets/artwork/mood-2.jpg'),
  3: require('../../assets/artwork/mood-3.jpg'),
  4: require('../../assets/artwork/mood-4.jpg'),
  5: require('../../assets/artwork/mood-5.jpg'),
};

/** The picture for the lock screen: the day's sky, as in the player. Playing matters more, so a missing picture is not an error. */
export async function coverFor(mood: number | null | undefined): Promise<string | undefined> {
  try {
    const cover = await Asset.fromModule(covers[moodOf(mood)?.value ?? 4]).downloadAsync();
    return cover.localUri ?? cover.uri;
  } catch {
    return undefined;
  }
}
