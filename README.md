# ZetaIPTV

<p align="center">
  <img src="apps/web/src/assets/icons/zetaiptv.ico" alt="ZetaIPTV" width="128" />
</p>

A Windows IPTV player focused on **Live TV only** — no movies, no series, no clutter. Built on top of Electron + Angular, with MPV bundled inside the installer for the best possible image quality and stream stability.

> ZetaIPTV is a personal fork of the original [iptvnator](https://github.com/4gray/iptvnator) project, customized for live-channel use (Xtream Codes, M3U, Stalker).

## Features

- 📺 **Live TV only** — Movies and Series surfaces are removed from the entire UI
- 🎬 **MPV is bundled** — no separate install needed, plays straight out of the box
- 🤖 **AI upscaling** with Anime4K v4 shaders (Mode A / B / C / Fast)
- ⚡ **Low-latency streaming** — `profile=low-latency` + minimal demuxer cache
- 🎛 **Quality settings panel** — hardware decode, debanding, sharpening, upscaling, brightness/contrast/saturation
- 🔄 **Reuse MPV instance** by default — channel switches feel instant
- 🎨 **Light theme** by default, custom ZetaIPTV branding
- 🌍 16 UI languages (Arabic, English, French, Spanish, etc.)
- 📡 Xtream Codes API + M3U/M3U8 + Stalker portal
- 📻 Radio playlist support with a dedicated audio player

## Download

Build it yourself (see below). The installer lands at `dist/executables/zetaiptv-<version>-windows-x64-setup.exe`.

## Build from source

Requirements: Node.js with pnpm (via Corepack)

```bash
corepack enable
pnpm install
```

### Heads-up before building

`vendor/mpv/win32-x64/mpv.exe` is **not committed** to this repo (113 MB, exceeds GitHub's file limit). Before building, download the Windows x64 build of mpv from <https://sourceforge.net/projects/mpv-player-windows/files/64bit/> and place `mpv.exe` at:

```
vendor/mpv/win32-x64/mpv.exe
```

### Run in development

```bash
pnpm run serve:backend
```

### Build the installer

```bash
pnpm run make:app
```

Output: `dist/executables/zetaiptv-<version>-windows-x64-setup.exe`

## Keyboard shortcuts

Press `?` in the workspace to open the in-app shortcuts list.

| Area     | Shortcut                | Action                          |
| -------- | ----------------------- | ------------------------------- |
| Global   | `Ctrl+K`                | Open command palette            |
| Global   | `Ctrl+F`                | Open global search              |
| Nav      | `Ctrl+B`                | Toggle the live sidebar         |
| Nav      | `0-9`                   | Select an M3U channel by number |
| Playback | `Space` / `K`           | Play / pause                    |
| Playback | `F`                     | Fullscreen                      |
| Playback | `ArrowUp` / `ArrowDown` | Adjust volume by 5%             |
| Playback | `M`                     | Mute audio                      |

## Configuration

All preferences live under Settings:

- **Playback** — Player choice (MPV by default), stream format (TS for low latency), MPV upscaling, AI upscaling, hardware decoding, sharpening, debanding, cache size, brightness/contrast/saturation
- **Appearance** — Theme (Light by default)
- **Dashboard** — Which rails to show (movies/series rails are hidden by design)

## Disclaimer

ZetaIPTV does **not** provide any playlists or digital content. You must bring your own Xtream Codes credentials, M3U URL, or Stalker portal.

## License

MIT — based on the original [iptvnator](https://github.com/4gray/iptvnator) by [4gray](https://github.com/4gray).
