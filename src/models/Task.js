const mongoose = require('mongoose');

const taskSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    title: { type: String, required: true, trim: true },
    subject: { type: String, required: true, trim: true },
    description: { type: String, trim: true, default: '' },

    priority: { type: String, enum: ['low', 'medium', 'high'], default: 'medium' },
    deadline: { type: Date, required: true },

    estimatedDurationMinutes: { type: Number, default: 30, min: 5 },
    status: { type: String, enum: ['pending', 'in-progress', 'completed'], default: 'pending' },

    completedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

taskSchema.index({ user: 1, deadline: 1 });

module.exports = mongoose.model('Task', taskSchema);
