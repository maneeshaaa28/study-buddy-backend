const StudySession = require('../models/StudySession');

// @route POST /api/sessions
// Log a completed Pomodoro focus session or break.
const logSession = async (req, res, next) => {
  try {
    const {
      task,
      subject,
      type,
      plannedDurationMinutes,
      actualDurationMinutes,
      completed,
      focusRating,
      startedAt,
      endedAt,
    } = req.body;

    if (!subject || !actualDurationMinutes || !startedAt || !endedAt) {
      return res.status(400).json({
        message: 'subject, actualDurationMinutes, startedAt and endedAt are required',
      });
    }

    const session = await StudySession.create({
      user: req.user._id,
      task: task || null,
      subject,
      type: type || 'focus',
      plannedDurationMinutes: plannedDurationMinutes || 25,
      actualDurationMinutes,
      completed: completed !== undefined ? completed : true,
      focusRating: focusRating || null,
      startedAt,
      endedAt,
    });

    res.status(201).json({ session });
  } catch (err) {
    next(err);
  }
};

// @route GET /api/sessions
// Supports ?subject=Maths&limit=20
const getSessions = async (req, res, next) => {
  try {
    const { subject, limit } = req.query;
    const filter = { user: req.user._id };
    if (subject) filter.subject = subject;

    const sessions = await StudySession.find(filter)
      .sort({ createdAt: -1 })
      .limit(limit ? parseInt(limit, 10) : 50);

    res.json({ count: sessions.length, sessions });
  } catch (err) {
    next(err);
  }
};

// @route GET /api/sessions/today-summary
// Quick summary for the Dashboard: "daily performance overview".
const getTodaySummary = async (req, res, next) => {
  try {
    const startOfDay = new Date();
    startOfDay.setHours(0, 0, 0, 0);

    const sessions = await StudySession.find({
      user: req.user._id,
      type: 'focus',
      createdAt: { $gte: startOfDay },
    });

    const totalMinutes = sessions.reduce((sum, s) => sum + s.actualDurationMinutes, 0);
    const completedSessions = sessions.filter((s) => s.completed).length;
    const avgFocusRating =
      sessions.filter((s) => s.focusRating).reduce((sum, s) => sum + s.focusRating, 0) /
        (sessions.filter((s) => s.focusRating).length || 1) || 0;

    res.json({
      date: startOfDay,
      totalFocusMinutes: totalMinutes,
      totalSessions: sessions.length,
      completedSessions,
      avgFocusRating: Math.round(avgFocusRating * 10) / 10,
    });
  } catch (err) {
    next(err);
  }
};

module.exports = { logSession, getSessions, getTodaySummary };
