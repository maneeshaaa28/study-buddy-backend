const StudySession = require('../models/StudySession');
const QuizResult = require('../models/QuizResult');
const Task = require('../models/Task');

// @route GET /api/analytics/subjects
// Subject-wise performance: avg quiz %, total focus minutes, tasks completed per subject.
const getSubjectPerformance = async (req, res, next) => {
  try {
    const userId = req.user._id;

    const [quizAgg, sessionAgg, taskAgg] = await Promise.all([
      QuizResult.aggregate([
        { $match: { user: userId } },
        {
          $group: {
            _id: '$subject',
            avgScorePercent: { $avg: { $multiply: [{ $divide: ['$score', '$totalMarks'] }, 100] } },
            quizzesTaken: { $sum: 1 },
          },
        },
      ]),
      StudySession.aggregate([
        { $match: { user: userId, type: 'focus' } },
        {
          $group: {
            _id: '$subject',
            totalFocusMinutes: { $sum: '$actualDurationMinutes' },
            sessionCount: { $sum: 1 },
            avgFocusRating: { $avg: '$focusRating' },
          },
        },
      ]),
      Task.aggregate([
        { $match: { user: userId } },
        {
          $group: {
            _id: '$subject',
            totalTasks: { $sum: 1 },
            completedTasks: {
              $sum: { $cond: [{ $eq: ['$status', 'completed'] }, 1, 0] },
            },
          },
        },
      ]),
    ]);

    // Merge the three aggregations keyed by subject.
    const subjects = new Map();
    const upsert = (subject) => {
      if (!subjects.has(subject)) {
        subjects.set(subject, {
          subject,
          avgScorePercent: null,
          quizzesTaken: 0,
          totalFocusMinutes: 0,
          sessionCount: 0,
          avgFocusRating: null,
          totalTasks: 0,
          completedTasks: 0,
        });
      }
      return subjects.get(subject);
    };

    quizAgg.forEach((q) => {
      const s = upsert(q._id);
      s.avgScorePercent = Math.round(q.avgScorePercent * 10) / 10;
      s.quizzesTaken = q.quizzesTaken;
    });
    sessionAgg.forEach((s2) => {
      const s = upsert(s2._id);
      s.totalFocusMinutes = s2.totalFocusMinutes;
      s.sessionCount = s2.sessionCount;
      s.avgFocusRating = s2.avgFocusRating ? Math.round(s2.avgFocusRating * 10) / 10 : null;
    });
    taskAgg.forEach((t) => {
      const s = upsert(t._id);
      s.totalTasks = t.totalTasks;
      s.completedTasks = t.completedTasks;
    });

    res.json({ subjects: Array.from(subjects.values()) });
  } catch (err) {
    next(err);
  }
};

// @route GET /api/analytics/trends?days=7
// Productivity trend: focus minutes per day for the last N days.
const getProductivityTrend = async (req, res, next) => {
  try {
    const days = parseInt(req.query.days, 10) || 7;
    const since = new Date();
    since.setDate(since.getDate() - (days - 1));
    since.setHours(0, 0, 0, 0);

    const trend = await StudySession.aggregate([
      { $match: { user: req.user._id, type: 'focus', createdAt: { $gte: since } } },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
          totalFocusMinutes: { $sum: '$actualDurationMinutes' },
          sessionCount: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
    ]);

    res.json({ days, trend });
  } catch (err) {
    next(err);
  }
};

module.exports = { getSubjectPerformance, getProductivityTrend };
