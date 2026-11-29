# LuLu Notes local continuation, 29 November 2026

The integration branch advanced from `5ca5ae9` to code revision `f4be1ab`.

| Commit | Change |
| --- | --- |
| `9147d48` | Aligned Decisions and voice copy with available evidence. English and Afrikaans are the stated voice languages, with mixed-language quality still unverified. |
| `7b94291` | Added palette-specific shared accent and tab tokens. Full theme coverage and visual acceptance remain open. |
| `b0110aa` | Added neutral Android launcher aliases and exposed icon selection through mobile appearance settings. iOS retains its existing implementation. |
| `f9cd35f` | Opens a blank Daily planner when demo entries are disabled. Personal Daily edits use an account-specific device key. Existing demo-mode spreads are retained under their prior key. |
| `f4be1ab` | Replaced the two composer overflow controls with one labelled Entry options disclosure. |

On local macOS, the commit hook passed 16 app tests, 12 Firebase guard tests, the Firebase guard, app and demo builds, and 59 Functions tests. The app-only build verified 103 bundled files. Whitespace checks passed. Existing Framer Motion and bundle-size warnings remain. The Android bridge compiled with javac against Android SDK 36 and the existing Capacitor class jar. A manifest check confirmed four launcher aliases, one enabled by default, icon resources, and the auth callback. Launcher behavior and packaging still need verification on Android.

Functions tests cover email rendering, mocked sending, and failure conditions. Live delivery and the owner's account passkey enrollment, sign-in, and private reveal remain unverified. The earlier iOS build attempt reached signing and still requires an accepted Apple account session and valid provisioning. No deployment, publication, provider inference, or push took place in this continuation.

Relative demo weeks and dates, Home focus alignment, Daily locking and canvas elements, Story turns, Library and Insights spreads, composer processing and inline Lu, and the shared Support catalogue remain open. The delegated relative-week and composer passes returned without implementation. The narrow local changes above do not satisfy the whole brief.
