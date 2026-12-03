# Folio (full stack)

folio-server/  Express + MongoDB + Cloudinary API
folio-web/     React + Vite frontend (your original design, wired to the API)
DEPLOY.md      GitHub → Render + Vercel guide

## Run locally
1. cd folio-server && cp .env.example .env && npm install && npm run seed && npm run dev   (port 4000)
2. cd folio-web    && cp .env.example .env && npm install && npm run dev                    (port 5173)
Without RESEND_API_KEY, email verification codes are printed in the server terminal.
