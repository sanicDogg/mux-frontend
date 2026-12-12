# mux-frontend

> **Zero-bloat Svelte 5 web dashboard for managing your Android device.**

The desktop web interface for the Mux ecosystem — a modern, self-hosted alternative to **KDE Connect** and **Link to Windows**. Built with **zero runtime UI dependencies** using pure Svelte 5 runes, Vite 8, and TypeScript for instant load times and complete hackability.

## Screenshots

| Notifications Stream | Shared Clipboard | File Transfer |
| :---: | :---: | :---: |
| <img src="docs/notifications.png" width="260" alt="Notifications Stream"> | <img src="docs/clipboard.png" width="260" alt="Shared Clipboard"> | <img src="docs/files.png" width="260" alt="File Transfer"> |

## Features

* **Live Device Telemetry Bar:** Real-time battery percentage, Wi-Fi/cellular signal, Bluetooth, and VPN status right in the header.
* **Notifications Stream:** Live Android notification feed with smart app batching and quick keyboard navigation (`1` / `2` / `3` to switch tabs).
* **Two-Way Shared Clipboard:** Sync text snippets between your PC and phone, plus browse and copy recent Android clipboard history.
* **Browser File Drop:** Drag-and-drop file sharing (`Shared files`) with one-click preview, download, and direct link copying.
* **Zero-Bloat Architecture:** Built from the ground up with Svelte 5 runes and Vite 8 — no heavy CSS frameworks or third-party UI libraries.

## Tech Stack

Svelte 5.57+ · Vite 8.3+ · TypeScript 7.0 (`>= Node 22`)

## Quick Start

```bash
# Clone & install
git clone https://github.com/sanicDogg/mux-frontend
cd mux-frontend
npm install

# Configure backend URL
cp .env.example .env

# Start dev server
npm run dev
```

### Production Build

```bash
npm run build
npm run preview
```

## Ecosystem

* **[Mux](https://github.com/sanicDogg/Mux)** — Android client
* **[mux-backend](https://github.com/sanicDogg/mux-backend)** — Hono API server
* **[mux-frontend](https://github.com/sanicDogg/mux-frontend)** — Svelte 5 web dashboard

## License

MIT
