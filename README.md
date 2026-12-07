# Plugin Vault

A lightweight, self-hosted Docker web app for uploading, organizing, and downloading plugins, mods, configs, and bundled modpack profiles — with built-in user accounts and role-based upload permissions.

## Features

- **User accounts & permissions** — create an Admin account on first launch (or via env vars), then add and edit accounts for anyone you want to authorize:
  - `admin`: full control over all plugins, profiles, and user accounts.
  - `uploader`: authorized contributor who can upload plugins, create profiles, and edit/delete their own uploads.
  - `viewer`: read & download only.
- **Profiles / Modpacks** — bundle multiple plugins into a named profile and download the entire pack as a single `.zip` archive (complete with a `manifest.json` listing versions and SHA-256 hashes), or pull it directly onto a server with `curl -LO`.
- **Drag-and-drop uploads** — drop one or multiple files anywhere on the page, with live upload progress and automatic name/version detection from filenames.
- **One-click downloads & `curl` links** — download any plugin or profile directly in the browser or copy a `curl -LO` command.
- **Search, categories & sorting** — filter by category (`Plugin`, `Mod`, `Theme`, `Config`, `Tool`, `Other`), search by name/filename/author/tags, and sort by date, downloads, name, or size.
- **Persistent storage** — files, metadata, profiles, accounts, and sessions are stored in `/app/data` (mounted to `./data` on the host) with no external database required.

## Quick Start (Docker Compose)

```bash
docker compose up -d --build
```

Then open `http://localhost:3000` (or your server's IP/domain on port `3000`) and click **Create admin account** to finish first-time setup.

To stop it:

```bash
docker compose down
```

All uploaded files, profiles, and accounts persist in `./data/`.

## Configuration

Copy `.env.example` to `.env` and adjust as needed:

| Variable | Default | Description |
| --- | --- | --- |
| `PORT` | `3000` | Host port mapped to the web interface |
| `MAX_FILE_SIZE_MB` | `250` | Maximum upload size per file (in MB) |
| `ADMIN_USERNAME` | *(empty)* | Optional: auto-create the initial admin user on first startup |
| `ADMIN_PASSWORD` | *(empty)* | Optional: password for the bootstrapped admin user (min 6 chars) |
| `UPLOAD_TOKEN` | *(empty)* | Optional: static API token for automated/CLI uploads via `x-upload-token` |

## CLI / `curl` Usage

Upload a plugin from the terminal (when `UPLOAD_TOKEN` is set):

```bash
curl -X POST http://localhost:3000/api/items \
  -H "x-upload-token: YOUR_TOKEN" \
  -F "file=@./WorldEdit-7.3.0.jar" \
  -F "name=WorldEdit" \
  -F "version=7.3.0" \
  -F "category=Plugin" \
  -F "tags=paper,1.21"
```

Download an individual plugin or an entire modpack profile `.zip`:

```bash
curl -LO "http://localhost:3000/d/<id>/WorldEdit-7.3.0.jar"
curl -LO "http://localhost:3000/p/<profile_id>/survival-smp-1-0-0.zip"
```

## Local Development (without Docker)

```bash
npm install
npm run dev
```
