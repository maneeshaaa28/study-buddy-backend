const mongoose = require('mongoose');

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    password: { type: String, required: true, minlength: 6 },

    // --- Static data (from "Data Collection" slide) ---
    subjects: [{ type: String, trim: true }],
    studyGoals: { type: String, trim: true, default: '' },
    availableStudyHoursPerDay: { type: Number, default: 2, min: 0, max: 24 },

    // Gamification for Dashboard ("streaks")
    currentStreak: { type: Number, default: 0 },
    longestStreak: { type: Number, default: 0 },
    lastActiveDate: { type: Date, default: null },
  },
  { timestamps: true }
);

module.exports = mongoose.model('User', userSchema);
