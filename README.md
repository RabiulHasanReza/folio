# Folio (full stack)

folio-server/  Express + MongoDB + Cloudinary API   (see its README)
folio-web/     React + Vite frontend (your original design, wired to the API)

## Run it
1. cd folio-server && cp .env.example .env && npm install && npm run seed && npm run dev   (port 4000)
2. cd folio-web    && cp .env.example .env && npm install && npm run dev                    (port 5173)
3. Sign in at /login with ADMIN_EMAIL / ADMIN_PASSWORD, then use "Share a story" > Book to upload your first books.

Google login: create an OAuth "Web" client in Google Cloud, add http://localhost:5173 as an
authorized JavaScript origin, and put the same client ID in both .env files.
