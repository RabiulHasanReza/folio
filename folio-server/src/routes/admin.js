import { Router } from "express";
import mongoose from "mongoose";
import { z } from "zod";
import Work from "../models/Work.js";
import Review, { recomputeRating } from "../models/Review.js";
import User from "../models/User.js";
import { requireAdmin } from "../middleware/auth.js";
import { upload, uploadBuffer, destroyAsset, paletteFrom } from "../middleware/upload.js";

const r = Router();
r.use(requireAdmin);
r.param("id", (req, res, next, id) => (mongoose.isValidObjectId(id) ? next() : res.status(404).json({ error: "Not found." })));

r.get("/stats", async (_req, res) => {
  const [pendingWorks, pendingReviews, works, users] = await Promise.all([
    Work.countDocuments({ status: "pending" }), Review.countDocuments({ status: "pending" }),
    Work.countDocuments({ status: "approved" }), User.countDocuments(),
  ]);
  res.json({ pendingWorks, pendingReviews, works, users });
});

// Approval queues
r.get("/queue/works", async (_req, res) =>
  res.json(await Work.find({ status: "pending" }).populate("submittedBy", "name email").sort({ createdAt: 1 })));
r.get("/queue/reviews", async (_req, res) =>
  res.json(await Review.find({ status: "pending" }).populate("user", "name email").populate("work", "title type").sort({ createdAt: 1 })));

const decision = z.object({ status: z.enum(["approved", "rejected"]), rejectionNote: z.string().max(500).optional() });
r.patch("/works/:id/status", async (req, res) => {
  const p = decision.safeParse(req.body);
  if (!p.success) return res.status(400).json({ error: "Invalid status." });
  const w = await Work.findByIdAndUpdate(req.params.id, { status: p.data.status, rejectionNote: p.data.rejectionNote }, { new: true });
  w ? res.json(w) : res.status(404).json({ error: "Not found." });
});
r.patch("/reviews/:id/status", async (req, res) => {
  const p = decision.pick({ status: true }).safeParse(req.body);
  if (!p.success) return res.status(400).json({ error: "Invalid status." });
  const rev = await Review.findByIdAndUpdate(req.params.id, { status: p.data.status }, { new: true });
  if (!rev) return res.status(404).json({ error: "Not found." });
  await recomputeRating(rev.work);
  res.json(rev);
});

// Library management: approved (live) and hidden works
r.get("/works", async (req, res) => {
  const status = req.query.status === "hidden" ? "hidden" : "approved";
  res.json(await Work.find({ status }).select("-body").sort({ updatedAt: -1 }).limit(200));
});
// Hide removes a work from Discover without deleting anything; restore brings it back.
r.patch("/works/:id/hide", async (req, res) => {
  const w = await Work.findOneAndUpdate({ _id: req.params.id, status: "approved" }, { status: "hidden" }, { new: true });
  w ? res.json(w) : res.status(404).json({ error: "Not found or not live." });
});
r.patch("/works/:id/restore", async (req, res) => {
  const w = await Work.findOneAndUpdate({ _id: req.params.id, status: "hidden" }, { status: "approved" }, { new: true });
  w ? res.json(w) : res.status(404).json({ error: "Not found or not hidden." });
});

// Edit any work (text fields, and optionally replace the cover)
r.put("/works/:id", upload, async (req, res) => {
  const w = await Work.findById(req.params.id);
  if (!w) return res.status(404).json({ error: "Not found." });
  for (const k of ["title", "author", "year", "genre", "quote", "excerpt", "body"]) if (req.body[k] !== undefined) w[k] = req.body[k];
  if (req.files?.cover?.[0]) {
    await destroyAsset(w.coverPublicId);
    const c = await uploadBuffer(req.files.cover[0].buffer, { folder: "covers" });
    w.coverUrl = c.secure_url; w.coverPublicId = c.public_id; Object.assign(w, paletteFrom(c));
  }
  await w.save();
  res.json(w);
});

r.delete("/works/:id", async (req, res) => {
  const w = await Work.findByIdAndDelete(req.params.id);
  if (!w) return res.status(404).json({ error: "Not found." });
  await Promise.all([destroyAsset(w.coverPublicId), destroyAsset(w.filePublicId, "raw"), Review.deleteMany({ work: w._id }),
    User.updateMany({}, { $pull: { saved: w._id } })]);
  res.json({ deleted: true });
});
r.delete("/reviews/:id", async (req, res) => {
  const rev = await Review.findByIdAndDelete(req.params.id);
  if (rev) await recomputeRating(rev.work);
  res.json({ deleted: !!rev });
});

r.get("/users", async (_req, res) => res.json(await User.find().select("name email role createdAt").sort({ createdAt: -1 })));
export default r;
