# port-brutal

Media share app with brutalist design: still life, moving images, music, and about views. Anyone can use and upload to it. Upload media via the terminal prompt on the home page.

**Large file support:** The UI accepts images, video, and audio up to **500MB** per file (configurable). Uploads persist to local disk by default, or to **Google Cloud Storage** if you set `GCS_BUCKET` (see [DEPLOYMENT_GUIDE.md](DEPLOYMENT_GUIDE.md)). **Production stack:** Frontend on [Cloudflare Pages](https://pages.cloudflare.com), media API on [Cloud Run](https://cloud.run), storage in your GCS bucket — see *§2.5 Full stack* in the deployment guide.

## Scripts

- **`npm run dev`** – Start Vite dev server at http://localhost:5173 (frontend only; media will not load without the backend)
- **`npm run dev:all`** – Start **backend + frontend** (recommended for local dev so images, video, and audio load)
- **`npm run server`** – Start media API backend only (port 3001)
- **`npm run build`** – Production build to `dist/`
- **`npm run preview`** – Serve production build
- **`npm run test:e2e`** – Run Playwright E2E tests (starts dev server if needed)
- **`npm run test:e2e:ui`** – Run Playwright tests in UI mode

## E2E tests

Tests cover:

- **Navigation** – Home portal cards, Still Life, Moving Images, Music, About, and Back to Home
- **Upload** – Opening the upload modal from the terminal, choosing a section, and uploading a photo on Still Life
- **Enjoy** – Viewing galleries, playing music, and reading About content

Run all tests:

```bash
npm run test:e2e
```

If port 5173 is already in use, either stop the other process or run the dev server on another port and set `BASE_URL` when running tests. By default, Playwright starts the dev server and reuses it if one is already running on 5173.
