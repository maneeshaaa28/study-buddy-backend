const mongoose = require('mongoose');

// Dynamic data: "Quiz performance" from the Data Collection slide.
// Feeds subject-wise performance analytics + weak-topic detection.
const quizResultSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    subject: { type: String, required: true, trim: true },
    topic: { type: String, trim: true, default: '' },

    score: { type: Number, required: true, min: 0 },
    totalMarks: { type: Number, required: true, min: 1 },

    takenAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

quizResultSchema.virtual('percentage').get(function () {
  return Math.round((this.score / this.totalMarks) * 100);
});
quizResultSchema.set('toJSON', { virtuals: true });

module.exports = mongoose.model('QuizResult', quizResultSchema);
