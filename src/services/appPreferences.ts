export type AppTheme = 'light' | 'dark';
export type ThemePreference = AppTheme | 'system';
export type NotebookTheme = 'slate' | 'beige' | 'forest';

export const NOTEBOOK_THEMES: readonly {
  id: NotebookTheme;
  label: string;
  shortLabel: string;
  description: string;
  swatches: readonly [string, string, string];
}[] = [
  {
    id: 'slate',
    label: 'Slate Studio',
    shortLabel: 'SLATE',
    description: 'Cool studio desk with slate-teal hardcover and crisp paper.',
    swatches: ['#DCE5EC', '#284450', '#F8E79E'],
  },
  {
    id: 'beige',
    label: 'Warm Beige',
    shortLabel: 'BEIGE',
    description: 'Warm linen desk with walnut-stone cover and sage accents.',
    swatches: ['#E7E0D2', '#5C5245', '#7B896D'],
  },
  {
    id: 'forest',
    label: 'Deep Forest',
    shortLabel: 'FOREST',
    description: 'Light botanical desk with a deep green cover and archival paper.',
    swatches: ['#DCE7D9', '#25382C', '#8FA584'],
  },
];

const NOTEBOOK_THEME_STORAGE_KEY = 'lulu.notebook.theme';
let sessionNotebookTheme: NotebookTheme = 'slate';

export function isNotebookTheme(value: unknown): value is NotebookTheme {
  return value === 'slate' || value === 'beige' || value === 'forest';
}

export function readNotebookTheme(): NotebookTheme {
  try {
    const raw = localStorage.getItem(NOTEBOOK_THEME_STORAGE_KEY);
    if (isNotebookTheme(raw)) {
      sessionNotebookTheme = raw;
      return raw;
    }
  } catch {
    // Fall back to session theme if storage is unavailable.
  }
  return sessionNotebookTheme;
}

export function writeNotebookTheme(theme: NotebookTheme): void {
  sessionNotebookTheme = theme;
  try {
    localStorage.setItem(NOTEBOOK_THEME_STORAGE_KEY, theme);
  } catch {
    // Theme remains active for this session if local storage is unavailable.
  }
}

export type AppPreferences = {
  /** The device's saved choice. `system` means follow the OS. */
  theme: ThemePreference;
  /** False means this device has never made a theme choice. */
  themeSet: boolean;
  reduceMotion: boolean;
  startView?: 'home' | 'canvas';
  demoEntriesEnabled?: boolean;
};

const STORAGE_KEY = 'lulu.app-preferences.v1';
const DEFAULT_PREFERENCES: AppPreferences = { theme: 'system', themeSet: false, reduceMotion: false };
let sessionPreferences: AppPreferences = DEFAULT_PREFERENCES;

export function getSystemTheme(): AppTheme {
  return typeof window !== 'undefined' && window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

export function resolveAppTheme(
  preferences: AppPreferences,
  accountTheme: ThemePreference | null = null,
  systemTheme: AppTheme = getSystemTheme(),
): AppTheme {
  if (preferences.themeSet) return preferences.theme === 'system' ? systemTheme : preferences.theme;
  if (accountTheme) return accountTheme === 'system' ? systemTheme : accountTheme;
  return 'light';
}

function isThemePreference(value: unknown): value is ThemePreference {
  return value === 'system' || value === 'light' || value === 'dark';
}

export function readAppPreferences(): AppPreferences {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null');
    if (!value || typeof value !== 'object') return sessionPreferences;
    const stored = value as Record<string, unknown>;
    const hasNewPreference = typeof stored.themeSet === 'boolean' && isThemePreference(stored.theme);
    // Older builds persisted `light` automatically as their default. Treat that
    // legacy value as unset so a fresh upgrade uses the default appearance.
    const legacyTheme: ThemePreference = stored.theme === 'dark' ? 'dark' : 'system';
    sessionPreferences = {
      theme: hasNewPreference ? stored.theme as ThemePreference : legacyTheme,
      themeSet: hasNewPreference ? stored.themeSet as boolean : legacyTheme === 'dark',
      reduceMotion: stored.reduceMotion === true,
      startView: stored.startView === 'canvas' ? 'canvas' : 'home',
      demoEntriesEnabled: stored.demoEntriesEnabled !== false,
    };
    return sessionPreferences;
  } catch {
    return sessionPreferences;
  }
}

export function writeAppPreferences(preferences: AppPreferences): void {
  sessionPreferences = { ...preferences };
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(sessionPreferences));
  } catch {
    // Preferences remain usable for this app session if local storage is unavailable.
  }
}

const DESK_BG_BY_THEME: Record<AppTheme, Record<NotebookTheme, string>> = {
  light: { slate: '#DCE5EC', beige: '#E7E0D2', forest: '#E4E9E1' },
  dark: { slate: '#0D171E', beige: '#171410', forest: '#0E1611' },
};

export function syncThemeChrome(effectiveTheme: AppTheme, notebookTheme: NotebookTheme): void {
  if (typeof document === 'undefined') return;
  const color = DESK_BG_BY_THEME[effectiveTheme]?.[notebookTheme] ?? DESK_BG_BY_THEME.light.slate;
  document.documentElement.dataset.luluTheme = effectiveTheme;
  document.documentElement.dataset.notebookTheme = notebookTheme;
  document.documentElement.style.backgroundColor = color;
  if (document.body) document.body.style.backgroundColor = color;
  let meta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
  if (!meta) {
    meta = document.createElement('meta');
    meta.name = 'theme-color';
    document.head.appendChild(meta);
  }
  meta.content = color;
}
