import { Router } from "express";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { OAuth2Client } from "google-auth-library";
import User from "../models/User.js";
import { requireAuth, signToken } from "../middleware/auth.js";

const r = Router();
const google = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);
const session = (u) => ({ token: signToken(u), user: u.toSafe() });

r.post("/register", async (req, res) => {
  const p = z.object({ name: z.string().min(1).max(80), email: z.string().email(), password: z.string().min(8).max(100) }).safeParse(req.body);
  if (!p.success) return res.status(400).json({ error: "Enter a name, valid email, and a password of 8+ characters." });
  if (await User.findOne({ email: p.data.email.toLowerCase() })) return res.status(409).json({ error: "That email is already registered." });
  const user = await User.create({ name: p.data.name, email: p.data.email, passwordHash: await bcrypt.hash(p.data.password, 12) });
  res.status(201).json(session(user));
});

r.post("/login", async (req, res) => {
  const { email, password } = req.body || {};
  const user = await User.findOne({ email: String(email || "").toLowerCase() });
  if (!user?.passwordHash || !(await bcrypt.compare(String(password || ""), user.passwordHash)))
    return res.status(401).json({ error: "Incorrect email or password." });
  res.json(session(user));
});

// Frontend sends the Google Identity Services ID token ("credential").
r.post("/google", async (req, res) => {
  try {
    const ticket = await google.verifyIdToken({ idToken: req.body?.credential, audience: process.env.GOOGLE_CLIENT_ID });
    const g = ticket.getPayload();
    if (!g?.email_verified) return res.status(401).json({ error: "Google email not verified." });
    let user = await User.findOne({ $or: [{ googleId: g.sub }, { email: g.email.toLowerCase() }] });
    if (!user) user = await User.create({ name: g.name || g.email, email: g.email, googleId: g.sub, avatar: g.picture });
    else if (!user.googleId) { user.googleId = g.sub; user.avatar ||= g.picture; await user.save(); }
    res.json(session(user));
  } catch { res.status(401).json({ error: "Google sign-in failed." }); }
});

r.get("/me", requireAuth, (req, res) => res.json({ user: req.user.toSafe() }));
export default r;
