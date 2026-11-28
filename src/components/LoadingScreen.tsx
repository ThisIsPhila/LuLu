import { useEffect, useState } from 'react';
import { getSystemTheme, readAppPreferences, resolveAppTheme, type AppTheme } from '../services/appPreferences';
import './LoadingScreen.css';

export function LoadingScreen({ theme: providedTheme }: { theme?: AppTheme }) {
  const [systemTheme, setSystemTheme] = useState(getSystemTheme);
  useEffect(() => {
    const media = window.matchMedia('(prefers-color-scheme: dark)');
    const update = () => setSystemTheme(media.matches ? 'dark' : 'light');
    media.addEventListener?.('change', update);
    return () => media.removeEventListener?.('change', update);
  }, []);
  const theme = providedTheme ?? resolveAppTheme(readAppPreferences(), null, systemTheme);

  return (
    <main className={`lulu-loading-screen is-${theme}`} role="status" aria-live="polite">
      <div className="lulu-loading-notebook">
        <div className="lulu-loading-page">
          <img
            className="lulu-loading-wordmark"
            src={theme === 'dark' ? '/media/brand/lulu-wordmark-white.png' : '/media/brand/lulu-wordmark-black.png'}
            alt="LuLu"
          />
          <span className="lulu-loading-label">Opening your notebook…</span>
          <i className="lulu-loading-indicator" aria-hidden="true" />
        </div>
      </div>
    </main>
  );
}
