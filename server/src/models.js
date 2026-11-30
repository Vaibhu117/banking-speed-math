import mongoose from "mongoose";

const userSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, maxlength: 60 },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  passwordHash: { type: String, required: true },
  role: { type: String, enum: ["student", "admin"], default: "student" },
  dailyTarget: { type: Number, default: 20, min: 1, max: 200 }
}, { timestamps: true });

const attemptSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
  topic: { type: String, required: true },
  difficulty: { type: String, enum: ["Easy", "Medium", "Hard"] },
  mode: { type: String, enum: ["practice", "speed-test"], default: "practice" },
  total: Number, correct: Number, wrong: Number, skipped: Number,
  score: Number, accuracy: Number, durationSeconds: Number,
  averageSeconds: Number, createdAt: { type: Date, default: Date.now }
});

export const User = mongoose.model("User", userSchema);
export const Attempt = mongoose.model("Attempt", attemptSchema);