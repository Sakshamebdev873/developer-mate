import mongoose from "mongoose";
import { HELP_LEVELS } from "./Conversation.js";

export const LEVELS = ["new", "some", "comfortable"];
export const GOALS = ["school", "job", "hobby", "other"];

// What the learner told Dev Mate about themselves. Added to the system prompt so answers start at the right level.
const ProfileSchema = new mongoose.Schema(
  {
    level: { type: String, enum: LEVELS },
    languages: { type: [String], default: [] },
    goal: { type: String, enum: GOALS },
    // Language for explanations ("Hindi", "Español"). Code and technical terms stay in English.
    replyLanguage: { type: String, trim: true, maxlength: 40 },
    // Help level new chats start at.
    defaultHelp: { type: String, enum: HELP_LEVELS, default: "show" },
  },
  { _id: false }
);

const UserSchema = new mongoose.Schema(
  {
    name: { type: String, trim: true, maxlength: 60 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    password: { type: String, required: true, select: false },
    // When the person confirmed they're 18 or older. Google's Gemini API terms allow adults only.
    // Accounts created before the age gate have no value until they confirm.
    ageConfirmedAt: { type: Date },
    // Part of every session token. Bumping it signs out every device (password change, "log out everywhere").
    tokenVersion: { type: Number, default: 0 },
    profile: { type: ProfileSchema, default: () => ({}) },
    // Set when the learner answers (or skips) the first-run questions.
    onboardedAt: { type: Date },
  },
  { timestamps: true }
);

UserSchema.methods.toPublic = function toPublic() {
  const p = this.profile ?? {};
  return {
    id: this._id,
    name: this.name || this.email.split("@")[0],
    email: this.email,
    ageConfirmed: Boolean(this.ageConfirmedAt),
    onboarded: Boolean(this.onboardedAt),
    profile: {
      level: p.level ?? null,
      languages: p.languages ?? [],
      goal: p.goal ?? null,
      replyLanguage: p.replyLanguage ?? "",
      defaultHelp: p.defaultHelp ?? "show",
    },
  };
};

export default mongoose.model("User", UserSchema);
