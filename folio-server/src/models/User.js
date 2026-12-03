import mongoose from "mongoose";
const userSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, maxlength: 80 },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  passwordHash: { type: String },            // absent for Google-only accounts
  googleId: { type: String, index: true, sparse: true },
  avatar: String,
  emailVerified: { type: Boolean, default: false },
  otpHash: String,
  otpExpires: Date,
  otpAttempts: { type: Number, default: 0 },
  otpSentAt: Date,
  role: { type: String, enum: ["user", "admin"], default: "user" },
  saved: [{ type: mongoose.Schema.Types.ObjectId, ref: "Work" }],
}, { timestamps: true });
userSchema.methods.toSafe = function () {
  return { id: this._id, name: this.name, email: this.email, avatar: this.avatar, role: this.role };
};
export default mongoose.model("User", userSchema);
