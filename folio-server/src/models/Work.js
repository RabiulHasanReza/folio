import mongoose from "mongoose";
// One model for books, stories and poems.
const workSchema = new mongoose.Schema({
  type: { type: String, enum: ["book", "story", "poem"], required: true, index: true },
  title: { type: String, required: true, trim: true, maxlength: 200 },
  author: { type: String, required: true, trim: true, maxlength: 120 },
  year: { type: String, trim: true },
  genre: { type: String, trim: true, index: true },
  quote: { type: String, maxlength: 300 },
  excerpt: { type: String, maxlength: 4000 },        // books: teaser shown on detail page
  body: { type: String, maxlength: 200000 },         // stories & poems: full text, read on-site
  coverUrl: String,
  coverPublicId: String,
  color: String,                                      // spine/cover colour taken from the uploaded cover
  ink: String,
  fileUrl: String,                                    // books: uploaded PDF/EPUB
  filePublicId: String,
  rightsConfirmed: { type: Boolean, default: false }, // uploader confirms they may share this
  status: { type: String, enum: ["pending", "approved", "rejected", "hidden"], default: "pending", index: true },
  rejectionNote: String,
  submittedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  ratingAvg: { type: Number, default: 0 },
  ratingCount: { type: Number, default: 0 },
}, { timestamps: true });
workSchema.index({ title: "text", author: "text" });
export default mongoose.model("Work", workSchema);
