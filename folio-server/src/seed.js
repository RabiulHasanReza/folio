// Creates (or promotes) the single admin account from ADMIN_EMAIL / ADMIN_PASSWORD.
import "dotenv/config";
import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import User from "./models/User.js";

await mongoose.connect(process.env.MONGODB_URI);
const email = process.env.ADMIN_EMAIL.toLowerCase();
const passwordHash = await bcrypt.hash(process.env.ADMIN_PASSWORD, 12);
await User.findOneAndUpdate({ email }, { $set: { role: "admin", passwordHash, emailVerified: true }, $setOnInsert: { name: "Admin", email } }, { upsert: true });
console.log(`Admin ready: ${email}`);
await mongoose.disconnect();
