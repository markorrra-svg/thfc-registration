# THFC — Early Years Homeschooling Registration

A production-ready registration website for The Homeschoolers Family Club's
"Early Years Homeschooling" session, styled in an Apple Liquid Glass /
visionOS aesthetic on your existing THFC branding.

```
THFC-Registration/
├── client/                 ← the public website (static files)
│   ├── index.html
│   ├── css/style.css
│   ├── js/app.js
│   └── assets/              (logo + background image)
│
├── server/                 ← the private Node.js backend
│   ├── server.js
│   ├── routes/
│   │   ├── register.js      (POST /api/register)
│   │   └── admin.js         (private, token-protected export routes)
│   ├── utils/
│   │   ├── excelHandler.js  (appends rows to responses.xlsx)
│   │   └── uploadConfig.js  (Multer file-upload rules)
│   ├── uploads/              ← receipts land here (private, never public)
│   ├── responses.xlsx        ← created automatically on first submission
│   ├── package.json
│   └── .env.example
│
└── README.md                 ← this file
```

This README assumes you've never deployed a website before — every step is
spelled out.

---

## 1. What this project does

- Visitors fill out the registration form on a single, fully responsive page.
- On submit, the browser sends the form fields **and** the uploaded payment
  receipt to your backend.
- The backend saves the receipt file into `server/uploads/`, and appends
  **one new row** to `server/responses.xlsx` — it never overwrites previous
  rows.
- Neither `server/uploads/` nor `responses.xlsx` is ever reachable by a
  visitor. The only way to get them is through a private, password-protected
  link that only you know (see Section 5).

---

## 2. Running it on your own computer first (recommended)

You need [Node.js](https://nodejs.org) version 18 or later installed.

1. Open a terminal and go into the `server` folder:
   ```
   cd THFC-Registration/server
   ```
2. Install the backend's dependencies (downloads the packages it needs):
   ```
   npm install
   ```
3. Create your real settings file from the example:
   ```
   cp .env.example .env
   ```
4. Open `.env` in any text editor and set `ADMIN_KEY` to a long random
   secret — this is your personal password for retrieving the Excel file
   later. You can generate one with:
   ```
   openssl rand -hex 24
   ```
   (No OpenSSL? Any long random string of letters/numbers works fine too.)
5. Start the server:
   ```
   npm start
   ```
6. Open your browser to **http://localhost:3000** — you'll see the live
   registration site. Submit a test entry, then check that
   `server/responses.xlsx` was created and `server/uploads/` has your test
   receipt.

Stop the server anytime with `Ctrl+C` in that terminal.

---

## 3. Does EdgeOne Pages support the Node.js backend?

**No.** EdgeOne Pages is a *static* hosting service — it serves HTML/CSS/JS
files directly to browsers, but it cannot run a persistent Node.js process,
write files to a private disk, or keep an Excel file safely out of public
reach. A static host has no concept of "private storage" at all.

So this project is deployed in **two halves**:

| Piece | What it is | Where it goes |
|---|---|---|
| `client/` | The site visitors see | **EdgeOne Pages** |
| `server/` | Form handling + Excel + file storage | **A Node.js host** (Railway or Render) |

The client will call the backend's URL (e.g.
`https://thfc-backend.onrender.com/api/register`) instead of a relative
path, so the two pieces just need to know each other's URLs.

---

## 4. Step-by-step deployment

### Step A — Deploy the backend first (Railway or Render)

Both are beginner-friendly and have a free tier suitable for this project.
Steps below use **Render**; Railway's flow is nearly identical.

1. Push this whole `THFC-Registration` folder to a **GitHub repository**
   (create a free GitHub account if you don't have one, create a new
   repository, and upload the folder — GitHub's website lets you drag and
   drop files if you're not comfortable with `git` commands yet).
2. Go to [render.com](https://render.com) and sign up (you can sign in with
   your GitHub account directly).
3. Click **New → Web Service**, then connect the GitHub repository you just
   created.
4. When asked to configure the service:
   - **Root Directory**: `server`
   - **Build Command**: `npm install`
   - **Start Command**: `npm start`
   - **Instance Type**: Free is fine to start
5. Under **Environment Variables**, add:
   - `ADMIN_KEY` → the same long secret you generated earlier
   - `ALLOWED_ORIGIN` → the EdgeOne Pages URL you'll get in Step B (you can
     come back and fill this in after Step B — leave it as `*` for now)
6. Click **Create Web Service**. Render will build and start it, and give
   you a URL like `https://thfc-backend.onrender.com`. Keep this URL — you
   need it next.

   > **Note on the free tier:** free Render/Railway services "sleep" after
   > periods of inactivity and take ~30–60 seconds to wake up on the next
   > request. If that matters for your launch, upgrade to a paid instance
   > (a few dollars a month) so it stays always-on.

### Step B — Point the frontend at your backend

Before uploading `client/` to EdgeOne, tell it where the backend lives.

1. Open `client/js/app.js`.
2. Near the very top, find:
   ```js
   const API_BASE_URL = '';
   ```
