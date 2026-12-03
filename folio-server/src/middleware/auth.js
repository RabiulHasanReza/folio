import jwt from "jsonwebtoken";
import User from "../models/User.js";

export const signToken = (user) =>
  jwt.sign({ sub: user._id.toString() }, process.env.JWT_SECRET, { expiresIn: "7d" });

async function load(req) {
  const h = req.headers.authorization || "";
  if (!h.startsWith("Bearer ")) return null;
  try {
    const { sub } = jwt.verify(h.slice(7), process.env.JWT_SECRET);
    return await User.findById(sub);
  } catch { return null; }
}
export async function optionalAuth(req, _res, next) { req.user = await load(req); next(); }
export async function requireAuth(req, res, next) {
  req.user = await load(req);
  if (!req.user) return res.status(401).json({ error: "Please sign in." });
  next();
}
export async function requireAdmin(req, res, next) {
  req.user = await load(req);
  if (!req.user) return res.status(401).json({ error: "Please sign in." });
  if (req.user.role !== "admin") return res.status(403).json({ error: "Admins only." });
  next();
}
