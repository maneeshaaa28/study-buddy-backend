const mongoose = require('mongoose');

// Dynamic data: "Mood and fatigue" from the Data Collection slide.
// Used by the Recommendation Engine to adjust session length / breaks.
const moodLogSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    mood: { type: String, enum: ['low', 'neutral', 'high'], required: true },
    fatigueLevel: { type: Number, min: 1, max: 5, required: true }, // 1 = fresh, 5 = exhausted
    loggedAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

module.exports = mongoose.model('MoodLog', moodLogSchema);
