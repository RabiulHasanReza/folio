import { Router } from "express";
import mongoose from "mongoose";
import Work from "../models/Work.js";
import Review from "../models/Review.js";
import User from "../models/User.js";
import { requireAuth } from "../middleware/auth.js";

const r = Router();
r.use(requireAuth);

r.get("/saved", async (req, res) => {
  const u = await User.findById(req.user._id).populate({ path: "saved", match: { status: "approved" }, select: "-body" });
  res.json(u.saved);
});
r.post("/saved/:id", async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id) || !(await Work.exists({ _id: req.params.id, status: "approved" })))
    return res.status(404).json({ error: "Not found." });
  await User.updateOne({ _id: req.user._id }, { $addToSet: { saved: req.params.id } });
  res.json({ saved: true });
});
r.delete("/saved/:id", async (req, res) => {
  await User.updateOne({ _id: req.user._id }, { $pull: { saved: req.params.id } });
  res.json({ saved: false });
});
r.get("/submissions", async (req, res) => res.json(await Work.find({ submittedBy: req.user._id }).select("-body").sort({ createdAt: -1 })));
r.get("/reviews", async (req, res) => res.json(await Review.find({ user: req.user._id }).populate("work", "title type").sort({ createdAt: -1 })));
export default r;
