# Fortune Cookie Screenshot App

A single-page React app where anyone can drop a screenshot and anyone can crack a fortune cookie to reveal a random one. Admin delete is password-protected via a Supabase Edge Function.

## Stack

- **Frontend:** Vite + React + TypeScript, deployed on Cloudflare Pages
- **Backend:** Supabase (PostgreSQL + Storage + Edge Functions)

## Local development

1. Copy env template:

   ```bash
   cp .env.example .env.local
   ```

2. Fill in `.env.local`:

   ```
   VITE_SUPABASE_URL=https://your-project.supabase.co
   VITE_SUPABASE_ANON_KEY=your-anon-key
   ```

3. Install and run:

   ```bash
   npm install
   npm run dev
   ```

## Supabase setup (one-time)

### 1. Create project

Create a free project at [supabase.com](https://supabase.com).

### 2. Create Storage bucket

In the Supabase dashboard → **Storage** → **New bucket**:

| Setting | Value |
|---------|-------|
| Name | `screenshots` |
| Public | Yes |
| File size limit | `5242880` (5 MB) |
| Allowed MIME types | `image/png`, `image/jpeg`, `image/webp`, `image/gif` |

### 3. Run database migration

Install the [Supabase CLI](https://supabase.com/docs/guides/cli), link your project, then push migrations:

```bash
supabase link --project-ref your-project-ref
supabase db push
```

This applies [`supabase/migrations/001_screenshots.sql`](supabase/migrations/001_screenshots.sql) — creates the `screenshots` table with public read/insert RLS policies (no delete via anon key).

### 4. Deploy Edge Function

```bash
supabase functions deploy delete-screenshot
```

### 5. Set admin secret

Never commit this value:

```bash
supabase secrets set ADMIN_PASSWORD=your-secret-password
```

The Edge Function validates this password server-side before deleting Storage objects and DB rows.

## Deploy to Cloudflare Pages

1. Push this repo to GitHub.
2. In Cloudflare Pages → **Create project** → connect the repo.
3. Build settings:

   | Setting | Value |
   |---------|-------|
   | Build command | `npm run build` |
   | Build output directory | `dist` |

4. Add environment variables:

   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`

5. Deploy. Every push to main triggers a new build.

## How it works

### Upload (open to anyone)

1. User drops an image in the upload zone.
2. Client validates type (PNG/JPG/WebP/GIF) and size (≤ 5 MB).
3. File is renamed to `{year}/{month}/{uuid}.{ext}` and uploaded to Storage.
4. A row is inserted with `storage_path`, `public_url`, and optional `caption`.

### Fortune cookie (open to anyone)

1. User clicks the cookie.
2. App fetches all rows and picks one at random.
3. Cookie crack animation plays; screenshot and optional caption appear below.
4. Click again to reset the cookie, then click once more for a new fortune.

### Delete (admin only)

1. Click the gear icon and enter the admin password (stored in memory only).
2. Delete button appears on the revealed screenshot.
3. Request goes to the `delete-screenshot` Edge Function with `{ id, password }`.
4. Function validates password, deletes the Storage object by `storage_path`, then deletes the DB row.

## Project structure

```
src/
  App.tsx              # Page shell, state wiring
  components/
    FortuneCookie.tsx  # SVG cookie + random reveal
    UploadZone.tsx     # Drag-and-drop upload
    AdminPanel.tsx     # Gear icon + password modal
  lib/
    supabase.ts        # Supabase client + helpers
  types.ts
supabase/
  migrations/
    001_screenshots.sql
  functions/
    delete-screenshot/
      index.ts
```

## Environment variables

| Variable | Where | Committed? |
|----------|-------|------------|
| `VITE_SUPABASE_URL` | `.env.local` / Cloudflare | No |
| `VITE_SUPABASE_ANON_KEY` | `.env.local` / Cloudflare | No |
| `ADMIN_PASSWORD` | Supabase secrets only | Never |
