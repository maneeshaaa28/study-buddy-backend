const Task = require('../models/Task');
const User = require('../models/User');

// @route POST /api/tasks
const createTask = async (req, res, next) => {
  try {
    const { title, subject, description, priority, deadline, estimatedDurationMinutes } = req.body;

    if (!title || !subject || !deadline) {
      return res.status(400).json({ message: 'title, subject and deadline are required' });
    }

    const task = await Task.create({
      user: req.user._id,
      title,
      subject,
      description,
      priority,
      deadline,
      estimatedDurationMinutes,
    });

    res.status(201).json({ task });
  } catch (err) {
    next(err);
  }
};

// @route GET /api/tasks
// Supports ?status=pending&subject=Maths&sort=deadline
const getTasks = async (req, res, next) => {
  try {
    const { status, subject } = req.query;
    const filter = { user: req.user._id };
    if (status) filter.status = status;
    if (subject) filter.subject = subject;

    // Sorted by priority (high first) then nearest deadline first —
    // matches "Task Prioritization" + "Deadline Tracking" from the Planner slide.
    const priorityWeight = { high: 0, medium: 1, low: 2 };
    const tasks = await Task.find(filter).sort({ deadline: 1 });
    tasks.sort((a, b) => priorityWeight[a.priority] - priorityWeight[b.priority]);

    res.json({ count: tasks.length, tasks });
  } catch (err) {
    next(err);
  }
};

// @route GET /api/tasks/:id
const getTaskById = async (req, res, next) => {
  try {
    const task = await Task.findOne({ _id: req.params.id, user: req.user._id });
    if (!task) return res.status(404).json({ message: 'Task not found' });
    res.json({ task });
  } catch (err) {
    next(err);
  }
};

// @route PUT /api/tasks/:id
const updateTask = async (req, res, next) => {
  try {
    const task = await Task.findOne({ _id: req.params.id, user: req.user._id });
    if (!task) return res.status(404).json({ message: 'Task not found' });

    const fields = ['title', 'subject', 'description', 'priority', 'deadline', 'estimatedDurationMinutes', 'status'];
    fields.forEach((f) => {
      if (req.body[f] !== undefined) task[f] = req.body[f];
    });

    if (req.body.status === 'completed' && !task.completedAt) {
      task.completedAt = new Date();
      await updateStreak(req.user._id);
    }

    await task.save();
    res.json({ task });
  } catch (err) {
    next(err);
  }
};

// @route DELETE /api/tasks/:id
const deleteTask = async (req, res, next) => {
  try {
    const task = await Task.findOneAndDelete({ _id: req.params.id, user: req.user._id });
    if (!task) return res.status(404).json({ message: 'Task not found' });
    res.json({ message: 'Task deleted' });
  } catch (err) {
    next(err);
  }
};

// Helper: bumps the user's daily streak when they complete a task.
// Feeds the Dashboard's "study progress and streaks" widget.
async function updateStreak(userId) {
  const user = await User.findById(userId);
  if (!user) return;

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const last = user.lastActiveDate ? new Date(user.lastActiveDate) : null;
  if (last) last.setHours(0, 0, 0, 0);

  if (!last) {
    user.currentStreak = 1;
  } else {
    const diffDays = Math.round((today - last) / (1000 * 60 * 60 * 24));
    if (diffDays === 0) {
      // already counted today, do nothing
    } else if (diffDays === 1) {
      user.currentStreak += 1;
    } else {
      user.currentStreak = 1;
    }
  }

  user.longestStreak = Math.max(user.longestStreak, user.currentStreak);
  user.lastActiveDate = today;
  await user.save();
}

module.exports = { createTask, getTasks, getTaskById, updateTask, deleteTask };