3. Set it to your full Render URL from Step A, e.g.:
   ```js
   const API_BASE_URL = 'https://thfc-backend.onrender.com';
   ```
4. Save the file.

### Step C — Deploy the frontend to EdgeOne Pages

1. Sign in to the [EdgeOne Pages console](https://edgeone.ai) (or
   `console.cloud.tencent.com/edgeone` depending on your region).
2. Create a new Pages project and choose **Upload folder** (or connect the
   same GitHub repository and set the build directory to `client`).
3. Upload the contents of the `client/` folder (or point the build root to
   `client` if connecting via Git).
4. Deploy. EdgeOne will give you a live URL, e.g.
   `https://thfc-registration.pages.edgeone.app`.

### Step D — Close the loop (CORS)

1. Go back to your Render dashboard → your backend service → Environment.
2. Set `ALLOWED_ORIGIN` to the exact EdgeOne URL from Step C, e.g.
   `https://thfc-registration.pages.edgeone.app`.
3. Save — Render will restart the service automatically.

Your site is now fully live: visitors reach the form on EdgeOne, and their
submissions are safely handled and stored by your Render backend.

---

## 5. How do I access the Excel file after deployment?

You never browse to `responses.xlsx` directly — it's intentionally not a
public file. Instead:

**To download the current Excel file (all responses so far):**
Visit this URL in your browser, replacing the two placeholders:
```
https://YOUR-BACKEND-URL/admin/export?key=YOUR_ADMIN_KEY
```
Example:
```
https://thfc-backend.onrender.com/admin/export?key=8f3a91c2d4e5b6a7
```
Your browser will download `THFC-responses.xlsx` with every submission as
its own row, most recent at the bottom.

**To see a list of uploaded receipt files:**
```
https://YOUR-BACKEND-URL/admin/uploads?key=YOUR_ADMIN_KEY
```

**To download one specific receipt:**
```
https://YOUR-BACKEND-URL/admin/uploads/THE-FILE-NAME?key=YOUR_ADMIN_KEY
```
(You get the exact file name from the list above, or from the "Receipt File
Name" column in the Excel sheet.)

Anyone who doesn't know your `ADMIN_KEY` gets a "Forbidden" response — the
Excel file and uploads folder are never served any other way.

### Backing up the Excel file

Just repeat the `/admin/export` download regularly (weekly, or after a
registration deadline) and save the file somewhere safe — your computer,
Google Drive, Dropbox, etc. Because the backend keeps appending to the same
file, downloading it doesn't remove or reset anything on the server.

### Replacing or resetting the Excel file

Render/Railway both offer a **Shell** tab (or "Console") for your service
where you can run commands directly on the server. To start fresh:
1. Open the Shell for your backend service.
2. Run: `rm server/responses.xlsx` (adjust the path if your shell opens
   somewhere else — run `ls` first to check).
3. The next registration submitted will automatically create a brand new
   file with just the header row.

To **replace** it with an edited copy, use the same Shell to upload a file
(Render's shell doesn't support direct upload — the practical way is to
temporarily add a one-off admin route, or simply keep your edits in a
separate personal copy and treat the server's file as the source of new
submissions only).

### Viewing uploaded receipts

Use the `/admin/uploads` list endpoint above to get file names, then
`/admin/uploads/<filename>?key=...` to view/download each one individually.

### Migrating to a real database later

`responses.xlsx` works well for hundreds of registrations, but if THFC
grows and you want proper search, filtering, or multiple staff members
accessing data at once, migrate to a database:

1. Pick a managed database — **Postgres** on Railway/Render (a few clicks,
   similar signup flow to the backend itself) is the easiest next step.
2. In `server/routes/register.js`, replace the call to
   `appendResponseRow(...)` with an `INSERT` statement using a Postgres
   client library such as `pg`.
3. Keep `server/uploads/` as-is for receipt files, or move them to a
   managed storage bucket (e.g. Cloudflare R2 or AWS S3) if you want them
   off the backend's own disk.
4. Your existing `responses.xlsx` remains a perfectly good historical
   backup — no need to delete it.

---

## 6. Security notes

- `server/uploads/` and `responses.xlsx` live **outside** the folder that
  gets served to visitors (`client/`), so there is no direct public URL
  that reaches them — confirmed by automated testing during development.
- The `/admin/*` routes require your `ADMIN_KEY` on every request; without
  it, or with the wrong key, the server responds `403 Forbidden`.
- Keep your real `.env` file (with your real `ADMIN_KEY`) out of GitHub —
  it's already listed in `server/.gitignore`.
- Uploaded receipts are restricted server-side to JPG, PNG, and PDF, capped
  at 10 MB, regardless of what the browser already checked — never trust
  client-side validation alone.

---

## 7. Local file locations quick-reference

| What | Where (locally, or in your Render service) |
|---|---|
| Excel file | `server/responses.xlsx` |
| Uploaded receipts | `server/uploads/` |
| Your admin password | `server/.env` → `ADMIN_KEY` |
| Frontend source | `client/` |
| Backend source | `server/` |
