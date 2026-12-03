import crypto from "crypto";
import { Router } from "express";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { OAuth2Client } from "google-auth-library";
import User from "../models/User.js";
import { requireAuth, signToken } from "../middleware/auth.js";
import { sendOtpEmail } from "../mail.js";

const r = Router();
const google = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);
const session = (u) => ({ token: signToken(u), user: u.toSafe() });
const OTP_MINUTES = 10, RESEND_SECONDS = 60, MAX_ATTEMPTS = 5;

const hashCode = (code) => crypto.createHmac("sha256", process.env.JWT_SECRET).update(code).digest("hex");

// Generates a fresh 6-digit code, stores only its hash, and emails it.
async function issueOtp(user) {
  const code = String(crypto.randomInt(0, 1000000)).padStart(6, "0");
  user.otpHash = hashCode(code);
  user.otpExpires = new Date(Date.now() + OTP_MINUTES * 60 * 1000);
  user.otpAttempts = 0;
  user.otpSentAt = new Date();
  await user.save();
  await sendOtpEmail(user.email, user.name, code);
}
const cooledDown = (u) => !u.otpSentAt || Date.now() - u.otpSentAt.getTime() > RESEND_SECONDS * 1000;
const needsVerification = (res, email, status = 200, extra = {}) =>
  res.status(status).json({ needsVerification: true, email, ...extra });

r.post("/register", async (req, res) => {
  const p = z.object({ name: z.string().min(1).max(80), email: z.string().email(), password: z.string().min(8).max(100) }).safeParse(req.body);
  if (!p.success) return res.status(400).json({ error: "Enter a name, valid email, and a password of 8+ characters." });
  const email = p.data.email.toLowerCase();
  let user = await User.findOne({ email });
  if (user && (user.emailVerified || !user.passwordHash)) return res.status(409).json({ error: "That email is already registered." });
  const passwordHash = await bcrypt.hash(p.data.password, 12);
  if (user) Object.assign(user, { name: p.data.name, passwordHash }); // retry before verifying: just refresh the details
  else user = new User({ name: p.data.name, email, passwordHash });
  try { await issueOtp(user); }
  catch (e) { console.error("OTP EMAIL ERROR:", e.message); return res.status(502).json({ error: "We couldn't send the verification email. Please try again." }); }
  needsVerification(res, email, 201);
});

r.post("/verify", async (req, res) => {
  const email = String(req.body?.email || "").toLowerCase();
  const code = String(req.body?.code || "").trim();
  const user = await User.findOne({ email });
  if (!user || !user.otpHash) return res.status(400).json({ error: "Invalid or expired code." });
  if (user.otpExpires < new Date()) return res.status(400).json({ error: "That code has expired. Please request a new one." });
  if (user.otpAttempts >= MAX_ATTEMPTS) return res.status(429).json({ error: "Too many attempts. Please request a new code." });
  const a = Buffer.from(hashCode(code)), b = Buffer.from(user.otpHash);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    user.otpAttempts += 1; await user.save();
    return res.status(400).json({ error: "That code isn't right." });
  }
  Object.assign(user, { emailVerified: true, otpHash: undefined, otpExpires: undefined, otpAttempts: 0 });
  await user.save();
  res.json(session(user));
});

r.post("/resend", async (req, res) => {
  const user = await User.findOne({ email: String(req.body?.email || "").toLowerCase() });
  // Same response whether or not the account exists, so emails can't be probed.
  if (user && !user.emailVerified && user.passwordHash) {
    if (!cooledDown(user)) return res.status(429).json({ error: `Please wait ${RESEND_SECONDS} seconds before requesting another code.` });
    try { await issueOtp(user); } catch (e) { console.error("OTP EMAIL ERROR:", e.message); return res.status(502).json({ error: "We couldn't send the email. Please try again." }); }
  }
  res.json({ ok: true });
});

r.post("/login", async (req, res) => {
  const { email, password } = req.body || {};
  const user = await User.findOne({ email: String(email || "").toLowerCase() });
  if (!user?.passwordHash || !(await bcrypt.compare(String(password || ""), user.passwordHash)))
    return res.status(401).json({ error: "Incorrect email or password." });
  if (!user.emailVerified) {
    if (cooledDown(user)) await issueOtp(user).catch((e) => console.error("OTP EMAIL ERROR:", e.message));
    return needsVerification(res, user.email, 403, { error: "Please verify your email to continue." });
  }
  res.json(session(user));
});

// Frontend sends the Google Identity Services ID token ("credential"). Google has already verified the email.
r.post("/google", async (req, res) => {
  try {
    const ticket = await google.verifyIdToken({ idToken: req.body?.credential, audience: process.env.GOOGLE_CLIENT_ID });
    const g = ticket.getPayload();
    if (!g?.email_verified) return res.status(401).json({ error: "Google email not verified." });
    let user = await User.findOne({ $or: [{ googleId: g.sub }, { email: g.email.toLowerCase() }] });
    if (!user) user = await User.create({ name: g.name || g.email, email: g.email, googleId: g.sub, avatar: g.picture, emailVerified: true });
    else if (!user.googleId || !user.emailVerified) { user.googleId ||= g.sub; user.avatar ||= g.picture; user.emailVerified = true; await user.save(); }
    res.json(session(user));
  } catch { res.status(401).json({ error: "Google sign-in failed." }); }
});

r.get("/me", requireAuth, (req, res) => res.json({ user: req.user.toSafe() }));
export default r;
