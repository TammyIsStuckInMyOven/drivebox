# drivebox

A private upload dashboard for sharing files and clips, backed by **Google Drive** and **Cloudflare Workers & KV**. Keep the original clip or compress it in your browser before sharing.

[![Live Demo](https://img.shields.io/static/v1?label=Live&message=drivebox.idwhatname.workers.dev&color=18181b&style=flat-square&logo=cloudflareworkers&logoColor=white)](https://drivebox.idwhatname.workers.dev)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=flat-square&logo=typescript&logoColor=white)
![Cloudflare Workers](https://img.shields.io/badge/Cloudflare%20Workers-F38020?style=flat-square&logo=cloudflareworkers&logoColor=white)
![Google Drive API](https://img.shields.io/badge/Google%20Drive%20API-4285F4?style=flat-square&logo=googledrive&logoColor=white)

<p align="center">
  <img src="assets/demo.gif" alt="drivebox live demo" width="800" />
</p>

---

## The Story

I had **5 TB of Google One storage** sitting mostly unused while my friends and I kept running into Discord's file-size limits, Streamable's aggressive video compression, and Catbox's 200 MB upload cap.

I built Drivebox so my friends could upload to the Drive storage I already had and share a short link in Discord. The dashboard requires a passphrase. Anyone with a share link can open the file until the link expires or the file is removed.

---

## Architecture

```mermaid
flowchart LR
    U[Browser] -->|Small uploads, session setup, share links| W[Cloudflare Worker]
    U -->|Large resumable uploads| GD[(Google Drive API v3)]
    S[ShareX / curl] -->|Multipart upload| W
    W -->|Short Slugs, Expiry, Keys| KV[(Cloudflare KV)]
    W -->|Uploads, recovery checks, and range reads| GD
    D[Discord / Viewers] <-->|Direct media links| W
```

---

## Features

- **Minimal Single-Column UI** — Dark-by-default (`light`/`dark` toggle), drag-and-drop, click-to-browse, `Ctrl+V` clipboard upload, and animated passphrase gate.
- **Original or Compressed Video** — Keep the original file or compress a single video to MP4 targeting 1080p at 30 fps. Supported clips can use hardware-accelerated WebCodecs, with browser-side FFmpeg as a fallback.
- **Resumable Large Uploads** — Browser uploads over 20 MiB go straight to Drive. If a connection drops, Drivebox checks how many bytes Drive received and resumes from there while the tab and file selection stay open. Batch retries keep the unfinished files in the queue.
- **Short Links & Custom Slugs** — Share a generated link (`/f/k9x2ab.mp4`) or pick a slug that also names the uploaded file (`/f/clutch.mp4`). Media responses support range requests for playback and seeking.
- **Litterbox Mode (Auto-Expiring Links)** — Optional `1h`, `24h`, or `7d` TTL backed by KV expiration.
- **Pastebin Mode** — Paste raw text or code snippets (`Ctrl+V` or inline editor) to instantly host `.txt` links.
- **Multi-User Privacy & Admin Key Manager** — Per-friend passphrases created/revoked directly inside the web UI; friends only see and delete their own uploads, while Admin sees all uploads, live Drive storage quota, and full moderation controls.
- **Inline Preview & Search** — Instant filename/slug filtering and expandable inline image, video, and text previews.
- **One-Click ShareX Integration** — Generates a pre-configured `.sxcu` uploader file straight from the footer.

## Using Drivebox

1. Unlock the dashboard, then drop, browse for, or paste a file.
2. For a single video, pick **Keep Quality** or **Compress**. Add an optional slug and expiration.
3. Choose **Upload** for a share link or **Upload to Feed** to also share it with friends in Drivebox. Feed uploads require a name.
4. Copy the link when it appears. If a large upload pauses after reconnect attempts, click the upload button again in the same tab to resume. An expired Drive session starts over on retry.

---

## Tech Stack

- **Edge Runtime:** Cloudflare Workers (TypeScript, zero runtime npm dependencies)
- **Metadata & Short Links:** Cloudflare Workers KV
- **Object Storage:** Google Drive API v3 (OAuth 2.0 `drive.file` scope, Resumable Uploads, HTTP `Range` streaming)
- **Browser Video:** WebCodecs and FFmpeg.wasm
- **Tooling:** Wrangler v4, Node.js OAuth helper script

---

## Self-Hosting Setup

### 1. Prerequisites
- A free [Cloudflare](https://dash.cloudflare.com) account (no credit card required for Workers + KV free tier)
- A Google Cloud project with **Google Drive API** enabled and a **Web Application** OAuth 2.0 Client (`http://localhost:8787/callback` added as an authorized redirect URI)

### 2. Install & Create KV Namespace
```bash
git clone https://github.com/TammyIsStuckInMyOven/drivebox.git
cd drivebox
npm install
npx wrangler login
npx wrangler kv namespace create LINKS
```
Update the `id` under `[[kv_namespaces]]` in `wrangler.toml` with the ID returned by Wrangler.

### 3. Authenticate Google Drive & Set Admin Passphrase
Run the included local OAuth helper—it signs into your Google account, creates a dedicated `drivebox` folder using the least-privilege `drive.file` scope, and uploads your Google secrets directly to Cloudflare:
```bash
npm run auth:google
npx wrangler secret put UPLOAD_PASSPHRASE
```

### 4. Deploy
```bash
npm run deploy
```

Once deployed, open your `*.workers.dev` URL, unlock with your admin passphrase, and create/revoke friend keys right from the **Access Keys (Admin)** panel.
