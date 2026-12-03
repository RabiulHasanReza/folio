# Folio API

Express + MongoDB + Cloudinary. Setup:

    cp .env.example .env     # fill in values
    npm install
    npm run seed             # creates your admin account
    npm run dev

## Endpoints
Auth:    POST /api/auth/register | /login | /google (credential) · GET /api/auth/me
Works:   GET /api/works (?type&genre&q&page) · GET /api/works/genres · GET /api/works/:id
         POST /api/works (multipart: fields + cover + file) -> pending (admin: approved)
Reviews: GET /api/works/:id/reviews · POST /api/works/:id/reviews {rating,text} -> pending
Me:      GET /api/me/saved · POST|DELETE /api/me/saved/:id · GET /api/me/submissions | /reviews
Admin:   GET /api/admin/stats | /queue/works | /queue/reviews | /users
         PATCH /api/admin/works/:id/status | /reviews/:id/status {status,rejectionNote?}
         PUT|DELETE /api/admin/works/:id · DELETE /api/admin/reviews/:id

Auth is a Bearer JWT (send `Authorization: Bearer <token>`).
