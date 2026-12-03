import { Router } from "express";
import mongoose from "mongoose";
import { z } from "zod";
import Work from "../models/Work.js";
import Review, { recomputeRating } from "../models/Review.js";
import { optionalAuth, requireAuth } from "../middleware/auth.js";
import { upload, uploadBuffer, paletteFrom } from "../middleware/upload.js";

const r = Router();
const validId = (req, res, next) =>
  mongoose.isValidObjectId(req.params.id) ? next() : res.status(404).json({ error: "Not found." });
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// Browse: approved works only. ?type=book|story|poem &genre= &q= &page= &limit=
r.get("/", async (req, res) => {
  const { type, genre, q } = req.query;
  const page = Math.max(1, parseInt(req.query.page) || 1);
  const limit = Math.min(48, parseInt(req.query.limit) || 24);
  const filter = { status: "approved" };
  if (["book", "story", "poem"].includes(type)) filter.type = type;
  if (genre && genre !== "All books") filter.genre = genre;
  if (q) filter.$or = [{ title: new RegExp(esc(String(q)), "i") }, { author: new RegExp(esc(String(q)), "i") }];
  const [items, total] = await Promise.all([
    Work.find(filter).select("-body -filePublicId -coverPublicId").sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit),
    Work.countDocuments(filter),
  ]);
  res.json({ items, total, page, pages: Math.ceil(total / limit) });
});

r.get("/genres", async (_req, res) => res.json(await Work.distinct("genre", { status: "approved", genre: { $ne: null } })));

// Detail: approved for everyone; pending/rejected only for owner or admin.
r.get("/:id", validId, optionalAuth, async (req, res) => {
  const w = await Work.findById(req.params.id).populate("submittedBy", "name");
  if (!w) return res.status(404).json({ error: "Not found." });
  const canSee = w.status === "approved" || (req.user && (req.user.role === "admin" || w.submittedBy._id.equals(req.user._id)));
  if (!canSee) return res.status(404).json({ error: "Not found." });
  res.json(w);
});

const submitSchema = z.object({
  type: z.enum(["book", "story", "poem"]),
  title: z.string().min(1).max(200),
  author: z.string().min(1).max(120),
  year: z.string().max(10).optional(),
  genre: z.string().max(50).optional(),
  quote: z.string().max(300).optional(),
  excerpt: z.string().max(4000).optional(),
  body: z.string().max(200000).optional(),
  rightsConfirmed: z.union([z.literal("true"), z.literal(true)]),
});

// Submit (multipart/form-data: fields + optional `cover` image + `file` PDF/EPUB).
// Admin posts publish immediately; everyone else goes to the approval queue.
r.post("/", requireAuth, upload, async (req, res) => {
  const p = submitSchema.safeParse(req.body);
  if (!p.success) return res.status(400).json({ error: "Please fill the required fields and confirm you have the right to share this." });
  const d = p.data;
  if (d.type !== "book" && !d.body?.trim()) return res.status(400).json({ error: "Stories and poems need their text." });
  if (d.type === "book" && !req.files?.file && !d.excerpt) return res.status(400).json({ error: "Books need an uploaded file or an excerpt." });
  const isAdmin = req.user.role === "admin";
  const w = new Work({ ...d, rightsConfirmed: true, submittedBy: req.user._id, status: isAdmin ? "approved" : "pending" });
  try {
    if (req.files?.cover?.[0]) {
      const c = await uploadBuffer(req.files.cover[0].buffer, { folder: "covers" });
      w.coverUrl = c.secure_url; w.coverPublicId = c.public_id; Object.assign(w, paletteFrom(c));
    }
    if (d.type === "book" && req.files?.file?.[0]) {
      const f = await uploadBuffer(req.files.file[0].buffer, { folder: "files", resourceType: "raw" });
      w.fileUrl = f.secure_url; w.filePublicId = f.public_id;
    }
    await w.save();
    res.status(201).json(w);
  } catch (e) { console.error("UPLOAD ERROR:", e); res.status(500).json({ error: "Upload failed. Please try again." }); }
});

// Reviews --------------------------------------------------------------
r.get("/:id/reviews", validId, async (req, res) => {
  res.json(await Review.find({ work: req.params.id, status: "approved" }).populate("user", "name avatar").sort({ createdAt: -1 }));
});

// One review per user per work; creating or editing sends it back to pending.
r.post("/:id/reviews", validId, requireAuth, async (req, res) => {
  const p = z.object({ rating: z.number().int().min(1).max(5), text: z.string().max(2000).optional() }).safeParse(req.body);
  if (!p.success) return res.status(400).json({ error: "Rating must be 1 to 5." });
  const w = await Work.findOne({ _id: req.params.id, status: "approved" });
  if (!w) return res.status(404).json({ error: "Not found." });
  const rev = await Review.findOneAndUpdate(
    { work: w._id, user: req.user._id },
    { ...p.data, status: "pending" },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );
  await recomputeRating(w._id);
  res.status(201).json({ review: rev, message: "Thank you! Your review will appear once approved." });
});

export default r;
