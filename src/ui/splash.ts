import { useLayoutEffect } from 'react';
import { DEFAULT_ACCENT } from '../logic/types';
import { accentShades } from './appearance';
import { useAccent, type ThemeControl } from './hooks';

/**
 * The loading screen is in index.html, which shows it before the app starts. The app's colour is
 * saved in the owner's account, so a copy stays on the device for the time before that is loaded.
 */
const KEY = 'splash';

/** Keeps the owner's colour for the next start; null brings the default back. */
export function rememberAccent(accent: string | null) {
  try {
    if (accent === null) return localStorage.removeItem(KEY);
    // The same in both themes.
    const { fill, onFill } = accentShades(accent, 'light');
    localStorage.setItem(KEY, `${fill} ${onFill}`);
  } catch {
    // Storage can be blocked; the loading screen is then green.
  }
}

function rememberedAccent(): string {
  try {
    return localStorage.getItem(KEY)?.split(' ')[0] ?? DEFAULT_ACCENT;
  } catch {
    return DEFAULT_ACCENT;
  }
}

/** Colours of the loading screen, the same in both themes. */
export const splashColors = () => accentShades(rememberedAccent(), 'light');

/** Covers the screen for as long as it is rendered, then fades out. */
export function Splash({ theme }: { theme: ThemeControl['theme'] }) {
  useAccent(rememberedAccent(), theme);
  useLayoutEffect(() => {
    const splash = document.getElementById('splash');
    splash?.classList.remove('is-hidden');
    return () => splash?.classList.add('is-hidden');
  }, []);
  return null;
}
