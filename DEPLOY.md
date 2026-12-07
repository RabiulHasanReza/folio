# Deploying Folio (GitHub → Render + Vercel)

Frontend: **Vercel** (free) · API: **Render** (free) · Database: **MongoDB Atlas** · Files: **Cloudinary**
Both Vercel and Render redeploy automatically every time you push to GitHub.

## 1. Push to GitHub
    cd folio                      # the folder containing folio-server, folio-web, render.yaml
    git init && git add . && git commit -m "Folio"
    git branch -M main
    git remote add origin https://github.com/YOUR-NAME/folio.git     # create an empty repo on github.com first
    git push -u origin main
`.env` files are git-ignored, so your secrets never leave your computer.

## 2. Atlas: allow Render to connect
Atlas → Network Access → add `0.0.0.0/0` (Render's free IPs change, so a fixed IP isn't possible).
Keep a strong database password.

## 3. Deploy the API on Render
1. render.com → New → **Blueprint** → pick your repo (it reads `render.yaml`).
   (Or New → Web Service: root directory `folio-server`, build `npm install`, start `npm start`.)
2. Fill in the environment variables it asks for. Leave `CLIENT_URL` empty for now.
3. When it's live, note the URL, e.g. `https://folio-api.onrender.com`. Check `/api/health`.
4. In the service's **Shell** tab run `npm run seed` once to create your admin account.

## 4. Deploy the frontend on Vercel
1. vercel.com → Add New → Project → import the repo.
2. **Root Directory: `folio-web`**. Framework: Vite (auto-detected).
3. Environment variables:
       VITE_API_URL=https://folio-api.onrender.com/api
       VITE_GOOGLE_CLIENT_ID=your-google-client-id
4. Deploy. You get `https://your-project.vercel.app`.

## 5. Connect them
- Render → your service → Environment → set `CLIENT_URL` to your exact Vercel URL (no trailing slash). It redeploys.
- Google Cloud → Credentials → your OAuth client → add the Vercel URL under **Authorized JavaScript origins**.

## Email
**Gmail SMTP works locally but NOT on Render's free plan**: Render blocks outbound SMTP (ports 25, 465, 587) on free
web services. Options: (a) upgrade the Render service to a paid instance, (b) host the API somewhere that allows SMTP, or
(c) send through an HTTPS email API (Resend with a verified domain, or Brevo, which only needs a verified sender address).

### Gmail API (best option: your own Gmail, works on Render free)
Set `GMAIL_USER`, `GOOGLE_CLIENT_SECRET` and `GMAIL_REFRESH_TOKEN` in Render (`GOOGLE_CLIENT_ID` is already there).
Get the refresh token from the Google OAuth Playground using scope `https://www.googleapis.com/auth/gmail.send`,
with the Gmail API enabled and the OAuth consent screen published "In production" (otherwise the token expires in 7 days).

### Brevo (alternative for the free Render plan)
Sign up at brevo.com, add and verify your sender address (Senders & IP), create an API key (SMTP & API → API Keys), then set
`BREVO_API_KEY` and `BREVO_SENDER_EMAIL` in Render. A Gmail sender may land in spam; a domain you own fixes that.

### Resend
Resend's free plan only delivers to your own account email until you verify a domain you own
(Resend → Domains). After that set `MAIL_FROM=Folio <hello@yourdomain.com>`. Without a verified domain, other readers won't receive their codes.

## Good to know
- Render's free API sleeps after ~15 min idle; the first request after that takes ~30–60 s.
  A free uptime pinger (e.g. UptimeRobot hitting `/api/health` every 10 min) keeps it awake.
- Custom domain: add it in Vercel (frontend) and update `CLIENT_URL` + Google origins to match.
