# Deployment & Setup Guide

This guide covers everything you need to deploy your media share site, set up a free domain, add file upload functionality, and automate deployments.

---

## 1. Find a Free Domain to Host the Site

### Option A: Free Subdomain (Recommended for Quick Start)
- **Cloudflare Pages**: Free subdomains like `your-project.pages.dev` — no CLI or tokens required
- **Netlify**: Free subdomains like `your-project.netlify.app`

### Option B: Custom Domain (Free Options)
- **Freenom** (.tk, .ml, .ga, .cf domains): Free but unreliable, often flagged by browsers
- **Dot TK**: Free .tk domains (limited features)
- **Note**: For professional use, consider purchasing a domain ($10-15/year from Namecheap, Google Domains, etc.)

### Recommended Approach
1. Start with a free subdomain from your hosting provider (e.g., `your-project.pages.dev`)
2. Later, purchase a custom domain and connect it to your hosting

---

## 2. Deploy the Site

No CLI or extra npm packages are required. Connect your Git repo and the host builds and deploys for you.

### Recommended: Cloudflare Pages (Free, no CLI)

1. Push your code to a GitHub repository.
2. Go to [Cloudflare Dashboard](https://dash.cloudflare.com) → **Workers & Pages** → **Create** → **Pages** → **Connect to Git**.
3. Select your GitHub repo and authorize Cloudflare.
4. Configure the build:
   - **Framework preset**: Vite (or None)
   - **Build command**: `npm run build`
   - **Build output directory**: `dist`
5. Click **Save and Deploy**. Your site will be live at `your-project.pages.dev`.

Cloudflare Pages auto-deploys on every push to your default branch. No tokens or GitHub Actions needed.

### Alternative: Netlify

1. Push code to GitHub.
2. Go to [netlify.com](https://netlify.com) and sign up with GitHub.
3. **Add new site** → **Import an existing project** → choose your repo.
4. Build settings:
   - **Build command**: `npm run build`
   - **Publish directory**: `dist`
5. Click **Deploy site**. Your site will be at `your-project.netlify.app`.

Netlify also auto-deploys on push when connected to Git.

---

## 2.5 Full stack: Cloudflare Pages + Cloud Run + Google Cloud Storage

This setup gives you **free frontend** (Pages), **free-tier API** (Cloud Run), and **your existing GCS** (2TB) for media.

### A. Google Cloud (bucket + API)

1. **Create or pick a GCS bucket**
   - [Cloud Console → Storage](https://console.cloud.google.com/storage)
   - Create a bucket (e.g. `your-project-media`) or use an existing one. Note the **bucket name**.

2. **Enable required APIs**
   - [APIs & Services → Enable APIs](https://console.cloud.google.com/apis/library)
   - Enable **Cloud Run API** and **Container Registry** (or **Artifact Registry**).

3. **Deploy the media API to Cloud Run**
   - Install [Google Cloud SDK](https://cloud.google.com/sdk/docs/install) and run `gcloud auth login` and `gcloud config set project YOUR_PROJECT_ID`.
   - From your repo root:
     ```bash
     gcloud run deploy port-brutal-api \
       --source . \
       --region us-central1 \
       --allow-unauthenticated \
       --set-env-vars "GCS_BUCKET=YOUR_BUCKET_NAME" \
       --set-env-vars "ALLOWED_ORIGIN=https://YOUR_PAGES_URL.pages.dev" \
       --set-env-vars "SESSION_SECRET=REPLACE_WITH_A_LONG_RANDOM_STRING"
     ```
   - Replace:
     - `YOUR_BUCKET_NAME` with your GCS bucket name.
     - `YOUR_PAGES_URL` with your Cloudflare Pages subdomain (e.g. `brutalist-portfolio` if the site is `brutalist-portfolio.pages.dev`).
     - `SESSION_SECRET` with a long random string (e.g. `openssl rand -hex 32`).
   - After deploy, Cloud Run will print the **service URL** (e.g. `https://port-brutal-api-xxxxx-uc.a.run.app`). Copy it.

4. **Grant the API access to the bucket**
   - Cloud Run uses a default service account. In [IAM & Admin → IAM](https://console.cloud.google.com/iam-admin/iam), find the **Cloud Run service account** (e.g. `PROJECT_NUMBER-compute@developer.gserviceaccount.com`) or the one used by your Cloud Run service.
   - Give it **Storage Object Admin** (or at least create/read) on your bucket, or add the role **Cloud Storage → Storage Object Admin** to that service account.

### B. Cloudflare Pages (frontend)

1. **Deploy the frontend** (if not already):
   - Workers & Pages → Create → Pages → Connect to Git → your repo.
   - Build command: `npm run build`
   - Build output directory: `dist`

2. **Point the frontend at your API**
   - In the same project: **Settings** → **Environment variables** (or **Build configuration**).
   - Add a **variable**:
     - **Name:** `VITE_MEDIA_API_URL`
     - **Value:** your Cloud Run URL from step A.3 (e.g. `https://port-brutal-api-xxxxx-uc.a.run.app`)
   - Save and **redeploy** (e.g. trigger a new deployment or push a commit). The build must run with this variable so the built app knows where the API lives.

### C. Check it

- Open your Pages URL. Upload a photo/video/audio (with title/artist if you like). It should persist and show from GCS via the Cloud Run API.

### Summary

| Part        | Where              | Cost                          |
|------------|--------------------|--------------------------------|
| Frontend   | Cloudflare Pages   | Free                          |
| Media API  | Cloud Run          | Free tier (~2M req/mo)        |
| Storage    | Your GCS (2TB)     | What you already pay for     |

---

## 3. Add Upload Button Component

A reusable `FileUploadButton` component has been created at `components/FileUploadButton.tsx`.

### Features:
- ✅ Accepts images, videos, and audio files (JPG, TIFF, MP4, WAV, MP3, etc.)
- ✅ Large file support (default 500MB, configurable)
- ✅ File validation (size limits, type checking)
- ✅ Pixel-art styling matching your design system
- ✅ Accessible with proper ARIA labels
- ✅ Error handling with user-friendly messages
- ✅ Supports single or multiple file selection

### Quick Usage:

```tsx
import FileUploadButton from './components/FileUploadButton';

// In your component:
<FileUploadButton
  accept="image/*,video/*,audio/*"
  onFileSelect={(file) => {
    console.log('Selected file:', file);
    // Handle file upload logic here
  }}
  label="Upload Media"
/>
```

### Detailed Examples:
See `FILE_UPLOAD_EXAMPLE.md` for comprehensive usage examples including:
- Image-only uploads
- Video-only uploads
- Audio-only uploads (MP3, WAV, etc.)
- Multiple file selection
- Integration with Backblaze B2
- Integration with other storage services
- Custom styling

### Backend Integration:
To actually upload files, you'll need a backend service. The app supports **local disk** (default) or **Google Cloud Storage**.

#### Google Cloud Storage (use your existing bucket)
If you have a GCS bucket and want uploads to go there:

1. Create a bucket in [Google Cloud Console](https://console.cloud.google.com/storage) (or use an existing one).
2. Create a **service account** with **Storage Object Admin** (or at least create/read) on that bucket. Download its JSON key.
3. Set environment variables for your **media API server**:
   - **`GCS_BUCKET`** – your bucket name (e.g. `my-media-bucket`).
   - **`GOOGLE_APPLICATION_CREDENTIALS`** – path to the service account JSON key file (e.g. `/app/gcs-key.json` or `./gcs-key.json`).
4. Restart the server. Uploads and metadata are stored in the bucket under `uploads/`; media is streamed through your API.

If `GCS_BUCKET` is not set, the app uses local disk (`public/uploads/`) as before.

#### Other options (no built-in integration yet)

- **Backblaze B2** (privacy-focused): 
  - Free tier: 10GB storage, 1GB download/day
  - S3-compatible API
  - Privacy-focused, does not use content for AI training
  - Pay-as-you-go after free tier ($5/TB storage, $10/TB download)
  - Supports large files (up to 10TB per file)
  
- **Wasabi**:
  - Free tier: 30-day trial, then $5.99/TB/month
  - S3-compatible API
  - Privacy-focused, no egress fees
  - Good for high-volume storage
  
- **AWS S3** (with opt-out):
  - Free tier: 5GB storage, 20,000 GET requests/month
  - Can opt-out of AI training (requires account settings)
  - Industry standard, very reliable

**Note**: Avoid services like Cloudinary that use uploaded content for AI training unless you have an enterprise account with opt-out.

---

## 4. CI/CD (Automatic Deploys)

**Cloudflare Pages** and **Netlify** both deploy automatically when you connect your GitHub repo. Every push to your default branch triggers a build and deploy. No GitHub Actions or secrets are required.

---

## Quick Start Checklist

- [ ] Push code to GitHub
- [ ] Deploy to Cloudflare Pages or Netlify (connect repo, set build command and output dir)
- [ ] Test the deployment
- [ ] (Optional) Add a custom domain in the host’s dashboard
- [ ] (Optional) Set up a file upload backend (e.g. Backblaze B2)

---

## Next Steps

1. **Custom domain**: Add and connect a domain in your host’s dashboard.
2. **File upload backend**: Use a service like Backblaze B2 or Firebase Storage for uploads.
3. **Analytics**: Add Google Analytics or your host’s built-in analytics if needed.
4. **Performance**: Optimize images and use lazy loading where useful.

---

## Troubleshooting

### Build Fails
- Check Node.js version matches your local environment
- Ensure all dependencies are in `package.json`
- Check build logs in your hosting provider's dashboard

### CI/CD Not Triggering
- Verify workflow file is in `.github/workflows/`
- Check that you're pushing to `main` branch
- Verify GitHub Actions are enabled in repository settings

### File Upload Not Working
- Ensure you have a backend service configured
- Check CORS settings if uploading to external service
- Verify file size limits match your backend configuration

