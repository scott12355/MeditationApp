import type { SoundId } from '../state/app';

export const sounds: { id: SoundId; label: string; premium: boolean; file: number | null }[] = [
  { id: 'none', label: 'No sound', premium: false, file: null },
  { id: 'ambient', label: 'Ambient', premium: false, file: require('../../assets/audio/ambient.m4a') },
  { id: 'nature', label: 'Nature', premium: true, file: require('../../assets/audio/nature.m4a') },
  { id: 'rain', label: 'Rain', premium: true, file: require('../../assets/audio/rain.m4a') },
  { id: 'ocean', label: 'Ocean waves', premium: true, file: require('../../assets/audio/ocean.m4a') },
];
