const mongoose = require('mongoose');

// One record per completed Pomodoro / focus session.
// This is "dynamic data": task completion rate & focus levels come from here.
const studySessionSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    task: { type: mongoose.Schema.Types.ObjectId, ref: 'Task', default: null },
    subject: { type: String, required: true, trim: true },

    type: { type: String, enum: ['focus', 'break'], default: 'focus' },
    plannedDurationMinutes: { type: Number, required: true, default: 25 },
    actualDurationMinutes: { type: Number, required: true },

    completed: { type: Boolean, default: true }, // false if user stopped early
    focusRating: { type: Number, min: 1, max: 5, default: null }, // self-reported 1-5

    startedAt: { type: Date, required: true },
    endedAt: { type: Date, required: true },
  },
  { timestamps: true }
);

studySessionSchema.index({ user: 1, subject: 1, createdAt: -1 });

module.exports = mongoose.model('StudySession', studySessionSchema);
