# FernFlower 3 – client GUI

Glass-style client GUI for Rivals: login screen and accounts, watermark, keybinds, **Combat**, **Players**,
**Render** and **Music** tabs, player profiles, license management, theme editor and configs.

> Cheat modules (Aimbot, ESP, Fly, …) are **visual toggles only**. They do not connect to any game.
> The login system, licenses, themes and the whole **Music** tab really work.

## Run it

- **Quick look:** open `index.html` in Chrome, Edge or Firefox.
- **With Spotify and online lyrics:** run `start.bat` (Windows) or `start.sh` (macOS/Linux).
  It serves the folder at **http://127.0.0.1:5173/** and opens the browser.
  (Spotify only accepts a real `http://127.0.0.1` address, not a `file://` page.)

## Login system

- First launch: create the **owner** account. The owner gets a Lifetime license and the Licenses tab.
- Everyone else creates an account with a **license key** from the owner
  (or with no key, if the owner already issued a license to that exact username).
- Passwords are salted and hashed with **PBKDF2-SHA256** (150,000 rounds). Plain passwords are never stored.
- **Remember me** keeps you signed in; without it the session ends when the tab closes.
- 5 wrong passwords lock the account for 30 seconds.
- Change your password in *Profile → Edit profile*. **Sign out** is in the sidebar.
- Owner: *Licenses → Accounts* lists every account, can make users admins, unlock or delete them.
- Each account has its own modules, keys, theme, configs and profile.
- Everything is stored in this browser (`localStorage`). For accounts shared across computers
  you would need a server.

## Music (real, not a mock-up)

Pick the source in *Music → Now playing*:

- **Demo:** “Fern Light”, an original loop generated live with Web Audio, with built-in synced lyrics.
- **Local files:** drop MP3/M4A/OGG/WAV/FLAC files.
  - Title, artist and cover are read from ID3 tags.
  - Synced lyrics come from an `.lrc` file with the same name, or from LRCLIB.
- **Spotify:** shows what you are playing in any Spotify app, with synced lyrics from LRCLIB.
  1. Run `start.bat`.
  2. Create an app at https://developer.spotify.com/dashboard and tick *Web API*.
  3. Add the Redirect URI `http://127.0.0.1:5173/`.
  4. Paste the app's **Client ID** in the Music tab and press **Connect**.

  This uses Spotify's PKCE login, so no client secret is needed.
  Play, pause, skip and seek need Spotify Premium.

Overlays:

- **Spotify 3D:** a draggable 3D now-playing card that tilts with the mouse.
  - Spinning vinyl, cover-colored glow and a real audio visualizer for Demo and local files.
  - Size slider.
- **Lyrics 3D:** synced lyrics in 3D space.
  - Styles: Wheel, Tilt and Float.
  - Karaoke fill on the current line.
  - Text size, visible lines, depth, highlight color and a ±3 s sync offset.

## Other features

- **Licenses** (owner/admin):
  - Issue 7 days, 1/3/6 months, 1 year or Lifetime to a username, or generate keys to give away.
  - Extend, suspend (time stops), delete, filter and search.
- **Profile:** avatar, banner, status, bio, license ring with days left, stats, activity chart, achievements.
- **Players:** click a player for a slide-in profile with stats, weapons, recent matches and actions.
- **Theme:**
  - 8 presets with smooth color transitions. The scene behind the menu follows the theme.
  - Full color picker, glass opacity and blur, edge brightness, radius, density, animation speed, background.
- **Shortcuts:** Right Shift toggles the menu, `/` searches, Esc closes. Windows are draggable.

## Files

```
index.html   – page structure and the illustrated game scene (SVG)
style.css    – glass look, controls, login, music overlays, phone layout
app.js       – logic: login, modules, licenses, profile, theme, music engine, Spotify, lyrics
icons.js     – Lucide icons (ISC license)
start.bat    – Windows: runs server.ps1 (local server on 127.0.0.1:5173)
server.ps1   – tiny PowerShell static server, localhost only
start.sh     – macOS/Linux: python3 -m http.server on 127.0.0.1:5173
```
