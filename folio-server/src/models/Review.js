import mongoose from "mongoose";
import Work from "./Work.js";
const reviewSchema = new mongoose.Schema({
  work: { type: mongoose.Schema.Types.ObjectId, ref: "Work", required: true, index: true },
  user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  rating: { type: Number, min: 1, max: 5, required: true },
  text: { type: String, trim: true, maxlength: 2000 },
  status: { type: String, enum: ["pending", "approved", "rejected"], default: "pending", index: true },
}, { timestamps: true });
reviewSchema.index({ work: 1, user: 1 }, { unique: true }); // one review per user per work

// Ratings only count approved reviews.
export async function recomputeRating(workId) {
  const [agg] = await mongoose.model("Review").aggregate([
    { $match: { work: new mongoose.Types.ObjectId(workId), status: "approved" } },
    { $group: { _id: null, avg: { $avg: "$rating" }, n: { $sum: 1 } } },
  ]);
  await Work.findByIdAndUpdate(workId, {
    ratingAvg: agg ? Math.round(agg.avg * 10) / 10 : 0,
    ratingCount: agg ? agg.n : 0,
  });
}
export default mongoose.model("Review", reviewSchema);
