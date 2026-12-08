# drivebox

A **$0/month**, zero-compression private file host and clip uploader backed by **Google Drive (5 TB)** and served globally through **Cloudflare Workers & KV**.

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

Instead of paying monthly for S3/R2 egress or settling for crunchy 720p clips, I built **drivebox**—a serverless edge proxy that turns a single least-privilege Google Drive folder into a fast, private `catbox.moe` + `litterbox` + Pastebin hybrid:

- **Zero server costs:** Runs entirely on Cloudflare Workers + KV free tiers and uses existing Google Drive storage.
- **No compression & multi-GB uploads:** Files under 20 MB upload through the Worker (keeping ShareX and `curl` simple), while large 4K clips (>20 MB, tested with 1 GB+ videos) automatically negotiate a **Google Drive resumable upload session** and stream straight from the browser to Google—completely bypassing Cloudflare's 100 MB Worker body limit.
- **Discord-native embeds:** Serves `Range`-capable byte streams for video scrubbing, infers accurate MIME types from extensions, caches files ≤ 50 MB at the Cloudflare edge, and serves targeted `og:video` / `twitter:card="player"` metadata to `Discordbot` so clips embed cleanly in chat.
- **Private & multi-user by design:** Uses Google's least-privilege `drive.file` OAuth scope (the app physically cannot see any personal Drive files outside its own folder), isolates each friend's upload history server-side, and includes a built-in **Admin Access Key Manager** to mint or revoke friend passphrases from the browser.

---

## Architecture

```mermaid
flowchart LR
    U[Browser / ShareX] -->|<= 20 MB| W[Cloudflare Worker]
    U -->|> 20 MB Resumable PUT| GD[(Google Drive API v3)]
    W -->|Short Slugs, Expiry, Keys| KV[(Cloudflare KV)]
    W -->|OAuth2 Stream + Range| GD
    D[Discordbot / Viewers] -->|GET /f/slug.mp4| W
    W -->|Edge Cache / og:video / Byte Stream| D
```

---

## Features

- **Minimal Single-Column UI** — Dark-by-default (`light`/`dark` toggle), drag-and-drop, click-to-browse, `Ctrl+V` clipboard upload, and animated passphrase gate.
- **Short Links & Custom Slugs** — Auto-generates 6-character links (`/f/k9x2ab.mp4`) or custom slugs (`/f/clutch.mp4`) stored in Cloudflare KV.
- **Litterbox Mode (Auto-Expiring Links)** — Optional `1h`, `24h`, or `7d` TTL backed by KV expiration.
- **Pastebin Mode** — Paste raw text or code snippets (`Ctrl+V` or inline editor) to instantly host `.txt` links.
- **Multi-User Privacy & Admin Key Manager** — Per-friend passphrases created/revoked directly inside the web UI; friends only see and delete their own uploads, while Admin sees all uploads, live Drive storage quota, and full moderation controls.
- **Inline Preview & Search** — Instant filename/slug filtering and expandable inline image, video, and text previews.
- **One-Click ShareX Integration** — Generates a pre-configured `.sxcu` uploader file straight from the footer.

---

## Tech Stack

- **Edge Runtime:** Cloudflare Workers (TypeScript, zero runtime npm dependencies)
- **Metadata & Short Links:** Cloudflare Workers KV
- **Object Storage:** Google Drive API v3 (OAuth 2.0 `drive.file` scope, Resumable Uploads, HTTP `Range` streaming)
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
