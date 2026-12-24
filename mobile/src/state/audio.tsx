import { createAudioPlayer, setAudioModeAsync, useAudioPlayerStatus, type AudioPlayer } from 'expo-audio';
import { createContext, use, useCallback, useEffect, useMemo, useState, type PropsWithChildren } from 'react';

import type { SavedMeditation } from '../db/store';
import { longDay, dayKey } from '../lib/dates';
import { analytics } from '../platform/analytics';
import { coverFor } from '../platform/cover';
import { recordingUri } from '../platform/recordings';
import { useData } from './data';

export type Track = { id: string; day: string; title: string };

type Audio = {
  player: AudioPlayer;
  track: Track | null;
  loading: boolean;
  problem: string | null;
  play(m: SavedMeditation): Promise<void>;
  toggle(): void;
  skip(seconds: number): void;
  seek(seconds: number): void;
  close(): void;
};

const Context = createContext<Audio | null>(null);

export function useAudio() {
  const audio = use(Context);
  if (!audio) throw new Error('useAudio needs AudioProvider above it');
  return audio;
}

/** Where playback is. Kept apart from useAudio so only screens that show the position redraw with it. */
export function usePlayback() {
  const { player } = useAudio();
  const s = useAudioPlayerStatus(player);
  const duration = Number.isFinite(s.duration) ? s.duration : 0;
  return { playing: s.playing, position: s.currentTime, duration, progress: duration ? Math.min(1, s.currentTime / duration) : 0, left: Math.max(0, duration - s.currentTime) };
}

const LOCK_SCREEN = { showSeekForward: true, showSeekBackward: true, seekForwardIntervalSeconds: 15, seekBackwardIntervalSeconds: 15 };

export function AudioProvider({ children }: PropsWithChildren) {
  const { recordingFor, today, checkIns } = useData();
  const [player] = useState(() => createAudioPlayer(null, { updateInterval: 500 }));
  const [track, setTrack] = useState<Track | null>(null);
  const [loading, setLoading] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  useEffect(() => {
    setAudioModeAsync({ playsInSilentMode: true, shouldPlayInBackground: true, interruptionMode: 'doNotMix' }).catch(() => {});
    const sub = player.addListener('playbackStatusUpdate', (s) => {
      if (!s.didJustFinish) return;
      analytics.track('meditation_finished');
      player.pause();
      player.seekTo(0);
    });
    return () => {
      sub.remove();
      player.clearLockScreenControls();
      player.remove();
    };
  }, [player]);

  const close = useCallback(() => {
    player.pause();
    player.clearLockScreenControls();
    setTrack(null);
  }, [player]);

  const value = useMemo<Audio>(
    () => ({
      player, track, loading, problem, close,
      async play(m) {
        setProblem(null);
        if (track?.id === m.id) return player.play();
        const day = dayKey(new Date(m.createdAt));
        const next = { id: m.id, day, title: day === today ? 'Today’s meditation' : 'Your meditation' };
        player.pause();
        setTrack(next);
        setLoading(true);
        try {
          const [recording, artworkUrl] = await Promise.all([recordingFor(m), coverFor(checkIns.get(day)?.mood)]);
          player.replace({ uri: recordingUri(recording) });
          player.setActiveForLockScreen(true, { title: next.title, artist: 'Lucen', albumTitle: longDay(day), artworkUrl }, LOCK_SCREEN);
          player.play();
          analytics.track('meditation_played');
        } catch (e: any) {
          setTrack(null);
          setProblem(e.message);
        } finally {
          setLoading(false);
        }
      },
      toggle: () => (player.playing ? player.pause() : player.play()),
      skip: (s) => void player.seekTo(Math.max(0, Math.min(player.duration || 0, player.currentTime + s))),
      seek: (s) => void player.seekTo(s),
    }),
    [player, track, loading, problem, close, recordingFor, today, checkIns],
  );

  return <Context.Provider value={value}>{children}</Context.Provider>;
}
