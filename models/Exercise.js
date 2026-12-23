import mongoose from "mongoose";

// Languages an exercise can be checked in: the ones the browser code runner supports.
export const EXERCISE_LANGUAGES = ["python", "javascript"];

/** A practice exercise on one concept: write a function, then run it against `checks` in the browser. */
const ExerciseSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    concept: { type: String, required: true },
    language: { type: String, enum: EXERCISE_LANGUAGES, required: true },
    title: { type: String, required: true },
    task: { type: String, required: true },
    starter: { type: String, required: true },
    solution: { type: String, required: true },
    // Each check is a call and the value it should return, both as code: `count_even([1, 2])` → `1`.
    checks: [new mongoose.Schema({ call: String, expected: String }, { _id: false })],
    hints: [String],
    // Set once the browser has run the solution and it passed every check. Unverified exercises are never listed.
    verified: { type: Boolean, default: false },
    // Written to replace one whose solution failed its own checks. Only one free replacement per exercise.
    replacement: { type: Boolean },
    // the learner's latest attempt
    code: { type: String, maxlength: 10_000 },
    attempts: { type: Number, default: 0 },
    revealedAt: { type: Date },
    solvedAt: { type: Date },
  },
  { timestamps: true }
);

export default mongoose.model("Exercise", ExerciseSchema);
