import "dotenv/config";
import express from "express";
import cors from "cors";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import mongoose from "mongoose";
import auth from "./routes/auth.js";
import works from "./routes/works.js";
import me from "./routes/me.js";
import admin from "./routes/admin.js";

const app = express();
app.set("trust proxy", 1); // behind Render's proxy: correct client IPs for rate limiting
app.use(helmet());
app.use(cors({ origin: process.env.CLIENT_URL, credentials: true }));
app.use(express.json({ limit: "1mb" }));
app.use("/api", rateLimit({ windowMs: 15 * 60 * 1000, limit: 600 }));
app.use("/api/auth", rateLimit({ windowMs: 15 * 60 * 1000, limit: 30 }));

app.get("/api/health", (_req, res) => res.json({ ok: true }));
app.use("/api/auth", auth);
app.use("/api/works", works);
app.use("/api/me", me);
app.use("/api/admin", admin);

app.use((_req, res) => res.status(404).json({ error: "Not found." }));
app.use((err, _req, res, _next) => {
  console.error(err);
  const bad = err.code === "LIMIT_FILE_SIZE" || err.message?.startsWith("Unsupported");
  res.status(bad ? 400 : 500).json({ error: err.code === "LIMIT_FILE_SIZE" ? "File too large (25 MB max)." : bad ? err.message : "Something went wrong." });
});

await mongoose.connect(process.env.MONGODB_URI);
app.listen(process.env.PORT || 4000, () => console.log(`Folio API on :${process.env.PORT || 4000}`));
